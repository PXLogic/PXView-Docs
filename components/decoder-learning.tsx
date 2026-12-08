'use client';
import { useId, useState } from 'react';
import { usePick } from '@/lib/ui-i18n';

const panel = 'not-prose my-6 rounded-xl border border-fd-border bg-fd-card p-4 sm:p-6';
const button = 'rounded-md border border-fd-border px-3 py-2 text-sm hover:bg-fd-accent';
export function PulseLesson(){
  const id=useId();
  const t=usePick();
  const [width,setWidth]=useState(25);
  const [rate,setRate]=useState(1);
  const [step,setStep]=useState(0);
  const x=(n:number)=>30+n*5;
  const stages=[
    t(['等待上升沿','Wait for a rising edge']),
    t(['记录起点 ss','Record the start ss']),
    t(['等待下降沿','Wait for a falling edge']),
    t(['记录终点 es 并输出','Record the end es and emit'])];
  const end=10+width;
  return <div className={panel}>
    <div className="font-semibold">{t(['动手实验：从边沿到注释','Hands-on: from edge to annotation'])}</div>
    <svg viewBox="0 0 600 145" className="mt-3 w-full" role="img" aria-label={t(['可调脉宽与采样位置','Adjustable pulse width and sampling positions'])}>
      {Array.from({length:111},(_,i)=><line key={i} x1={x(i)} x2={x(i)} y1={15} y2={105} stroke="currentColor" opacity={i%10===0?.15:.04}/>)}
      <path d={`M30 80 H${x(10)} V30 H${x(end)} V80 H580`} stroke="currentColor" strokeWidth="2.5" fill="none"/>
      {step>=1&&<line x1={x(10)} x2={x(10)} y1={15} y2={110} stroke="#0ea5e9" strokeDasharray="4 3"/>}
      {step>=3&&<><line x1={x(end)} x2={x(end)} y1={15} y2={110} stroke="#0ea5e9" strokeDasharray="4 3"/><rect x={x(10)} y={111} width={width*5} height={25} rx={4} fill="#0ea5e9" opacity=".2"/><text x={(x(10)+x(end))/2} y={127} textAnchor="middle" fontSize="11" fill="currentColor">{width} samples</text></>}
      <g fill="currentColor" fontSize="10" textAnchor="middle"><text x={x(10)} y={97}>10</text><text x={x(end)} y={97}>{end}</text></g>
    </svg>
    <label htmlFor={id} className="flex justify-between text-sm">{t(['高电平宽度','High-level width'])} <strong>{width} samples</strong></label>
    <input id={id} type="range" min={10} max={95} value={width} onChange={e=>{setWidth(Number(e.target.value));setStep(0)}} className="w-full accent-blue-500"/>
    <label className="mt-3 flex items-center justify-between text-sm">{t(['采样率','Sample rate'])}<select value={rate} onChange={e=>setRate(Number(e.target.value))} className="rounded border border-fd-border bg-fd-background p-2">{[1,10,100].map(r=><option key={r} value={r}>{r} MHz</option>)}</select></label>
    <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">{stages.map((s,i)=><div key={s} className={'rounded border p-2 text-xs '+(i===step?'border-blue-500 bg-blue-500/10':'border-fd-border')}>{i+1}. {s}</div>)}</div>
    <div className="mt-3 flex gap-2"><button className={button} onClick={()=>setStep(Math.min(step+1,3))} disabled={step===3}>{t(['下一步','Next step'])}</button><button className={button} onClick={()=>setStep(0)}>{t(['重置','Reset'])}</button></div>
    <pre className="mt-3 overflow-auto rounded bg-fd-background p-3 text-xs">{['self.wait({0: "r"})','ss = 10','self.wait({0: "f"})',`es = ${end}\nself.put(ss, es, out_ann, [0, ["${width} samples"]])`][step]}</pre>
    <div className="mt-2 text-sm">{t(['脉宽：','Pulse width: '])}<strong>{width} / {rate} = {Number((width/rate).toFixed(3))} µs</strong></div>
  </div>;
}
export function ByteLesson(){
  const t=usePick();
  const [bits,setBits]=useState([0,0,1,0,1,0,1,0]);
  const [order,setOrder]=useState<'msb'|'lsb'>('msb');
  const [count,setCount]=useState(0);
  const selected=bits.slice(0,count);
  const value=selected.reduce((v,b,i)=>order==='msb'?(v<<1)|b:v|(b<<i),0);
  return <div className={panel}>
    <div className="font-semibold">{t(['动手实验：时钟采样与字节组装','Hands-on: clock sampling and byte assembly'])}</div>
    <svg viewBox="0 0 600 138" className="mt-3 w-full" role="img" aria-label={t(['时钟与数据波形','Clock and data waveforms'])}>
      {bits.map((b,i)=>{const x=65+i*65;return <g key={i}><rect x={x} y={4} width={65} height={116} fill={i<count?'#0ea5e9':'currentColor'} opacity={i<count?.10:.025}/><path d={`M${x} 42 h16 v-25 h32 v25 h17`} fill="none" stroke="currentColor" strokeWidth="2"/><path d={`M${x} ${i===0?95:bits[i-1]?65:95} V${b?65:95} H${x+65}`} stroke="currentColor" fill="none" strokeWidth="2"/><line x1={x+16} x2={x+16} y1={12} y2={105} stroke="#0ea5e9" strokeDasharray="3 3" opacity=".7"/><text x={x+32} y={116} textAnchor="middle" fontSize="11" fill="currentColor">{b}</text></g>})}
      <g fill="currentColor" fontSize="12"><text x="5" y="30">CLK</text><text x="5" y="83">DATA</text></g>
    </svg>
    <div className="grid grid-cols-8 gap-1">{bits.map((b,i)=><button key={i} className={button+' px-1'} aria-label={t([`翻转第 ${i+1} 位`,`Toggle bit ${i+1}`])} onClick={()=>{setBits(bits.map((v,j)=>j===i?1-v:v));setCount(0)}}>{b}</button>)}</div>
    <label className="mt-3 flex items-center justify-between text-sm">{t(['位序','Bit order'])}<select className="rounded border border-fd-border bg-fd-background p-2" value={order} onChange={e=>{setOrder(e.target.value as 'msb'|'lsb');setCount(0)}}><option value="msb">MSB first</option><option value="lsb">LSB first</option></select></label>
    <div className="mt-3 flex gap-2"><button className={button} disabled={count===8} onClick={()=>setCount(Math.min(8,count+1))}>{t(['采样下一位','Sample next bit'])}</button><button className={button} onClick={()=>setCount(0)}>{t(['重置','Reset'])}</button></div>
    <div className="mt-3 grid grid-cols-2 gap-2 rounded bg-fd-background p-3 text-sm"><div>{t(['已采样：','Sampled: '])}{count}/8</div><div>{t(['累积值：','Accumulated: '])}<strong>0x{value.toString(16).toUpperCase().padStart(2,'0')}</strong></div></div>
    <pre className="mt-3 overflow-auto text-xs">{order==='msb'?'value = (value << 1) | bit':'value |= bit << index'}</pre>
  </div>;
}
