'use client';
import { useState } from 'react';
import { usePick } from '@/lib/ui-i18n';
const panel='not-prose my-6 rounded-xl border border-fd-border bg-fd-card p-4 sm:p-6';
const button='rounded-md border border-fd-border px-3 py-2 text-sm hover:bg-fd-accent';
function path(bits:number[],x:number,w:number,y:number,h:number){
 return bits.map((b,i)=>`${i?'V':'M'+x+' '}${y-b*h} H${x+(i+1)*w}`).join(' ');
}
export function UartLesson(){
 const t=usePick();
 const [value,setValue]=useState(0x96);
 const [baud,setBaud]=useState(100000);
 const [stop,setStop]=useState(1);
 const [step,setStep]=useState(0);
 const bits=[1,0,...Array.from({length:8},(_,i)=>(value>>i)&1),stop,1];
 const names=['IDLE','START',...Array.from({length:8},(_,i)=>'D'+i),'STOP','IDLE'];
 const count=Math.max(0,Math.min(8,step-1));
 return <div className={panel}>
 <div className="font-semibold">UART · {t(['位中心采样实验','bit-center sampling exercise'])}</div>
 <div className="mt-3 grid gap-2 sm:grid-cols-3">
 <label className="text-sm">{t(['数据（十进制）','Data (decimal)'])}<input type="number" min={0} max={255} value={value} onChange={e=>{setValue(Math.max(0,Math.min(255,Math.trunc(Number(e.target.value)||0))));setStep(0)}} className="block w-full rounded border border-fd-border bg-fd-background p-2"/></label>
 <label className="text-sm">{t(['波特率','Baud rate'])}<select value={baud} onChange={e=>setBaud(Number(e.target.value))} className="block w-full rounded border border-fd-border bg-fd-background p-2">{[9600,100000,115200].map(v=><option key={v}>{v}</option>)}</select></label>
 <label className="text-sm">{t(['停止位','Stop bit'])}<select value={stop} onChange={e=>{setStop(Number(e.target.value));setStep(0)}} className="block w-full rounded border border-fd-border bg-fd-background p-2"><option value={1}>{t(['1（正常）','1 (valid)'])}</option><option value={0}>{t(['0（错误）','0 (invalid)'])}</option></select></label>
 </div>
 <svg viewBox="0 0 600 118" className="mt-4 w-full" role="img" aria-label={t(['UART 帧波形及采样中心','UART frame waveform with sampling centers'])}>
 {bits.map((b,i)=><g key={i}><rect x={12+i*48} y={8} width={48} height={92} fill={i===step&&step>0?'#0ea5e9':'currentColor'} opacity={i===step&&step>0?.14:.025}/><text x={36+i*48} y={17} fill="currentColor" textAnchor="middle" fontSize="10">{names[i]}</text>{i>0&&i<11&&<line x1={36+i*48} x2={36+i*48} y1={23} y2={86} stroke="#0ea5e9" strokeDasharray="3 3"/>}<text x={36+i*48} y={99} fill="currentColor" fontSize="11" textAnchor="middle">{b}</text></g>)}
 <path d={path(bits,12,48,77,36)} stroke="currentColor" strokeWidth="2" fill="none"/>
 </svg>
 <div className="flex flex-wrap gap-2"><button className={button} disabled={step===10} onClick={()=>setStep(Math.min(10,step+1))}>{t(['采样下一位','Sample next bit'])}</button><button className={button} onClick={()=>setStep(0)}>{t(['重置','Reset'])}</button></div>
 <div className="mt-3 rounded bg-fd-background p-3 text-sm">{t(['位时间：','Bit time: '])}{(1e6/baud).toFixed(3)} µs{t(['；已接收 ','; received '])}{count}/8 {t(['位；累积值：','bits; accumulated: '])}0x{(value&((1<<count)-1)).toString(16).toUpperCase().padStart(2,'0')}{step===10&&<div className="mt-2 font-semibold">{stop?t(['正常帧','Valid frame']):'Invalid stop bit'}</div>}</div>
 </div>;
}
export function I2cLesson(){
 const t=usePick();
 const [addr,setAddr]=useState(80);
 const [read,setRead]=useState(false);
 const [ack,setAck]=useState(true);
 const [step,setStep]=useState(0);
 const byte=(addr<<1)|Number(read);
 const bits=Array.from({length:8},(_,i)=>(byte>>(7-i))&1);
 const scl=[1,1],sda=[1,0];
 for(const bit of [...bits,Number(!ack)]){scl.push(0,1);sda.push(bit,bit)}
 scl.push(0,1,1);sda.push(0,0,1);
 const stages=[
   t(['空闲','Idle']),
   'START',
   ...bits.map((_,i)=>t([`地址位 ${i+1}`,`Address bit ${i+1}`])),
   t(['ACK / NACK','ACK / NACK']),
   'STOP'];
 const progress=step===0?1:step===1?2:step===11?scl.length:2+2*(step-1);
 return <div className={panel}><div className="font-semibold">I²C · {t(['地址与第九位应答','address and the ninth acknowledge bit'])}</div>
 <div className="mt-3 grid gap-2 sm:grid-cols-3">
 <label className="text-sm">{t(['7 位地址（十进制）','7-bit address (decimal)'])}<input type="number" min={0} max={127} value={addr} onChange={e=>{setAddr(Math.max(0,Math.min(127,Math.trunc(Number(e.target.value)||0))));setStep(0)}} className="block w-full rounded border border-fd-border bg-fd-background p-2"/></label>
 <label className="text-sm">{t(['方向','Direction'])}<select value={String(read)} onChange={e=>{setRead(e.target.value==='true');setStep(0)}} className="block w-full rounded border border-fd-border bg-fd-background p-2"><option value="false">{t(['写 W','Write W'])}</option><option value="true">{t(['读 R','Read R'])}</option></select></label>
 <label className="text-sm">{t(['第九位','Ninth bit'])}<select value={String(ack)} onChange={e=>{setAck(e.target.value==='true');setStep(0)}} className="block w-full rounded border border-fd-border bg-fd-background p-2"><option value="true">ACK</option><option value="false">NACK</option></select></label></div>
 <svg viewBox="0 0 600 135" className="mt-4 w-full" role="img" aria-label={t(['I2C 地址事务波形','I2C address transaction waveform'])}>
 <rect x={48} y={8} width={progress*23} height={111} fill="#0ea5e9" opacity=".12"/>
 {Array.from({length:9},(_,i)=><line key={i} x1={48+(3+i*2)*23} x2={48+(3+i*2)*23} y1={8} y2={117} stroke="#0ea5e9" strokeDasharray="3 3"/>)}
 <path d={path(scl,48,23,53,29)} stroke="currentColor" strokeWidth="2" fill="none"/>
 <path d={path(sda,48,23,103,29)} stroke="#16a34a" strokeWidth="2" fill="none"/>
 <g fill="currentColor" fontSize="11"><text x="6" y="42">SCL</text><text x="6" y="92">SDA</text><text x="76" y="125">S</text><text x="564" y="125">P</text></g></svg>
 <div className="flex gap-2"><button className={button} disabled={step===11} onClick={()=>setStep(Math.min(11,step+1))}>{t(['下一事件','Next event'])}</button><button className={button} onClick={()=>setStep(0)}>{t(['重置','Reset'])}</button></div>
 <div className="mt-3 rounded bg-fd-background p-3 text-sm">{t(['当前：','Current: '])}{stages[step]}{t(['；地址字节 ','; address byte '])}0x{byte.toString(16).toUpperCase().padStart(2,'0')}{t(['；设备地址 ','; device address '])}0x{addr.toString(16).toUpperCase().padStart(2,'0')} {read?'R':'W'}{step>=10&&<div>{t(['应答：','Acknowledgement: '])}{ack?'ACK (0)':'NACK (1)'}</div>}</div></div>;
}
export function SpiModeLesson(){
 const t=usePick();
 const [mode,setMode]=useState(0);
 const [order,setOrder]=useState('msb');
 const [step,setStep]=useState(0);
 const cpol=mode>>1,cpha=mode&1;
 const bits=Array.from({length:8},(_,i)=>(0x96>>(order==='msb'?7-i:i))&1);
 const clk=[cpol],data=[bits[0]];
 bits.forEach((b,i)=>{clk.push(1-cpol,cpol);data.push(b,cpha?b:(bits[i+1]??b))});
 return <div className={panel}><div className="font-semibold">SPI · {t(['四种时钟模式','the four clock modes'])}</div>
 <div className="mt-3 flex flex-wrap gap-2">{[0,1,2,3].map(m=><button key={m} className={button+(m===mode?' bg-blue-500/10 border-blue-500':'')} aria-pressed={m===mode} onClick={()=>{setMode(m);setStep(0)}}>Mode {m}</button>)}</div>
 <label className="mt-3 flex justify-between text-sm">{t(['位序','Bit order'])}<select value={order} onChange={e=>{setOrder(e.target.value);setStep(0)}} className="rounded border border-fd-border bg-fd-background p-2"><option value="msb">MSB first</option><option value="lsb">LSB first</option></select></label>
 <svg viewBox="0 0 600 132" className="mt-4 w-full" role="img" aria-label={t(['SPI 时钟和数据采样边沿','SPI clock and data sampling edges'])}>
 {bits.map((_,i)=><g key={i}><line x1={52+(1+2*i+cpha)*31} x2={52+(1+2*i+cpha)*31} y1={10} y2={110} stroke="#0ea5e9" opacity={i<step?1:.35} strokeDasharray="3 3"/><circle cx={52+(1+2*i+cpha)*31} cy={bits[i]?74:102} r={i<step?4:2} fill="#0ea5e9"/></g>)}
 <path d={path(clk,52,31,49,29)} stroke="currentColor" strokeWidth="2" fill="none"/><path d={path(data,52,31,102,28)} stroke="#16a34a" strokeWidth="2" fill="none"/>
 <g fill="currentColor" fontSize="11"><text x="5" y="36">CLK</text><text x="5" y="91">MOSI</text></g></svg>
 <div className="flex gap-2"><button className={button} disabled={step===8} onClick={()=>setStep(Math.min(8,step+1))}>{t(['采样下一位','Sample next bit'])}</button><button className={button} onClick={()=>setStep(0)}>{t(['重置','Reset'])}</button></div>
 <div className="mt-3 rounded bg-fd-background p-3 text-sm">CPOL={cpol}，CPHA={cpha}{t(['；','; '])}{cpol===cpha?t(['上升沿','rising edge']):t(['下降沿','falling edge'])}{t(['采样；',' sampling; '])}{step}/8 {t(['位；','bits; '])}{step===8?'0x96':bits.slice(0,step).join('')||t(['等待采样','waiting for samples'])}</div></div>;
}
