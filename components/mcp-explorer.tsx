'use client';
import { sitePath } from '@/lib/base-path';

import { useMemo, useState } from 'react';
import schema from '@/public/mcp-schema.json';

type Field = { type?: string | string[]; description?: string; enum?: unknown[]; default?: unknown; items?: Field; properties?: Record<string, Field>; required?: string[] };
type Tool = { description: string; inputSchema: Field };
const tools = schema.tools as Record<string, Tool>;
const groups: [string, string[]][] = [
  ['工作模式', ['switch_work_mode','get_work_mode','get_supported_work_modes']],
  ['设备与通道', ['get_devices','get_channels','refresh_device_list','connect_device','disconnect_device']],
  ['采集控制', ['start_capture','stop_capture','wait_capture','get_capture_status']],
  ['会话与文件', ['list_sessions','create_session','destroy_session','set_active_session','get_session_status','load_capture','save_capture','close_capture']],
  ['协议解码', ['list_analyzers','get_analyzer_options','add_analyzer','remove_analyzer','get_analyzer_results','get_active_decoders','clear_all_decoders','reconfigure_decoder']],
  ['参数配置', ['set_sample_config','configure_channel','configure_trigger','configure_probe','configure_glitch_filter','configure_signal_invert','get_config','set_config','set_export_config']],
  ['波形与测量', ['get_samples','find_next_edge','find_pattern','get_measurement_results','configure_cursors','configure_error_state']],
  ['数据导出', ['export_raw_data','export_data_table_csv']],
];
const labels: Record<string,string> = {
  switch_work_mode:'切换工作模式',get_work_mode:'读取当前模式',get_supported_work_modes:'查询支持模式',
  get_devices:'设备列表',get_channels:'通道列表',refresh_device_list:'重新扫描设备',connect_device:'连接设备',disconnect_device:'断开设备',
  start_capture:'开始采集',stop_capture:'停止采集',wait_capture:'等待采集',get_capture_status:'采集状态',
  list_sessions:'会话列表',create_session:'创建会话',destroy_session:'销毁会话',set_active_session:'切换会话',get_session_status:'会话状态',load_capture:'加载文件',save_capture:'保存文件',close_capture:'关闭采集',
  list_analyzers:'解码器列表',get_analyzer_options:'解码器参数',add_analyzer:'添加解码器',remove_analyzer:'移除解码器',get_analyzer_results:'解码结果',get_active_decoders:'活动解码器',clear_all_decoders:'清空解码器',reconfigure_decoder:'重新配置解码器',
  set_sample_config:'采样参数',configure_channel:'通道配置',configure_trigger:'触发配置',configure_probe:'探头配置',configure_glitch_filter:'毛刺滤波',configure_signal_invert:'信号取反',get_config:'读取配置',set_config:'写入配置',set_export_config:'导出范围',
  get_samples:'读取样本',find_next_edge:'查找边沿',find_pattern:'查找模式',get_measurement_results:'测量结果',configure_cursors:'光标管理',configure_error_state:'错误状态',
  export_raw_data:'导出原始数据',export_data_table_csv:'导出解码表',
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
  const [status,setStatus]=useState('');
  return <div className="relative rounded-lg border border-fd-border bg-fd-background">
    <button type="button" className="absolute right-2 top-2 rounded border border-fd-border bg-fd-card px-2 py-1 text-xs hover:bg-fd-accent" onClick={async()=>{try{await navigator.clipboard.writeText(value);setStatus('已复制')}catch{setStatus('请手动复制')}}}>{status||'复制'}</button>
    <pre className="overflow-x-auto p-4 pt-10 text-xs leading-6"><code>{value}</code></pre>
  </div>;
}
export function McpExplorer(){
  const [query,setQuery]=useState('');
  const [category,setCategory]=useState('全部');
  const [selected,setSelected]=useState('start_capture');
  const [tab,setTab]=useState<'params'|'request'|'schema'>('params');
  const filtered=useMemo(()=>groups.map(([group,names])=>({group,names:names.filter(n=>(category==='全部'||category===group)&&[n,labels[n],tools[n]?.description,...Object.keys(tools[n]?.inputSchema.properties??{})].join(' ').toLowerCase().includes(query.trim().toLowerCase()))})).filter(g=>g.names.length),[category,query]);
  const visible=filtered.flatMap(g=>g.names);
  const active=visible.includes(selected)?selected:visible[0];
  const tool=active?tools[active]:undefined;
  const fields=tool?.inputSchema.properties??{};
  const required=tool?.inputSchema.required??[];
  const args=active?(examples[active]??Object.fromEntries(required.map(k=>[k,sample(fields[k]??{})]))):{};
  const request=JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:{name:active,arguments:args}},null,2);
  return <div className="not-prose my-6 space-y-4">
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {[['工具数量',String(schema.toolCount)],['协议版本',schema.protocolVersion],['传输方式','HTTP / JSON-RPC']].map(([label,value])=><div key={label} className="rounded-xl border border-fd-border bg-fd-card p-3"><div className="text-xs text-fd-muted-foreground">{label}</div><div className="mt-1 font-semibold tabular-nums">{value}</div></div>)}
    </div>
    <div className="flex flex-wrap items-center gap-3">
      <input aria-label="搜索 MCP 工具" placeholder="搜索工具、中文名称或参数..." value={query} onChange={e=>setQuery(e.target.value)} className="min-w-40 flex-1 rounded-lg border border-fd-border bg-fd-background px-3 py-2 text-sm"/>
      <select aria-label="工具分类" value={category} onChange={e=>setCategory(e.target.value)} className="rounded-lg border border-fd-border bg-fd-background px-3 py-2 text-sm"><option>全部</option>{groups.map(([g])=><option key={g}>{g}</option>)}</select>
      <span className="text-xs text-fd-muted-foreground">{visible.length} / {schema.toolCount}</span>
    </div>
    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,220px)_minmax(0,1fr)]">
      <nav aria-label="MCP 工具列表" className="max-h-[360px] overflow-y-auto rounded-xl border border-fd-border bg-fd-card p-2 lg:max-h-[700px]">
        {filtered.map(({group,names})=><div key={group} className="mb-3"><div className="px-2 py-1 text-xs font-semibold text-fd-muted-foreground">{group} · {names.length}</div>{names.map(n=><button key={n} type="button" aria-pressed={n===active} onClick={()=>{setSelected(n);setTab('params')}} className={'block w-full rounded-md px-2 py-2 text-left hover:bg-fd-accent '+(n===active?'bg-fd-accent font-semibold':'')}><div className="break-all font-mono text-xs">{n}</div><div className="mt-1 text-xs text-fd-muted-foreground">{labels[n]}</div></button>)}</div>)}
        {!visible.length&&<p className="p-3 text-sm text-fd-muted-foreground">没有匹配的工具。</p>}
      </nav>
      {tool&&active?<section className="min-w-0 rounded-xl border border-fd-border bg-fd-card p-4">
        <div className="break-all font-mono text-lg font-semibold">{active}</div>
        <div className="mt-1 text-sm text-fd-muted-foreground">{labels[active]}</div>
        <p className="mt-3 text-sm leading-relaxed">{tool.description}</p>
        <div className="mt-4 flex flex-wrap gap-2 border-b border-fd-border pb-3">{([['params','参数'],['request','请求示例'],['schema','JSON Schema']] as const).map(([key,label])=><button type="button" key={key} aria-pressed={tab===key} onClick={()=>setTab(key)} className={'rounded-md px-3 py-1.5 text-sm '+(tab===key?'bg-fd-accent font-semibold':'hover:bg-fd-accent')}>{label}</button>)}</div>
        <div className="mt-4">
          {tab==='params'&&<div className="space-y-3"><div className="text-xs text-fd-muted-foreground">{Object.keys(fields).length} 个参数 · {required.length} 个必填</div>{Object.entries(fields).map(([name,f])=><div key={name} className="rounded-lg border border-fd-border p-3"><div className="flex flex-wrap items-center gap-2"><span className="break-all font-mono text-sm font-semibold">{name}</span><span className="rounded bg-fd-accent px-1.5 py-0.5 font-mono text-xs">{typeLabel(f)}</span>{required.includes(name)&&<span className="text-xs font-medium text-red-600 dark:text-red-400">必填</span>}</div>{f.description&&<p className="mt-2 text-sm leading-relaxed">{f.description}</p>}{f.enum&&<div className="mt-2 break-all font-mono text-xs">可选值: {f.enum.map(v=>JSON.stringify(v)).join(', ')}</div>}{f.default!==undefined&&<div className="mt-2 font-mono text-xs">默认值: {JSON.stringify(f.default)}</div>}{(f.properties||f.items?.properties)&&<div className="mt-3"><CodePanel key={active+name} value={JSON.stringify(f,null,2)}/></div>}</div>)}{!Object.keys(fields).length&&<p className="text-sm text-fd-muted-foreground">此工具不需要输入参数。</p>}</div>}
          {tab==='request'&&<><p className="mb-3 text-xs text-fd-muted-foreground">JSON-RPC 请求模板。按实际会话替换示例值；复制不会执行请求。</p><CodePanel key={active+'request'} value={request}/></>}
          {tab==='schema'&&<CodePanel key={active+'schema'} value={JSON.stringify(tool.inputSchema,null,2)}/>}
        </div>
      </section>:<div className="rounded-xl border border-fd-border p-6 text-sm text-fd-muted-foreground">请调整搜索关键词或分类。</div>}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-fd-muted-foreground"><span>默认端点：{schema.defaultEndpoint}</span><a href={sitePath("/mcp-schema.json")} download="mcp-schema.json" className="rounded-md border border-fd-border px-3 py-2 text-fd-foreground hover:bg-fd-accent">下载完整 JSON</a></div>
  </div>;
}
