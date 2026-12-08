'use client';
import { useState } from 'react';
import { usePick } from '@/lib/ui-i18n';

type Mode = 'both' | 'high' | 'low';
type Run = { width: number; level: 0 | 1 };
const example: Run[] = [
  {width:12,level:0},{width:2,level:1},{width:10,level:0},
  {width:15,level:1},{width:3,level:0},{width:12,level:1},
  {width:16,level:0},{width:4,level:1},{width:8,level:0}
];
const total = example.reduce((sum,r)=>sum+r.width,0);
function Waveform({runs,highlight=[],label}:{runs:Run[];highlight?:boolean[];label:string}) {
  let x=0;
  const segments=runs.map((r,i)=>{
    const start=x; x+=r.width;
    return { ...r, start, end:x, marked:highlight[i] };
  });
  const scale=(n:number)=>16+n*568/total;
  const y=(v:number)=>v===1?18:54;
  const path=segments.map((r,i)=>
    (i===0?'M'+scale(r.start)+' '+y(r.level):'V'+y(r.level))+' H'+scale(r.end)
  ).join(' ');
  return <svg viewBox="0 0 600 76" className="w-full" role="img" aria-label={label}>
    {Array.from({length:21},(_,i)=><line key={i} x1={16+i*28.4} x2={16+i*28.4} y1={8} y2={66} stroke="currentColor" opacity=".08"/>)}
    {segments.map((r,i)=>r.marked?<rect key={i} x={scale(r.start)} y={8} width={scale(r.end)-scale(r.start)} height={58} rx={2} fill="#ef4444" opacity=".18"/>:null)}
    <path d={path} stroke="currentColor" strokeWidth="2" fill="none" strokeLinejoin="round"/>
  </svg>;
}
export function PulseWidthDemo(){
  const t=usePick();
  const [threshold,setThreshold]=useState(3);
  const [mode,setMode]=useState<Mode>('both');
  // Illustrative isolated-pulse model; deliberately not a replacement for the C++ state machine.
  const matches=example.map((r,i)=>i>0&&i<example.length-1&&r.width<=threshold&&(mode==='both'||(mode==='high'&&r.level===0)||(mode==='low'&&r.level===1)));
  const filtered=example.map((r,i)=>({...r,level:(matches[i]?1-r.level:r.level) as 0|1}));
  return <div className="not-prose my-6 rounded-2xl border border-fd-border bg-fd-card p-4 sm:p-6">
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2"><div className="font-semibold">{t(['试一试毛刺滤波','Try glitch filtering'])}</div><span className="rounded-full border border-fd-border px-2 py-1 text-xs text-fd-muted-foreground">{t(['模拟信号','Simulated signal'])}</span></div>
    <div className="flex flex-wrap gap-2" aria-label={t(['滤波类型','Filter type'])}>{([['both',['双向','Both directions']],['high',['高电平基准','High-level reference']],['low',['低电平基准','Low-level reference']]] as const).map(([key,label])=><button key={key} type="button" aria-pressed={mode===key} onClick={()=>setMode(key)} className={'rounded-lg border px-3 py-2 text-sm transition '+(mode===key?'border-blue-500 bg-blue-500/10 text-blue-600 dark:text-blue-400':'border-fd-border hover:bg-fd-accent')}>{t(label)}</button>)}</div>
    <div className="mt-5 rounded-xl bg-fd-background p-3">
      <div className="text-xs text-fd-muted-foreground">{t(['滤波前 · 红色区域为候选毛刺','Before filtering · red areas are candidate glitches'])}</div><div className="text-blue-500"><Waveform runs={example} highlight={matches} label={t(['数字信号波形','Digital signal waveform'])}/></div>
      <div className="mt-3 border-t border-fd-border pt-3 text-xs text-fd-muted-foreground">{t(['滤波后 · 原理示意','After filtering · conceptual illustration'])}</div><div className="text-emerald-500"><Waveform runs={filtered} label={t(['数字信号波形','Digital signal waveform'])}/></div>
    </div>
    <label className="mt-5 flex items-center justify-between text-sm" htmlFor="demo-threshold"><span>{t(['滤波阈值','Glitch threshold'])}</span><span className="font-mono text-blue-500">{threshold} cycles</span></label>
    <input id="demo-threshold" type="range" min={1} max={6} value={threshold} onChange={e=>setThreshold(Number(e.target.value))} className="mt-2 w-full accent-blue-500"/>
    <div className="mt-2 text-sm">{t(['候选毛刺：','Candidate glitches: '])}<strong className="tabular-nums">{matches.filter(Boolean).length}</strong> {t(['个',''])}</div>
    <p className="mt-3 text-xs leading-relaxed text-fd-muted-foreground">{t(['本演示仅使用相互隔离的短脉冲解释宽度和方向条件，不模拟实际滤波状态机，也不会控制设备。','This demo uses isolated short pulses only to explain the width and direction conditions. It does not model the real filtering state machine and does not control any device.'])}</p>
  </div>;
}
export function PulseTimeCalculator(){
  const t=usePick();
  const [rate,setRate]=useState(100);
  const [cycles,setCycles]=useState(3);
  const time=cycles/rate;
  return <div className="not-prose my-6 rounded-2xl border border-fd-border bg-fd-card p-4 sm:p-6">
    <div className="font-semibold">{t(['采样周期换算','Sample period conversion'])}</div>
    <div className="mt-4 grid gap-4 sm:grid-cols-2">
      <label className="grid gap-2 text-sm">{t(['采样率 (MHz)','Sample rate (MHz)'])}<input type="number" min="0.001" step="any" value={rate||''} onChange={e=>setRate(Number(e.target.value))} className="w-full rounded-lg border border-fd-border bg-fd-background p-2"/></label>
      <label className="grid gap-2 text-sm">{t(['脉冲宽度 (cycles)','Pulse width (cycles)'])}<input type="number" min="1" step="1" value={cycles||''} onChange={e=>setCycles(Number(e.target.value))} className="w-full rounded-lg border border-fd-border bg-fd-background p-2"/></label>
    </div>
    <div className="mt-4 rounded-xl bg-fd-background p-4"><div className="text-xs text-fd-muted-foreground">{t(['对应时间','Corresponding time'])}</div><div className="mt-1 font-mono text-2xl text-blue-500">{rate>0&&cycles>=1&&Number.isInteger(cycles)&&Number.isFinite(time)?time.toLocaleString('en-US',{maximumSignificantDigits:8})+' μs':t(['请输入有效的采样率和整数周期数','Enter a valid sample rate and a whole number of cycles'])}</div></div>
  </div>;
}
