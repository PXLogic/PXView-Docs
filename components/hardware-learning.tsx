'use client';
import { useState } from 'react';
import { usePick } from '@/lib/ui-i18n';

const panel = 'not-prose my-6 rounded-xl border border-fd-border bg-fd-card p-4 sm:p-6';
const btn = 'rounded-md border border-fd-border px-3 py-2 text-sm hover:bg-fd-accent disabled:opacity-40';
const select = 'rounded border border-fd-border bg-fd-background p-2';
const hex = (n:number) => n.toString(16).toUpperCase().padStart(2,'0');
function Result({children}:{children:React.ReactNode}) {return <div className="mt-3 rounded bg-fd-background p-3 text-sm" aria-live="polite">{children}</div>;}
export function UsbLesson(){
 const t=usePick();
 const [speed,setSpeed]=useState('3'); const [step,setStep]=useState(0);
 const stages=[
   t(['未连接','Not connected']),
   t(['读取描述符','Read descriptors']),
   t(['匹配驱动','Match the driver']),
   t(['打开并 claim 接口','Open and claim the interface']),
   t(['命令握手','Command handshake']),
   t(['提交采集请求','Submit capture requests'])];
 const codes=[
   t(['插入设备','Device inserted']),
   'libusb_get_device_descriptor(...)',
   'VID 1A86 / PID '+(speed==='3'?'5538':'5537'),
   'libusb_open(...); set_raw_io_default(handle, 0); libusb_claim_interface(handle, 0);',
   'EP 0x01 OUT → EP 0x81 IN',
   'EP 0x82 IN → SR_DF_LOGIC'];
 return <section className={panel}><strong>{t(['CH32H417 设备接入实验','CH32H417 device integration exercise'])}</strong><label className="my-3 flex items-center justify-between text-sm">{t(['连接方式','Connection type'])}<select className={select} value={speed} onChange={e=>{setSpeed(e.target.value);setStep(0)}}><option value="2">USB 2.0</option><option value="3">USB 3.0</option></select></label>
 <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{stages.map((s,i)=><div key={s} className={'rounded border p-3 text-xs '+(i===step?'border-blue-500 bg-blue-500/10':'border-fd-border')}>{i+1}. {s}</div>)}</div>
 <Result><code>{codes[step]}</code></Result><div className="mt-3 flex gap-2"><button className={btn} disabled={step===5} onClick={()=>setStep(s=>s+1)}>{t(['下一步','Next step'])}</button><button className={btn} onClick={()=>setStep(0)}>{t(['重新连接','Reconnect'])}</button></div></section>;
}
export function SamplingLesson(){
 const t=usePick();
 const [rate,setRate]=useState(1); const [period,setPeriod]=useState(4); const [offset,setOffset]=useState(0);
 const bits=Array.from({length:16},(_,i)=>((i/rate+offset)%period)<period/2?1:0);
 return <section className={panel}><strong>{t(['采样时钟实验','Sampling clock exercise'])}</strong><div className="mt-3 flex flex-wrap gap-4 text-sm"><label>{t(['采样率 MHz ','Sample rate MHz '])}<select className={select} value={rate} onChange={e=>setRate(+e.target.value)}>{[1,2,4].map(n=><option key={n}>{n}</option>)}</select></label><label>{t(['信号周期 µs ','Signal period µs '])}<select className={select} value={period} onChange={e=>setPeriod(+e.target.value)}>{[1,2,4,8].map(n=><option key={n}>{n}</option>)}</select></label><label>{t(['相位 µs ','Phase µs '])}<select className={select} value={offset} onChange={e=>setOffset(+e.target.value)}>{[0,0.25,0.5,0.75].map(n=><option key={n}>{n}</option>)}</select></label></div>
 <svg viewBox="0 0 560 110" className="mt-3 w-full" role="img" aria-label={t(['实际方波与采样点','Actual square wave and sampling points'])}><path d={Array.from({length:513},(_,i)=>{const t=i/512*16/rate;return (i?'L':'M')+(20+i/512*520)+' '+(((t+offset)%period)<period/2?20:65)}).join(' ')} stroke="currentColor" strokeWidth="1.5" fill="none"/>{bits.map((b,i)=><g key={i}><line x1={20+i*32.5} x2={20+i*32.5} y1="8" y2="85" stroke="currentColor" opacity=".2"/><circle cx={20+i*32.5} cy={b?20:65} r="4" fill="#0ea5e9"/><text x={20+i*32.5} y="100" fill="currentColor" textAnchor="middle" fontSize="10">{b}</text></g>)}</svg>
 <Result>{t(['采样间隔：','Sampling interval: '])}{1/rate} µs{t(['；每周期约 ','; about '])}{rate*period} {t(['点。采样结果：','points per period. Samples: '])}<code>{bits.join('')}</code></Result></section>;
}
export function PackingLesson(){
 const t=usePick();
 const [bits,setBits]=useState([1,0,1,0,0,0,0,1]); const value=bits.reduce((n,b,i)=>n|(b<<i),0);
 return <section className={panel}><strong>{t(['8 通道位打包实验','Eight-channel bit packing exercise'])}</strong><div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-8">{bits.map((b,i)=><button key={i} className={btn+(b?' bg-blue-500/15':'')} onClick={()=>setBits(old=>old.map((v,j)=>j===i?1-v:v))} aria-pressed={!!b}>D{i}<br/>{b}</button>)}</div><Result>{t(['二进制（D7 → D0）：','Binary (D7 → D0): '])}<code>{[...bits].reverse().join('')}</code>{t(['；十六进制：','; hex: '])}<strong>0x{hex(value)}</strong>{t(['；十进制：','; decimal: '])}{value}</Result><pre className="mt-3 text-xs">sample = {bits.map((b,i)=>'('+b+' &lt;&lt; '+i+')').join(' | ').replaceAll('&lt;','<')}</pre></section>;
}
export function LayoutLesson(){
 const t=usePick();
 const [pattern,setPattern]=useState(0); const [layout,setLayout]=useState('split');
 const bytes=Array.from({length:64},(_,s)=> ((s>>pattern)&1)|(((s>>(pattern+1))&1)<<1));
 const cross=Array.from({length:16},(_,k)=>Array.from({length:8},(_,b)=>((bytes[(k%8)*8+b]>>(k>=8?1:0))&1)<<b).reduce((a,b)=>a|b,0));
 const data=layout==='split'?bytes:cross;
 return <section className={panel}><strong>{t(['数据布局转换实验（2 通道，64 个样本）','Data layout conversion exercise (2 channels, 64 samples)'])}</strong><div className="my-3 flex flex-wrap gap-3"><select aria-label={t(['数据布局','Data layout'])} className={select} value={layout} onChange={e=>setLayout(e.target.value)}><option value="split">LA_SPLIT_DATA</option><option value="cross">LA_CROSS_DATA</option></select><button className={btn} onClick={()=>setPattern(p=>(p+1)%3)}>{t(['改变信号周期','Change the signal period'])}</button></div>
 <div className="grid grid-cols-8 gap-1 sm:grid-cols-16">{data.map((n,i)=><span key={i} title={'byte '+i} className={'rounded border border-fd-border p-1 text-center font-mono text-xs '+(layout==='cross'?(i<8?'bg-blue-500/15':'bg-emerald-500/15'):'')}>{hex(n)}</span>)}</div>
 <Result>length = {data.length} bytes{t(['；','; '])}{layout==='split'?t(['unitsize = 1；每字节一个采样点','unitsize = 1; one sample per byte']):t(['block_bytes = 8；蓝色 D0、绿色 D1；每位一个采样点','block_bytes = 8; blue D0, green D1; one sample per bit'])}{t(['。两种格式均表示每通道 64 个样本。','. Both formats represent 64 samples per channel.'])}</Result></section>;
}
export function QueueLesson(){
 const t=usePick();
 const [size,setSize]=useState(4); const [count,setCount]=useState(0); const [phase,setPhase]=useState<'idle'|'running'|'stopping'|'done'>('idle'); const [pending,setPending]=useState(0);
 return <section className={panel}><strong>{t(['异步传输队列实验','Asynchronous transfer queue exercise'])}</strong><label className="my-3 flex justify-between text-sm">{t(['传输槽数','Transfer slots'])}<select className={select} disabled={phase==='running'||phase==='stopping'} value={size} onChange={e=>{setSize(+e.target.value);setPhase('idle');setPending(0);setCount(0)}}>{[1,4,8].map(n=><option key={n}>{n}</option>)}</select></label><div className="grid grid-cols-4 gap-2">{Array.from({length:size},(_,i)=><div key={i} className={'rounded border border-fd-border p-3 text-center text-xs '+(i<pending?'bg-blue-500/15':'')}>#{i}<br/>{i<pending?(phase==='stopping'?t(['待取消回调','awaiting cancel callback']):t(['已提交','submitted'])):t(['空闲','idle'])}</div>)}</div>
 <div className="mt-3 flex flex-wrap gap-2"><button className={btn} disabled={phase==='running'||phase==='stopping'} onClick={()=>{setPhase('running');setPending(size);setCount(0)}}>{t(['启动','Start'])}</button><button className={btn} disabled={phase!=='running'} onClick={()=>setCount(c=>c+1)}>{t(['完成并重新提交','Complete and resubmit'])}</button><button className={btn} disabled={phase!=='running'} onClick={()=>setPhase('stopping')}>{t(['请求停止','Request stop'])}</button><button className={btn} disabled={phase!=='stopping'} onClick={()=>{setPending(pending-1);if(pending===1)setPhase('done')}}>{t(['处理取消回调','Handle cancel callbacks'])}</button></div><Result>{t(['已收数据：','Data received: '])}{count*64} KiB{t(['；在途请求：','; in flight: '])}{pending}{t(['；','; '])}{phase==='done'?t(['全部取消完成，可以释放资源并发送 END。','All cancellations are complete; resources can be released and END sent.']):phase==='stopping'?t(['尚不能释放在途 transfer。','In-flight transfers cannot be released yet.']):phase==='running'?t(['完成回调后重新提交，保持队列深度。','Resubmit after each completion to keep the queue full.']):t(['等待启动','Waiting to start'])}</Result></section>;
}
export function RawIoLesson(){
 const t=usePick();
 const [raw,setRaw]=useState(true); const [speed,setSpeed]=useState(1024); const [length,setLength]=useState(16);
 const valid=!raw||length%speed===0;
 return <section className={panel}><strong>{t(['WinUSB RAW_IO 约束实验','WinUSB RAW_IO constraint exercise'])}</strong><div className="my-3 flex flex-wrap gap-3 text-sm"><label><input type="checkbox" checked={raw} onChange={e=>setRaw(e.target.checked)}/> {t(['RAW_IO 开启','RAW_IO enabled'])}</label><label>{t(['最大包长','Max packet size'])} <select className={select} value={speed} onChange={e=>setSpeed(+e.target.value)}><option value={512}>512 B (HS)</option><option value={1024}>1024 B (SS)</option></select></label><label>{t(['读取长度','Read length'])} <select className={select} value={length} onChange={e=>setLength(+e.target.value)}>{[16,32,512,1024,65536].map(n=><option key={n}>{n}</option>)}</select></label></div><Result><strong>{valid?t(['满足本实验的长度条件','Satisfies the length condition in this exercise']):t(['不满足 RAW_IO 长度条件','Does not satisfy the RAW_IO length condition'])}</strong>{t(['：',': '])}{length} % {speed} = {length%speed}{t(['。','. '])}{raw?t(['适用于对齐的流式读取。','Suited to aligned streaming reads.']):t(['使用 WinUSB 默认读取策略。','Uses the WinUSB default read policy.'])} {t(['此实验只检查包长约束，不模拟所有 USB 错误。','This exercise only checks the packet-length constraint; it does not simulate every USB error.'])}</Result></section>;
}
export function CaptureLesson(){
 const t=usePick();
 const [mode,setMode]=useState('buffer'); const [n,setN]=useState(0); const [stopped,setStopped]=useState(false);
 const limit=8; const count=mode==='buffer'?Math.min(n,limit):n;
 return <section className={panel}><strong>{t(['Buffer / Stream 采集实验','Buffer / Stream capture exercise'])}</strong><select aria-label={t(['采集模式','Capture mode'])} className={select+' my-3 block'} value={mode} onChange={e=>{setMode(e.target.value);setN(0);setStopped(false)}}><option value="buffer">Buffer</option><option value="stream">Stream</option></select><div className="grid grid-cols-8 gap-1">{Array.from({length:8},(_,i)=><div key={i} className={'h-9 rounded border border-fd-border '+(i<Math.min(count,8)?'bg-blue-500/25':'')}/>)}</div><div className="mt-3 flex gap-2"><button className={btn} disabled={stopped||(mode==='buffer'&&n>=limit)} onClick={()=>setN(n+1)}>{t(['采集一块','Capture one block'])}</button><button className={btn} onClick={()=>setStopped(true)}>{t(['停止','Stop'])}</button><button className={btn} onClick={()=>{setN(0);setStopped(false)}}>{t(['重置','Reset'])}</button></div><Result>{t(['已采集 ','Captured '])}{count} {t(['块。','blocks. '])}{stopped?t(['用户停止','Stopped by the user']):mode==='buffer'&&n>=limit?t(['达到示例容量，结束采集','Reached the example capacity; capture finished']):mode==='stream'?t(['持续向主机发送，直到停止','Keeps streaming to the host until stopped']):t(['正在填充有限缓冲区','Filling the finite buffer'])}{t(['。示意图不代表所有设备的硬件时序。','. The illustration does not represent the hardware timing of every device.'])}</Result></section>;
}
