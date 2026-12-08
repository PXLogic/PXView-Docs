import type { ReactNode } from 'react';

type Locale = 'zh-CN' | 'en';
type Tone = 'neutral' | 'blue' | 'teal' | 'violet';
const tones: Record<Tone, string> = {
  neutral: '#64748b', blue: '#3b82f6', teal: '#0d9488', violet: '#8b5cf6',
};

function Node({ x, y, w, h, lines, tone = 'neutral' }: {
  x: number; y: number; w: number; h: number;
  lines: string[]; tone?: Tone;
}) {
  const color = tones[tone];
  return <g>
    <rect x={x} y={y} width={w} height={h} rx={8}
      fill={color} fillOpacity={0.12} stroke={color} strokeOpacity={0.8} />
    {lines.map((line, i) => <text key={i} x={x + w / 2}
      y={y + h / 2 + (i - (lines.length - 1) / 2) * 18 + 5}
      textAnchor="middle" fontSize={i === 0 ? 15 : 12}
      fontWeight={i === 0 ? 600 : 400} fill="currentColor">{line}</text>)}
  </g>;
}

function Arrow({ d, id, dashed = false, color = 'currentColor' }: {
  d: string; id: string; dashed?: boolean; color?: string;
}) {
  return <path d={d} fill="none" stroke={color} strokeWidth={1.6}
    strokeOpacity={0.72} strokeDasharray={dashed ? '5 4' : undefined}
    markerEnd={'url(#' + id + ')'} />;
}

function Diagram({ id, title, caption, height, children }: {
  id: string; title: string; caption: string; height: number; children: ReactNode;
}) {
  return <figure className="not-prose my-6 rounded-xl border border-fd-border bg-fd-card p-3 sm:p-4">
    <div className="overflow-x-auto">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox={'0 0 680 ' + height}
        role="img" aria-labelledby={id + '-title ' + id + '-desc'}
        data-architecture-diagram={id} className="mx-auto block h-auto w-full min-w-[560px] max-w-[800px]"
        fontFamily="inherit">
        <title id={id + '-title'}>{title}</title>
        <desc id={id + '-desc'}>{caption}</desc>
        <defs><marker id={id + '-arrow'} markerWidth={7} markerHeight={7}
          refX={6} refY={3.5} orient="auto" markerUnits="strokeWidth">
          <path d="M0 0 L7 3.5 L0 7 Z" fill="currentColor" opacity={0.72} />
        </marker></defs>
        {children}
      </svg>
    </div>
    <figcaption className="mt-3 text-center text-sm text-fd-muted-foreground">{caption}</figcaption>
  </figure>;
}

export function LaunchArchitecture({ locale }: { locale: Locale }) {
  const en = locale === 'en';
  const t = (zh: string, eng: string) => en ? eng : zh;
  const id = 'launch-architecture-arrow';
  const instances = [
    { x: 10, title: 'PXView.exe', subtitle: t('GUI · 手动采集', 'GUI · manual capture'), tone: 'blue' as const },
    { x: 235, title: 'pxviewd.exe', subtitle: t('Daemon · 控制台服务', 'Daemon · console service'), tone: 'teal' as const },
    { x: 460, title: 'PXView.exe --headless', subtitle: t('Agent 管理的子进程', 'Agent-owned child process'), tone: 'violet' as const },
  ];
  return <Diagram id="launch-architecture" height={485}
    title={t('PXView 启动入口与独立服务实例', 'PXView launch options and independent service instances')}
    caption={t('虚线表示客户端通过 MCP / WebSocket 连接服务；实线表示进程启动或数据访问。Core 是共享代码，各实例拥有独立会话，不是一个共享服务进程。', 'Dashed lines indicate client connections over MCP / WebSocket; solid lines indicate process launch or data access. Core is shared code, with independent sessions in each process.')}>
    <Node x={10} y={10} w={430} h={62} tone="blue"
      lines={[t('外部客户端', 'External clients'), 'CLI / Python SDK / Claude Code / Codex / DSH']} />
    <Node x={460} y={10} w={210} h={62} tone="violet"
      lines={['PXView Agent', t('Tauri 桌面 AI 客户端', 'Tauri desktop AI client')]} />
    <path d="M225 72 V112 H115 M225 112 H482" fill="none" stroke="currentColor" strokeWidth={1.6} strokeOpacity={0.65} strokeDasharray="5 4" />
    <text x={225} y={102} fontSize={12} textAnchor="middle" fill="currentColor">{t('通过 MCP 选择一个端点', 'Choose one MCP endpoint')}</text>
    <Arrow d="M115 112 V166" id={id} dashed />
    <Arrow d="M340 112 V166" id={id} dashed />
    <Arrow d="M482 112 V166" id={id} dashed />
    <Arrow d="M565 72 V166" id={id} dashed />
    <text x={555} y={130} fontSize={11} textAnchor="end" fill="currentColor">MCP / WS</text>
    <Arrow d="M655 72 V89 H676 V254 H663" id={id} />
    <text x={666} y={104} fontSize={11} textAnchor="end" fill="currentColor">{t('启动 / 清理', 'Start / stop')}</text>
    <text x={666} y={119} fontSize={11} textAnchor="end" fill="currentColor">{t('后台子进程', 'child process')}</text>
    {instances.map(({ x, title, subtitle, tone }) => <g key={title}>
      <rect x={x} y={168} width={210} height={207} rx={10}
        fill={tones[tone]} fillOpacity={0.045} stroke={tones[tone]} strokeDasharray="5 3" />
      <Node x={x + 8} y={176} w={194} h={42} tone={tone}
        lines={[t('MCP / WebSocket 服务', 'MCP / WebSocket'), '10110 / 10430*']} />
      <Node x={x + 8} y={230} w={194} h={48} tone={tone} lines={[title, subtitle]} />
      <Arrow d={'M' + (x + 105) + ' 218 V230'} id={id} />
      <Arrow d={'M' + (x + 105) + ' 278 V288'} id={id} />
      <Node x={x + 8} y={288} w={194} h={78} tone="neutral"
        lines={['PXView Core', t('独立会话 · 采集 · 解码', 'Own session · capture · decode'), 'libsigrok / libsigrokdecode']} />
      <Arrow d={'M' + (x + 105) + ' 375 V397 H340 V416'} id={id} />
    </g>)}
    <Node x={195} y={418} w={290} h={39} tone="neutral" lines={[t('逻辑分析仪（避免多实例争抢）', 'Logic analyzer (avoid contention)')]} />
    <text x={340} y={478} fontSize={11} textAnchor="middle" fill="currentColor">{t('* 服务启用时的默认端口；同机实例可能争用端口或 USB 设备。', '* Default ports when enabled; instances may contend for ports or USB devices.')}</text>
  </Diagram>;
}

