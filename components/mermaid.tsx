'use client';

import { useEffect, useId, useState } from 'react';
import { usePick } from '@/lib/ui-i18n';

export function Mermaid({ chart }: { chart: string }) {
  const t = usePick();
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [svg, setSvg] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    let disposed = false;
    let generation = 0;
    const render = async () => {
      const current = ++generation;
      try {
        const { default: mermaid } = await import('mermaid');
        if (disposed || current !== generation) return;
        const dark = document.documentElement.classList.contains('dark');
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: dark ? 'dark' : 'default',
          fontFamily: 'inherit',
          flowchart: { htmlLabels: false, useMaxWidth: true },
        });
        const result = await mermaid.render('mermaid-' + id + '-' + current, chart);
        if (!disposed && current === generation) {
          setSvg(result.svg);
          setError('');
        }
      } catch {
        if (!disposed && current === generation) setError(t(['流程图渲染失败，可查看下方源码。','Diagram rendering failed; the source is shown below.']));
      }
    };
    void render();
    const observer = new MutationObserver(() => { void render(); });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => { disposed = true; observer.disconnect(); };
  }, [chart, id]);
  return <figure className="not-prose my-6 overflow-hidden rounded-xl border border-fd-border bg-fd-card p-4">
    {error ? <div role="alert"><p className="text-sm">{error}</p><pre className="overflow-auto whitespace-pre-wrap text-xs">{chart}</pre></div> :
      svg ? <div className="flex justify-center overflow-x-auto [&_svg]:h-auto [&_svg]:max-w-full" dangerouslySetInnerHTML={{ __html: svg }} /> :
      <div className="py-8 text-center text-sm text-fd-muted-foreground">{t(['正在加载流程图…','Loading diagram…'])}</div>}
  </figure>;
}
