import Link from 'next/link';
import { ArrowRight, BookOpen, Sparkles, Plug, Terminal, Code, Activity } from 'lucide-react';
const sections = [
 ['Quick Start','From device selection to your first capture','/en/docs/manual/first-capture',Activity],
 ['User Guide','Installation, acquisition, triggering, measurement, and decoding','/en/docs/manual',BookOpen],
 ['AI Analysis','Control PXView with natural language','/en/docs/ai',Sparkles],
 ['MCP Integration','Connect your AI tools','/en/docs/mcp',Plug],
 ['Command-Line Interface','Automate acquisition from scratch','/en/docs/cli',Terminal],
 ['Python SDK','Write repeatable test scripts','/en/docs/python',Code],
] as const;
export default function HomePage() {
 return <main className="mx-auto w-full max-w-6xl px-6 py-16 md:py-24">
 <section className="relative overflow-hidden rounded-3xl border border-fd-border bg-fd-card p-8 md:p-16">
 <div className="relative z-10 max-w-2xl">
 <p className="mb-5 text-xs font-semibold tracking-[.22em] text-blue-500">PXVIEW DOCUMENTATION / 01</p>
 <h1 className="text-4xl font-semibold tracking-tight md:text-6xl">Make every signal<br/>clearly visible.</h1>
 <p className="mt-6 max-w-xl text-lg leading-relaxed text-fd-muted-foreground">From your first manual capture to AI-powered automation, learn PXView through clear, practical tutorials.</p>
 <Link href="/en/docs/manual/first-capture" className="mt-8 inline-flex items-center gap-2 rounded-full bg-blue-600 px-5 py-3 text-sm font-medium text-white hover:bg-blue-500">Get started <ArrowRight size={16}/></Link>
 </div>
 <svg className="mt-10 w-full text-blue-500" viewBox="0 0 900 120" aria-hidden="true">
 {[0,1,2].map(i=><g key={i} transform={'translate(0 '+i*36+')'} opacity={1-i*.22}><path d="M0 25 H60 V4 H120 V25 H180 V4 H240 V25 H300 V4 H360 V25 H420 V4 H480 V25 H540 V4 H600 V25 H660 V4 H720 V25 H780 V4 H840 V25 H900" fill="none" stroke="currentColor" strokeWidth="2"/></g>)}
 </svg></section>
 <section className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{sections.map(([title,desc,href,Icon])=><Link key={href} href={href} className="group rounded-2xl border border-fd-border bg-fd-card p-6 transition hover:border-blue-500/70 hover:-translate-y-0.5"><Icon className="mb-5 text-blue-500" size={24}/><h2 className="text-lg font-semibold">{title}</h2><p className="mt-2 text-sm text-fd-muted-foreground">{desc}</p><ArrowRight className="mt-5 text-fd-muted-foreground group-hover:text-blue-500" size={16}/></Link>)}</section>
 </main>;
}
