'use client';
import { sitePath } from '@/lib/base-path';

import { useMemo, useState } from 'react';
import catalog from '@/public/decoder-catalog.json';

type Channel = { id: string; name: string; desc: string; required: boolean };
type Option = { id: string; desc?: string; default?: unknown; values?: unknown[] };
type Decoder = { channelStatus?: 'direct'|'stacked'|'unknown'; channelSource?: string; optionSource?: string; kind: string; api: number | null; id: string; name: string; longname: string; desc: string; license: string; source: string; target?: string; inputs: string[]; outputs: string[]; tags: string[]; channels: Channel[]; options: Option[]; annotations: string[]; rows: {id:string;desc:string}[] };
const decoders = catalog.decoders as Decoder[];
const key = (d:Decoder) => d.source;
const categories = [...new Set(decoders.flatMap(d=>d.tags))].sort();
const button = 'rounded-md border border-fd-border px-3 py-1.5 text-sm hover:bg-fd-accent';
function CodePanel({value}:{value:string}){
  const [status,setStatus]=useState('');
  return <div className="relative rounded-lg border border-fd-border bg-fd-background">
    <button type="button" className="absolute right-2 top-2 rounded border border-fd-border bg-fd-card px-2 py-1 text-xs hover:bg-fd-accent" onClick={async()=>{try{await navigator.clipboard.writeText(value);setStatus('已复制')}catch{setStatus('请手动复制')}}}>{status||'复制'}</button>
    <pre className="overflow-x-auto p-4 pt-10 text-xs leading-6"><code>{value}</code></pre>
  </div>;
}
export function DecoderExplorer(){
  const [query,setQuery]=useState('');
  const [kind,setKind]=useState('全部');
  const [category,setCategory]=useState('全部');
  const [selected,setSelected]=useState(decoders.find(d=>d.id==='spi_c')?.source??'');
  const [tab,setTab]=useState<'channels'|'options'|'annotations'|'json'>('channels');
  const filtered=useMemo(()=>decoders.filter(d=>(kind==='全部'||d.kind===kind)&&(category==='全部'||d.tags.includes(category))&&query.trim().toLowerCase().split(/\s+/).every(q=>[d.id,d.name,d.longname,d.desc,d.source,...d.tags,...d.inputs,...d.outputs,...d.channels.flatMap(c=>[c.id,c.name,c.desc]),...d.options.flatMap(o=>[o.id,o.desc])].join(' ').toLowerCase().includes(q))),[query,kind,category]);
  const active=filtered.find(d=>key(d)===selected)??filtered[0];
  const empty=<p className="text-sm text-fd-muted-foreground">源码未提取到此类信息；不表示运行时一定没有。</p>;
  return <div className="not-prose my-6 space-y-4">
    <div className="grid grid-cols-3 gap-3">{[['全部条目',decoders.length],['C 解码器',decoders.filter(d=>d.kind==='C').length],['Python 解码器',decoders.filter(d=>d.kind==='Python').length]].map(([label,value])=><div key={label} className="rounded-xl border border-fd-border bg-fd-card p-3"><div className="text-xs text-fd-muted-foreground">{label}</div><div className="mt-1 font-semibold tabular-nums">{value}</div></div>)}</div>
    <div className="flex flex-wrap items-center gap-3">
      <input aria-label="搜索解码器" placeholder="搜索 SPI、UART、通道、选项..." value={query} onChange={e=>setQuery(e.target.value)} className="min-w-40 flex-1 rounded-lg border border-fd-border bg-fd-background px-3 py-2 text-sm"/>
      <select aria-label="实现类型" value={kind} onChange={e=>setKind(e.target.value)} className="rounded-lg border border-fd-border bg-fd-background px-3 py-2 text-sm"><option>全部</option><option>C</option><option>Python</option></select>
      <select aria-label="协议分类" value={category} onChange={e=>setCategory(e.target.value)} className="max-w-48 rounded-lg border border-fd-border bg-fd-background px-3 py-2 text-sm"><option>全部</option>{categories.map(c=><option key={c}>{c}</option>)}</select>
      <button type="button" className={button} onClick={()=>{setQuery('');setKind('全部');setCategory('全部')}}>重置</button>
      <span aria-live="polite" className="text-xs text-fd-muted-foreground">{filtered.length} / {decoders.length}</span>
    </div>
    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,220px)_minmax(0,1fr)]">
      <nav aria-label="解码器列表" className="max-h-[360px] overflow-y-auto rounded-xl border border-fd-border bg-fd-card p-2 lg:max-h-[700px]">
        {filtered.map(d=><button key={key(d)} type="button" aria-pressed={active?.source===d.source} onClick={()=>{setSelected(key(d));setTab('channels')}} className={'block w-full rounded-md px-2 py-2 text-left hover:bg-fd-accent '+(active?.source===d.source?'bg-fd-accent font-semibold':'')}><div className="flex items-start justify-between gap-2"><span className="break-all font-mono text-xs">{d.id}</span><span className="text-xs text-fd-muted-foreground">{d.kind}</span></div><div className="mt-1 text-xs text-fd-muted-foreground">{d.name}</div></button>)}
        {!filtered.length&&<p className="p-3 text-sm text-fd-muted-foreground">没有匹配的解码器。</p>}
      </nav>
      {active?<section className="min-w-0 rounded-xl border border-fd-border bg-fd-card p-4">
        <div className="break-all font-mono text-lg font-semibold">{active.id}</div>
        <div className="mt-1 text-sm text-fd-muted-foreground">{active.longname||active.name} · {active.kind} · API {active.api??'未提取'}</div>
        <p className="mt-3 text-sm leading-relaxed">{active.desc}</p>
        <div className="mt-3 space-y-1 break-all text-xs text-fd-muted-foreground"><div>输入：{active.inputs.join(', ')||'未提取 / 无'}</div><div>输出：{active.outputs.join(', ')||'未提取 / 无'}</div><div>分类：{active.tags.join(', ')||'未提取'}</div><div>源码：{active.source}</div><div>许可证：{active.license||'未提取'}</div></div>
        <div className="mt-4 flex flex-wrap gap-2 border-b border-fd-border pb-3">{([['channels','通道'],['options','选项'],['annotations','注释'],['json','JSON']] as const).map(([k,label])=><button key={k} type="button" aria-pressed={tab===k} onClick={()=>setTab(k)} className={'rounded-md px-3 py-1.5 text-sm '+(tab===k?'bg-fd-accent font-semibold':'hover:bg-fd-accent')}>{label}</button>)}</div>
        <div className="mt-4 space-y-3">
          {tab==='channels'&&(active.channels.length?active.channels.map((c,i)=><div key={i} className="rounded-lg border border-fd-border p-3"><div className="flex flex-wrap gap-2 text-sm"><code className="font-semibold">{c.id}</code><span>{c.name}</span><span className="text-xs text-fd-muted-foreground">{c.required?'必需':'可选'}</span></div><p className="mt-2 text-sm">{c.desc}</p></div>):active.channelStatus==='stacked'?<p className="text-sm text-fd-muted-foreground">此解码器接收下层协议数据，无需直接绑定采集通道。输入协议：{active.inputs.join(', ')}</p>:empty)}
          {tab==='options'&&(active.options.length?active.options.map((o,i)=><div key={i} className="rounded-lg border border-fd-border p-3"><code className="break-all text-sm font-semibold">{o.id}</code><p className="mt-2 text-sm">{o.desc}</p><div className="mt-2 break-all text-xs">默认值：{o.default===undefined?'未提取':JSON.stringify(o.default)}</div>{o.values&&<div className="mt-2 break-all text-xs">可选值：{o.values.map(v=>JSON.stringify(v)).join(', ')}</div>}</div>):empty)}
          {tab==='annotations'&&<><div className="text-sm font-medium">注释类别</div>{active.annotations.length?<div className="space-y-1">{active.annotations.map((a,i)=><div key={i} className="text-sm">{a}</div>)}</div>:empty}<div className="text-sm font-medium">注释行</div>{active.rows.length?active.rows.map((r,i)=><div key={i} className="rounded-lg border border-fd-border p-3 text-sm"><code>{r.id}</code> · {r.desc}</div>):empty}</>}
          {tab==='json'&&<CodePanel key={active.source} value={JSON.stringify(active,null,2)}/>}
        </div>
      </section>:<div className="rounded-xl border border-fd-border p-6 text-sm text-fd-muted-foreground">请调整搜索关键词或筛选条件。</div>}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-fd-muted-foreground"><span>公开源码与解码引擎元数据快照 · 离线查询</span><a href={sitePath("/decoder-catalog.json")} download className={button}>下载完整 JSON</a></div>
  </div>;
}