export function CaptureArchitecture({ locale }: { locale: Locale }) {
  const en = locale === 'en';
  const t = (zh: string, eng: string) => en ? eng : zh;
  const id = 'capture-architecture-arrow';
  return <Diagram id="capture-architecture" height={486}
    title={t('SPLIT 与 CROSS 双数据路径', 'SPLIT and CROSS data paths')}
    caption={t('两种布局在同一个 Fork 中共存；worker 按 format 分流，最终写入同一逐通道快照结构。', 'Both layouts coexist in the fork. The worker dispatches by format and writes a common per-channel snapshot structure.')}>
    <Node x={10} y={10} w={210} h={70} tone="blue" lines={[t('通用驱动', 'General drivers'), 'FX2 / DSLogic / CH32 / SLogic', 'SPLIT']} />
    <Node x={235} y={10} w={210} h={70} tone="teal" lines={['PXLogic / Demo', t('通道块输出', 'Channel-block output'), 'CROSS']} />
    <Node x={460} y={10} w={210} h={70} tone="violet" lines={[t('PXL 文件回放', 'PXL file replay'), t('整组 / 尾部', 'Complete groups / tail'), 'CROSS + SPLIT']} />
    <Arrow d="M115 80 V96 H340 V110" id={id} />
    <Arrow d="M340 80 V110" id={id} />
    <Arrow d="M565 80 V96 H340 V110" id={id} />
    <Node x={100} y={112} w={480} h={50} lines={['sr_session_send()', t('规范化 format 与 CROSS 块宽', 'Normalize format and CROSS block width')]} />
    <Arrow d="M340 162 V178" id={id} />
    <Node x={100} y={180} w={480} h={50} lines={['LogicSnapshot::append_payload()', t('入队：format / unitsize / block_bytes', 'Enqueue: format / unitsize / block_bytes')]} />
    <Arrow d="M340 230 V246" id={id} />
    <Node x={100} y={248} w={480} h={45} lines={[t('异步写入 worker', 'Async writer worker'), t('按 format 分流', 'Dispatch by format')]} />
    <Arrow d="M340 293 V307 H170 V320" id={id} />
    <Arrow d="M340 293 V307 H510 V320" id={id} />
    <Node x={10} y={322} w={320} h={76} tone="blue" lines={['LA_SPLIT_DATA', 'append_payload_impl()', t('保留 unitsize，按物理通道提取位', 'Preserve unitsize; extract physical-channel bits')]} />
    <Node x={350} y={322} w={320} h={76} tone="teal" lines={['LA_CROSS_DATA', 'append_cross_payload()', t('整块对齐，按通道搬移数据', 'Align complete blocks; copy by channel')]} />
    <Arrow d="M170 398 V411 H340 V424" id={id} />
    <Arrow d="M510 398 V411 H340 V424" id={id} />
    <Node x={100} y={426} w={480} h={52} tone="neutral" lines={[t('统一逐通道位图 / Chunk Tree', 'Common per-channel bitmap / Chunk Tree'), t('波形显示 · 测量 · 协议解码', 'Waveform display · measurement · decoding')]} />
  </Diagram>;
}
