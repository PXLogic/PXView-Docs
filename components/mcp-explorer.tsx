'use client';
import { sitePath } from '@/lib/base-path';

import { useMemo, useState } from 'react';
import { usePick } from '@/lib/ui-i18n';
import schema from '@/public/mcp-schema.json';

type Field = { type?: string | string[]; description?: string; enum?: unknown[]; default?: unknown; items?: Field; properties?: Record<string, Field>; required?: string[] };
type Tool = { description: string; inputSchema: Field };
const tools = schema.tools as Record<string, Tool>;
// `id` is the machine key used for filtering (stable, locale independent);
// `label` is the localized [zh, en] display text.
const groups: [string, [string, string], string[]][] = [
  ['work-modes',['工作模式','Work modes'], ['switch_work_mode','get_work_mode','get_supported_work_modes']],
  ['devices',['设备与通道','Devices and channels'], ['get_devices','get_channels','refresh_device_list','connect_device','disconnect_device']],
  ['capture',['采集控制','Capture control'], ['start_capture','stop_capture','wait_capture','get_capture_status']],
  ['sessions',['会话与文件','Sessions and files'], ['list_sessions','create_session','destroy_session','set_active_session','get_session_status','load_capture','save_capture','close_capture']],
  ['decoding',['协议解码','Protocol decoding'], ['list_analyzers','get_analyzer_options','add_analyzer','remove_analyzer','get_analyzer_results','get_active_decoders','clear_all_decoders','reconfigure_decoder']],
  ['configuration',['参数配置','Parameter configuration'], ['set_sample_config','configure_channel','configure_trigger','configure_probe','configure_glitch_filter','configure_signal_invert','get_config','set_config','set_export_config']],
  ['waveform',['波形与测量','Waveforms and measurements'], ['get_samples','find_next_edge','find_pattern','get_measurement_results','configure_cursors','configure_error_state']],
  ['export',['数据导出','Data export'], ['export_raw_data','export_data_table_csv']],
];
const labels: Record<string,[string,string]> = {
  switch_work_mode:['切换工作模式','Switch work mode'],get_work_mode:['读取当前模式','Read the current mode'],get_supported_work_modes:['查询支持模式','Query supported modes'],
  get_devices:['设备列表','Device list'],get_channels:['通道列表','Channel list'],refresh_device_list:['重新扫描设备','Rescan devices'],connect_device:['连接设备','Connect a device'],disconnect_device:['断开设备','Disconnect a device'],
  start_capture:['开始采集','Start capture'],stop_capture:['停止采集','Stop capture'],wait_capture:['等待采集','Wait for capture'],get_capture_status:['采集状态','Capture status'],
  list_sessions:['会话列表','Session list'],create_session:['创建会话','Create session'],destroy_session:['销毁会话','Destroy session'],set_active_session:['切换会话','Switch session'],get_session_status:['会话状态','Session status'],load_capture:['加载文件','Load file'],save_capture:['保存文件','Save file'],close_capture:['关闭采集','Close capture'],
  list_analyzers:['解码器列表','Decoder list'],get_analyzer_options:['解码器参数','Decoder options'],add_analyzer:['添加解码器','Add decoder'],remove_analyzer:['移除解码器','Remove decoder'],get_analyzer_results:['解码结果','Decode results'],get_active_decoders:['活动解码器','Active decoders'],clear_all_decoders:['清空解码器','Clear all decoders'],reconfigure_decoder:['重新配置解码器','Reconfigure decoder'],
  set_sample_config:['采样参数','Sampling parameters'],configure_channel:['通道配置','Channel configuration'],configure_trigger:['触发配置','Trigger configuration'],configure_probe:['探头配置','Probe configuration'],configure_glitch_filter:['毛刺滤波','Glitch filtering'],configure_signal_invert:['信号取反','Signal inversion'],get_config:['读取配置','Read configuration'],set_config:['写入配置','Write configuration'],set_export_config:['导出范围','Export range'],
  get_samples:['读取样本','Read samples'],find_next_edge:['查找边沿','Find edge'],find_pattern:['查找模式','Find pattern'],get_measurement_results:['测量结果','Measurement results'],configure_cursors:['光标管理','Cursor management'],configure_error_state:['错误状态','Error state'],
  export_raw_data:['导出原始数据','Export raw data'],export_data_table_csv:['导出解码表','Export decode table'],
};
const examples: Record<string, Record<string,unknown>> = {
  start_capture:{digitalChannels:[0,1],digitalSampleRate:1000000,channelMode:'Buffer',captureMode:'single',durationSeconds:0.1},
  switch_work_mode:{mode:0},wait_capture:{timeoutSeconds:30},
  create_session:{deviceId:'DEVICE_ID'},get_samples:{channelIndex:0,channelType:'logic',startSample:0,endSample:1000},
  add_analyzer:{decoderId:'i2c_c',channelMap:{scl:0,sda:1}},get_analyzer_results:{analyzerId:'ANALYZER_ID'},
  export_raw_data:{format:'csv',directory:'./output',digitalChannels:[0,1]},
  configure_cursors:{action:'get'},get_session_status:{include:'config'}
};
function sample(f: Field):unknown {
  if(f.default!==undefined)return f.default;
  if(f.enum?.length)return f.enum[0];
  if(f.type==='integer'||f.type==='number')return 0;
  if(f.type==='boolean')return false;
  if(f.type==='array')return [];
  if(f.type==='object')return Object.fromEntries((f.required??[]).map(k=>[k,sample(f.properties?.[k]??{})]));
  return 'VALUE';
}
function typeLabel(f: Field):string {
  if(f.type==='array')return 'array<'+(f.items?typeLabel(f.items):'any')+'>';
  return Array.isArray(f.type)?f.type.join(' | '):f.type??'any';
}
function CodePanel({value}:{value:string}){
  const t=usePick();
  const [status,setStatus]=useState('');
  return <div className="relative rounded-lg border border-fd-border bg-fd-background">
    <button type="button" className="absolute right-2 top-2 rounded border border-fd-border bg-fd-card px-2 py-1 text-xs hover:bg-fd-accent" onClick={async()=>{try{await navigator.clipboard.writeText(value);setStatus(t(['已复制','Copied']))}catch{setStatus(t(['请手动复制','Copy manually']))}}}>{status||t(['复制','Copy'])}</button>
    <pre className="overflow-x-auto p-4 pt-10 text-xs leading-6"><code>{value}</code></pre>
  </div>;
}
export function McpExplorer(){
  const t=usePick();
  const all=t(['全部','All']);
  const [query,setQuery]=useState('');
  const [category,setCategory]=useState(all);
  const [selected,setSelected]=useState('start_capture');
  const [tab,setTab]=useState<'params'|'request'|'schema'>('params');
  const labelOf=(n:string)=>labels[n]?t(labels[n]):n;
  const filtered=useMemo(()=>groups.map(([id,label,names])=>({id,label,names:names.filter(n=>(category===all||category===id)&&[n,labels[n]?.[0]??'',labels[n]?.[1]??'',label[0],label[1],tools[n]?.description,...Object.keys(tools[n]?.inputSchema.properties??{})].join(' ').toLowerCase().includes(query.trim().toLowerCase()))})).filter(g=>g.names.length),[category,query,all]);
  const visible=filtered.flatMap(g=>g.names);
  const active=visible.includes(selected)?selected:visible[0];
  const tool=active?tools[active]:undefined;
  const fields=tool?.inputSchema.properties??{};
  const required=tool?.inputSchema.required??[];
  const args=active?(examples[active]??Object.fromEntries(required.map(k=>[k,sample(fields[k]??{})]))):{};
  const request=JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:active,arguments:args}},null,2);
  return <div className="not-prose my-6 space-y-4">
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {[['工具数量',t(['工具数量','Tool count']),String(schema.toolCount)],['协议版本',t(['协议版本','Protocol version']),schema.protocolVersion],['传输方式',t(['传输方式','Transport']),'HTTP / JSON-RPC']].map(([key,label,value])=><div key={String(key)} className="rounded-xl border border-fd-border bg-fd-card p-3"><div className="text-xs text-fd-muted-foreground">{label}</div><div className="mt-1 font-semibold tabular-nums">{value}</div></div>)}
    </div>
    <div className="flex flex-wrap items-center gap-3">
      <input aria-label={t(['搜索 MCP 工具','Search MCP tools'])} placeholder={t(['搜索工具、中文名称或参数...','Search tools, names, or parameters...'])} value={query} onChange={e=>setQuery(e.target.value)} className="min-w-40 flex-1 rounded-lg border border-fd-border bg-fd-background px-3 py-2 text-sm"/>
      <select aria-label={t(['工具分类','Tool category'])} value={category} onChange={e=>setCategory(e.target.value)} className="rounded-lg border border-fd-border bg-fd-background px-3 py-2 text-sm"><option>{all}</option>{groups.map(([id,label])=><option key={id} value={id}>{t(label)}</option>)}</select>
      <span className="text-xs text-fd-muted-foreground">{visible.length} / {schema.toolCount}</span>
    </div>
    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,220px)_minmax(0,1fr)]">
      <nav aria-label={t(['MCP 工具列表','MCP tool list'])} className="max-h-[360px] overflow-y-auto rounded-xl border border-fd-border bg-fd-card p-2 lg:max-h-[700px]">
        {filtered.map(({id,label,names})=><div key={id} className="mb-3"><div className="px-2 py-1 text-xs font-semibold text-fd-muted-foreground">{t(label)} · {names.length}</div>{names.map(n=><button key={n} type="button" aria-pressed={n===active} onClick={()=>{setSelected(n);setTab('params')}} className={'block w-full rounded-md px-2 py-2 text-left hover:bg-fd-accent '+(n===active?'bg-fd-accent font-semibold':'')}><div className="break-all font-mono text-xs">{n}</div><div className="mt-1 text-xs text-fd-muted-foreground">{labelOf(n)}</div></button>)}</div>)}
        {!visible.length&&<p className="p-3 text-sm text-fd-muted-foreground">{t(['没有匹配的工具。','No matching tools.'])}</p>}
      </nav>
      {tool&&active?<section className="min-w-0 rounded-xl border border-fd-border bg-fd-card p-4">
        <div className="break-all font-mono text-lg font-semibold">{active}</div>
        <div className="mt-1 text-sm text-fd-muted-foreground">{labelOf(active)}</div>
        <p className="mt-3 text-sm leading-relaxed">{tool.description}</p>
        <div className="mt-4 flex flex-wrap gap-2 border-b border-fd-border pb-3">{([['params',['参数','Parameters']],['request',['请求示例','Request example']],['schema',['JSON Schema','JSON Schema']]] as const).map(([key,label])=><button type="button" key={key} aria-pressed={tab===key} onClick={()=>setTab(key)} className={'rounded-md px-3 py-1.5 text-sm '+(tab===key?'bg-fd-accent font-semibold':'hover:bg-fd-accent')}>{t(label)}</button>)}</div>
        <div className="mt-4">
          {tab==='params'&&<div className="space-y-3"><div className="text-xs text-fd-muted-foreground">{Object.keys(fields).length} {t(['个参数 · ','parameters · '])}{required.length} {t(['个必填','required'])}</div>{Object.entries(fields).map(([name,f])=><div key={name} className="rounded-lg border border-fd-border p-3"><div className="flex flex-wrap items-center gap-2"><span className="break-all font-mono text-sm font-semibold">{name}</span><span className="rounded bg-fd-accent px-1.5 py-0.5 font-mono text-xs">{typeLabel(f)}</span>{required.includes(name)&&<span className="text-xs font-medium text-red-600 dark:text-red-400">{t(['必填','required'])}</span>}</div>{f.description&&<p className="mt-2 text-sm leading-relaxed">{f.description}</p>}{f.enum&&<div className="mt-2 break-all font-mono text-xs">{t(['可选值: ','Allowed values: '])}{f.enum.map(v=>JSON.stringify(v)).join(', ')}</div>}{f.default!==undefined&&<div className="mt-2 font-mono text-xs">{t(['默认值: ','Default: '])}{JSON.stringify(f.default)}</div>}{(f.properties||f.items?.properties)&&<div className="mt-3"><CodePanel key={active+name} value={JSON.stringify(f,null,2)}/></div>}</div>)}{!Object.keys(fields).length&&<p className="text-sm text-fd-muted-foreground">{t(['此工具不需要输入参数。','This tool takes no input parameters.'])}</p>}</div>}
          {tab==='request'&&<><p className="mb-3 text-xs text-fd-muted-foreground">{t(['JSON-RPC 请求模板。按实际会话替换示例值；复制不会执行请求。','JSON-RPC request template. Replace the example values with those of your actual session; copying does not execute the request.'])}</p><CodePanel key={active+'request'} value={request}/></>}
          {tab==='schema'&&<CodePanel key={active+'schema'} value={JSON.stringify(tool.inputSchema,null,2)}/>}
        </div>
      </section>:<div className="rounded-xl border border-fd-border p-6 text-sm text-fd-muted-foreground">{t(['请调整搜索关键词或分类。','Adjust the search keywords or category.'])}</div>}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-fd-muted-foreground"><span>{t(['默认端点：','Default endpoint: '])}{schema.defaultEndpoint}</span><a href={sitePath("/mcp-schema.json")} download="mcp-schema.json" className="rounded-md border border-fd-border px-3 py-2 text-fd-foreground hover:bg-fd-accent">{t(['下载完整 JSON','Download the full JSON'])}</a></div>
  </div>;
}
