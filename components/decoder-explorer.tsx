'use client';
import { sitePath } from '@/lib/base-path';

import { useMemo, useState } from 'react';
import { usePick, useUiLocale } from '@/lib/ui-i18n';
import catalog from '@/public/decoder-catalog.json';
import catalogEn from '@/public/decoder-catalog.en.json';

type Channel = { id: string; name: string; desc: string; required: boolean };
type Option = { id: string; desc?: string; default?: unknown; values?: unknown[] };
type Decoder = { channelStatus?: 'direct'|'stacked'|'unknown'; channelSource?: string; optionSource?: string; kind: string; api: number | null; id: string; name: string; longname: string; desc: string; license: string; source: string; target?: string; inputs: string[]; outputs: string[]; tags: string[]; channels: Channel[]; options: Option[]; annotations: string[]; rows: {id:string;desc:string}[] };
const decoders = catalog.decoders as Decoder[];
const enDescriptions = catalogEn.descriptions as Record<string, string>;
const key = (d:Decoder) => d.source;
/** English description for a channel/option, looked up by stable key. */
function enDesc(source:string, kind:'ch'|'opt', id:string): string | undefined {
  return enDescriptions[`${source}|${kind}|${id}`];
}
const categories = [...new Set(decoders.flatMap(d=>d.tags))].sort();
const button = 'rounded-md border border-fd-border px-3 py-1.5 text-sm hover:bg-fd-accent';
function CodePanel({value}:{value:string}){
  const t=usePick();
  const [status,setStatus]=useState('');
  return <div className="relative rounded-lg border border-fd-border bg-fd-background">
    <button type="button" className="absolute right-2 top-2 rounded border border-fd-border bg-fd-card px-2 py-1 text-xs hover:bg-fd-accent" onClick={async()=>{try{await navigator.clipboard.writeText(value);setStatus(t(['已复制','Copied']))}catch{setStatus(t(['请手动复制','Copy manually']))}}}>{status||t(['复制','Copy'])}</button>
    <pre className="overflow-x-auto p-4 pt-10 text-xs leading-6"><code>{value}</code></pre>
  </div>;
}
export function DecoderExplorer(){
  const t=usePick();
  const en=useUiLocale()==='en';
  const all=t(['全部','All']);
  const [query,setQuery]=useState('');
  const [kind,setKind]=useState(all);
  const [category,setCategory]=useState(all);
  const [selected,setSelected]=useState(decoders.find(d=>d.id==='spi_c')?.source??'');
  const [tab,setTab]=useState<'channels'|'options'|'annotations'|'json'>('channels');
  const filtered=useMemo(()=>decoders.filter(d=>(kind===all||d.kind===kind)&&(category===all||d.tags.includes(category))&&query.trim().toLowerCase().split(/\s+/).every(q=>[d.id,d.name,d.longname,d.desc,d.source,...d.tags,...d.inputs,...d.outputs,...d.channels.flatMap(c=>[c.id,c.name,c.desc,enDesc(d.source,'ch',c.id)??'']),...d.options.flatMap(o=>[o.id,o.desc,enDesc(d.source,'opt',o.id)??''])].join(' ').toLowerCase().includes(q))),[query,kind,category,all]);
  const active=filtered.find(d=>key(d)===selected)??filtered[0];
  const empty=<p className="text-sm text-fd-muted-foreground">{t(['源码未提取到此类信息；不表示运行时一定没有。','No such information was extracted from the source; this does not mean none exists at runtime.'])}</p>;
  const missing=t(['未提取','not extracted']);
  return <div className="not-prose my-6 space-y-4">
    <div className="grid grid-cols-3 gap-3">{[['全部条目',decoders.length],['C 解码器',decoders.filter(d=>d.kind==='C').length],['Python 解码器',decoders.filter(d=>d.kind==='Python').length]].map(([label,value])=><div key={String(label)} className="rounded-xl border border-fd-border bg-fd-card p-3"><div className="text-xs text-fd-muted-foreground">{label==='全部条目'?t(['全部条目','All entries']):label==='C 解码器'?t(['C 解码器','C decoders']):t(['Python 解码器','Python decoders'])}</div><div className="mt-1 font-semibold tabular-nums">{value}</div></div>)}</div>
    <div className="flex flex-wrap items-center gap-3">
      <input aria-label={t(['搜索解码器','Search decoders'])} placeholder={t(['搜索 SPI、UART、通道、选项...','Search SPI, UART, channels, options...'])} value={query} onChange={e=>setQuery(e.target.value)} className="min-w-40 flex-1 rounded-lg border border-fd-border bg-fd-background px-3 py-2 text-sm"/>
      <select aria-label={t(['实现类型','Implementation type'])} value={kind} onChange={e=>setKind(e.target.value)} className="rounded-lg border border-fd-border bg-fd-background px-3 py-2 text-sm"><option>{all}</option><option>C</option><option>Python</option></select>
      <select aria-label={t(['协议分类','Protocol category'])} value={category} onChange={e=>setCategory(e.target.value)} className="max-w-48 rounded-lg border border-fd-border bg-fd-background px-3 py-2 text-sm"><option>{all}</option>{categories.map(c=><option key={c}>{c}</option>)}</select>
      <button type="button" className={button} onClick={()=>{setQuery('');setKind(all);setCategory(all)}}>{t(['重置','Reset'])}</button>
      <span aria-live="polite" className="text-xs text-fd-muted-foreground">{filtered.length} / {decoders.length}</span>
    </div>
    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(0,220px)_minmax(0,1fr)]">
      <nav aria-label={t(['解码器列表','Decoder list'])} className="max-h-[360px] overflow-y-auto rounded-xl border border-fd-border bg-fd-card p-2 lg:max-h-[700px]">
        {filtered.map(d=><button key={key(d)} type="button" aria-pressed={active?.source===d.source} onClick={()=>{setSelected(key(d));setTab('channels')}} className={'block w-full rounded-md px-2 py-2 text-left hover:bg-fd-accent '+(active?.source===d.source?'bg-fd-accent font-semibold':'')}><div className="flex items-start justify-between gap-2"><span className="break-all font-mono text-xs">{d.id}</span><span className="text-xs text-fd-muted-foreground">{d.kind}</span></div><div className="mt-1 text-xs text-fd-muted-foreground">{d.name}</div></button>)}
        {!filtered.length&&<p className="p-3 text-sm text-fd-muted-foreground">{t(['没有匹配的解码器。','No matching decoders.'])}</p>}
      </nav>
      {active?<section className="min-w-0 rounded-xl border border-fd-border bg-fd-card p-4">
        <div className="break-all font-mono text-lg font-semibold">{active.id}</div>
        <div className="mt-1 text-sm text-fd-muted-foreground">{active.longname||active.name} · {active.kind} · API {active.api??missing}</div>
        <p className="mt-3 text-sm leading-relaxed">{active.desc}</p>
        <div className="mt-3 space-y-1 break-all text-xs text-fd-muted-foreground"><div>{t(['输入：','Inputs: '])}{active.inputs.join(', ')||t(['未提取 / 无','not extracted / none'])}</div><div>{t(['输出：','Outputs: '])}{active.outputs.join(', ')||t(['未提取 / 无','not extracted / none'])}</div><div>{t(['分类：','Categories: '])}{active.tags.join(', ')||missing}</div><div>{t(['源码：','Source: '])}{active.source}</div><div>{t(['许可证：','License: '])}{active.license||missing}</div></div>
        <div className="mt-4 flex flex-wrap gap-2 border-b border-fd-border pb-3">{([['channels',['通道','Channels']],['options',['选项','Options']],['annotations',['注释','Annotations']],['json',['JSON','JSON']]] as const).map(([k,label])=><button key={k} type="button" aria-pressed={tab===k} onClick={()=>setTab(k)} className={'rounded-md px-3 py-1.5 text-sm '+(tab===k?'bg-fd-accent font-semibold':'hover:bg-fd-accent')}>{t(label)}</button>)}</div>
        <div className="mt-4 space-y-3">
          {tab==='channels'&&(active.channels.length?active.channels.map((c,i)=><div key={i} className="rounded-lg border border-fd-border p-3"><div className="flex flex-wrap gap-2 text-sm"><code className="font-semibold">{c.id}</code><span>{c.name}</span><span className="text-xs text-fd-muted-foreground">{c.required?t(['必需','Required']):t(['可选','Optional'])}</span></div><p className="mt-2 text-sm">{en?(enDesc(active.source,'ch',c.id)??c.desc):c.desc}</p></div>):active.channelStatus==='stacked'?<p className="text-sm text-fd-muted-foreground">{t(['此解码器接收下层协议数据，无需直接绑定采集通道。输入协议：','This decoder receives lower-layer protocol data and needs no directly bound acquisition channel. Input protocols: '])}{active.inputs.join(', ')}</p>:empty)}
          {tab==='options'&&(active.options.length?active.options.map((o,i)=><div key={i} className="rounded-lg border border-fd-border p-3"><code className="break-all text-sm font-semibold">{o.id}</code><p className="mt-2 text-sm">{en?(enDesc(active.source,'opt',o.id)??o.desc):o.desc}</p><div className="mt-2 break-all text-xs">{t(['默认值：','Default: '])}{o.default===undefined?missing:JSON.stringify(o.default)}</div>{o.values&&<div className="mt-2 break-all text-xs">{t(['可选值：','Allowed values: '])}{o.values.map(v=>JSON.stringify(v)).join(', ')}</div>}</div>):empty)}
          {tab==='annotations'&&<><div className="text-sm font-medium">{t(['注释类别','Annotation classes'])}</div>{active.annotations.length?<div className="space-y-1">{active.annotations.map((a,i)=><div key={i} className="text-sm">{a}</div>)}</div>:empty}<div className="text-sm font-medium">{t(['注释行','Annotation rows'])}</div>{active.rows.length?active.rows.map((r,i)=><div key={i} className="rounded-lg border border-fd-border p-3 text-sm"><code>{r.id}</code> · {r.desc}</div>):empty}</>}
          {tab==='json'&&<CodePanel key={active.source} value={JSON.stringify(active,null,2)}/>}
        </div>
      </section>:<div className="rounded-xl border border-fd-border p-6 text-sm text-fd-muted-foreground">{t(['请调整搜索关键词或筛选条件。','Adjust the search keywords or filters.'])}</div>}
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-fd-muted-foreground"><span>{t(['公开源码与解码引擎元数据快照 · 离线查询','Snapshot of public source and decoding engine metadata · offline lookup'])}</span><a href={sitePath("/decoder-catalog.json")} download className={button}>{t(['下载完整 JSON','Download the full JSON'])}</a></div>
  </div>;
}
