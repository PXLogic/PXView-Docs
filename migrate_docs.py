from pathlib import Path
import sys, re, json, shutil
root=Path(__file__).resolve().parent
sys.path.insert(0,str(root/'.migration-tools'))
import fitz
src=root.parent
docs=root/'content/docs'
assets=root/'public/manual/ug25'
assets.mkdir(parents=True,exist_ok=True)
archive=root/'public/manual'
shutil.copy2(src/'doc/ug25.pdf',archive/'ug25.pdf')
pdf=fitz.open(src/'doc/ug25.pdf')
groups=[
('installation','安装与认识软件',4,11),
('connection','设备连接与安全',12,15),
('first-capture','第一次手动采集',16,19),
('capture-modes','采集模式与波形高度',20,23),
('threshold','阈值电压',24,25),
('trigger','触发设置',26,27),
('filter-clock-pwm','滤波、采样时钟与 PWM',28,29),
('sample-rate','采样率与采样时间',30,31),
('channels','通道设置',32,33),
('measurement','波形测量与查看',33,36),
('decode','协议解码',36,38),
('files-export','文件保存与数据导出',39,42),
('disk-filter','磁盘缓存与滤波面板',43,43)]
def safe(s):
    return s.replace('&','&amp;').replace('<','&lt;').replace('>','&gt;').replace('{','&#123;').replace('}','&#125;')
def front(title,desc):
    return '---\ntitle: '+json.dumps(title,ensure_ascii=False)+'\ndescription: '+json.dumps(desc,ensure_ascii=False)+'\n---\n\n'
def write(p,s):
    p.parent.mkdir(parents=True,exist_ok=True)
    p.write_text(s,encoding='utf-8')
manual=docs/'manual'
for slug,title,start,end in groups:
    body=front(title,'原用户手册 V1.20 对应章节')
    body+='> 历史手册：ug25.pdf，2024-11-25 修订。以下操作和截图来自旧版本；功能、硬件规格和界面需按当前版本复核。\n\n'
    for num in range(start,end+1):
        page=pdf[num-1]
        body+=f'## 原手册第 {num} 页\n\n'
        blocks=page.get_text('dict',sort=True)['blocks']
        for n,b in enumerate(blocks):
            if b['type']==0:
                lines=[''.join(s['text'] for s in l['spans']).strip() for l in b['lines']]
                t=' '.join(x for x in lines if x and x!=str(num)).strip()
                if not t: continue
                t=t.replace('','•').replace('·需要','需要')
                body+=safe(t)+'\n\n'
            elif b['type']==1:
                rect=fitz.Rect(b['bbox'])
                if rect.width<30 or rect.height<20: continue
                name=f'p{num:02d}-{n:02d}.png'
                page.get_pixmap(matrix=fitz.Matrix(2,2),clip=rect,alpha=False).save(assets/name)
                body+=f'![原手册第 {num} 页操作图](/manual/ug25/{name})\n\n'
        page_name=f'page-{num:02d}.png'
        page.get_pixmap(matrix=fitz.Matrix(1.5,1.5),alpha=False).save(assets/page_name)
        body+=f'[查看原始页面图](/manual/ug25/{page_name})\n\n'
    write(manual/(slug+'.mdx'),body)
write(manual/'index.mdx',front('基础用户手册','传统图形界面操作')+'本手册不要求使用 AI、MCP 或命令行。以下章节由旧版用户手册迁移。\n\n'+''.join(f'- [{title}](/docs/manual/{slug})\n' for slug,title,_,_ in groups)+'\n[下载旧版原始 PDF](/manual/ug25.pdf)\n')
write(manual/'meta.json',json.dumps({'title':'基础用户手册','pages':['index']+[g[0] for g in groups]},ensure_ascii=False,indent=2))
# Preserve original Markdown as downloads, and convert to MDX while escaping inline JSX-sensitive text outside code.
ref=docs/'reference'
mapping=[
(src/'doc/MCP与Web客户端使用指南.md','mcp-original','MCP 与 Web 客户端原始指南'),
(src/'pxview-automation/README.md','automation','自动化工具原始说明'),
(src/'pxview-automation/docs/cli-reference.md','cli-reference','CLI 完整命令参考'),
(src/'pxview-automation/docs/api-reference.md','python-api','Python API 参考'),
(src/'pxview-automation/docs/examples.md','examples','Python 自动化示例')]
def convert_md(t):
    # Preserve fenced code and inline code; escape raw MDX-sensitive text only.
    out=[]; fenced=False; marker=''
    for line in t.splitlines():
        m=re.match(r'^\s*(```+|~~~+)',line)
        if m:
            if not fenced: fenced=True; marker=m.group(1)[0]
            elif m.group(1)[0]==marker: fenced=False
            out.append(line); continue
        if fenced or line.startswith('    '): out.append(line); continue
        parts=re.split(r'(`[^`]*`)',line)
        out.append(''.join(x if i%2 else x.replace('<','&lt;').replace('{','&#123;').replace('}','&#125;') for i,x in enumerate(parts)))
    return '\n'.join(out)+'\n'
for path,slug,title in mapping:
    t=path.read_text(encoding='utf-8-sig')
    t=re.sub(r'\]\((?:docs/)?api-reference\.md\)','](/docs/reference/python-api)',t)
    t=re.sub(r'\]\((?:docs/)?cli-reference\.md\)','](/docs/reference/cli-reference)',t)
    t=re.sub(r'\]\((?:docs/)?examples\.md\)','](/docs/reference/examples)',t)
    t=re.sub(r'^# [^\n]+\n','',t,count=1)
    write(ref/(slug+'.mdx'),front(title,'现有工程文档迁移')+'> 原工程文档迁移，未完成当前版本实测。旧文档之间的工具数量、端点及版本可能不一致。\n\n'+convert_md(t))
write(ref/'index.mdx',front('技术参考','现有 MCP、CLI 与 Python 完整资料')+''.join(f'- [{title}](/docs/reference/{slug})\n' for _,slug,title in mapping))
write(ref/'meta.json',json.dumps({'title':'技术参考','pages':['index']+[x[1] for x in mapping]},ensure_ascii=False,indent=2))
write(docs/'meta.json',json.dumps({'pages':['index','quick-start','guide','manual','ai','mcp','cli','python','reference']},indent=2))
for name,link in [('guide','manual'),('mcp','reference/mcp-original'),('cli','reference/cli-reference'),('python','reference/python-api')]:
    p=docs/(name+'.mdx')
    t=p.read_text(encoding='utf-8')
    t+='\n## 完整文档\n\n[继续阅读迁移后的详细资料](/docs/'+link+')\n'
    write(p,t)
print('Migrated',len(groups),'manual chapters,',len(mapping),'reference documents;',len(list(assets.glob('*.png'))),'images.')
