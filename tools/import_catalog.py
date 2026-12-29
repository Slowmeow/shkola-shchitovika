"""Import reviewed batches, check PDFs and regenerate a separate offline library.

python tools/import_catalog.py --archive old.zip --output new.zip DIR1 DIR2
Add --write only after checking the preview. Each DIR contains batch.json and
the named PDF files. Requires pypdfium2. Never downloads data or publishes it.
"""
import argparse
import hashlib
import html
import json
import re
import tempfile
import zipfile
from pathlib import Path
from urllib.parse import urlsplit, urldefrag

import pypdfium2 as pdf

ROOT = Path(__file__).resolve().parents[1]
GROUP = {'afdd':'УЗДП','mcb':'Автоматы','box':'Щиты','rcd':'УЗО и дифавтоматы','rcbo':'УЗО и дифавтоматы',
         'rn':'Реле и автоматика','sw':'Коммутация','spd':'УЗИП','km':'Коммутация',
         'timer':'Реле и автоматика','lamp':'Индикация','socket':'Электроустановка',
         'nbus':'Клеммы и блоки','cross':'Клеммы и блоки','meter':'Учёт и измерения',
         'bell':'Электроустановка','other':'Аксессуары','sensor':'Реле и автоматика',
         'control':'Реле и автоматика','motor':'Силовая защита','tools':'Инструменты',
         'conduit':'Гофра и металлорукав','fixing':'Крепёж для кабеля',
         'cable':'Кабели','terminal':'Клеммы и блоки'}


def check(condition, reason):
    if not condition:
        raise ValueError(reason)


def validate_url(url):
    p = urlsplit(url)
    check(p.scheme == 'https' and p.hostname and not p.username and not p.password
          and not re.search(r'[\s<>\\"]',url), 'Invalid source URL: '+url)


def lookup(url):
    return urldefrag(url).url


def check_page(url, papers):
    validate_url(url)
    key, fragment = urldefrag(url)
    if fragment and key in papers:
        m = re.fullmatch(r'page=(\d+)', fragment)
        check(m and 1 <= int(m[1]) <= papers[key]['pages'], 'Invalid page: '+url)
    return key in papers


def validate_pdf(body, paper):
    check(body.startswith(b'%PDF-') and b'%%EOF' in body[-8192:], paper['name'])
    with pdf.PdfDocument(body) as doc:
        check(len(doc) == paper['pages'] and len(doc) > 0, 'Page count: '+paper['name'])
        for i in range(len(doc)):
            page = doc[i]
            check(min(page.get_size()) > 0, 'Empty page: '+paper['name'])
            page.close()


def load_js(path):
    header, data = path.read_text('utf8').split('=',1)
    return header, json.loads(data.strip().removesuffix(';'))


def render_js(header, rows):
    items = [json.dumps(r,ensure_ascii=False,separators=(',',':')).replace('<',r'\u003c') for r in rows]
    return header+'= [\n'+',\n'.join(items)+'\n];\n'


def merge(folder, products, papers, hashes, files):
    batch = json.loads((folder/'batch.json').read_text('utf8'))
    for src in batch['papers']:
        src = dict(src)
        name = src.pop('file')
        path = (folder/name).resolve()
        check(path.is_relative_to(folder.resolve()) and path.suffix.lower()=='.pdf',name)
        body = path.read_bytes()
        u = src['url']
        validate_url(u)
        check(u == lookup(u) and set(src)=={'url','name','type','kind','brand','pages'},u)
        digest = hashlib.sha256(body).hexdigest()
        if u in hashes:
            check(hashes[u] == digest and papers[u] == src,'Changed document: '+u)
            continue
        check(digest not in hashes.values(), 'PDF already indexed under another URL: '+u)
        validate_pdf(body, src)
        hashes[u] = digest
        papers[u] = src
        files[u] = path

    for d in batch['products']:
        art = d['art']
        check(isinstance(art,str) and art.strip()==art and art and d['name'] and d['brand'],str(art))
        check(d['kind'] in GROUP and d['spec'] and d['docs'],art)
        check(not (set(d)-{'art','link','brand','name','kind','docs','spec','poles','archived','mesh','cad','sid'}),art)
        check(all(isinstance(k,str) and k.strip() and isinstance(v,str) and v.strip() for k,v in d['spec']),art)
        check(len(dict(d['spec']))==len(d['spec']), 'Duplicate fields: '+art)
        validate_url(d['link'])
        matches = [check_page(u,papers) for _,u in d['docs']]
        check(any(matches),'No archived document: '+art)
        if art in products:
            current = products[art]
            for k,v in d.items():
                if k in ('spec','docs'):
                    check(all(row in current[k] for row in v),'Conflicting '+k+': '+art)
                else:
                    check(current.get(k)==v,'Conflicting article: '+art)
        else:
            products[art] = d

    for art,update in batch.get('updates',{}).items():
        check(set(update)<={'docs','spec'} and art in products,art)
        attrs = products[art]['spec']
        for k,v in update.get('spec',[]):
            check(isinstance(k,str) and k.strip() and isinstance(v,str) and v.strip(),art)
            if k not in dict(attrs):
                attrs.append([k,v])
            else:
                check(dict(attrs)[k]==v,'Conflicting field: '+art+' '+k)
        docs = products[art]['docs']
        for title,u in update.get('docs',[]):
            check(check_page(u,papers), 'Missing PDF: '+art)
            if not any(url == u for _,url in docs):
                docs.append([title,u])


def make_index(products, papers, local):
    esc = html.escape

    def link(url, label, cls):
        return f'<a target="_blank" rel="noopener noreferrer" class="{cls}" href="{esc(url)}">{label}</a>'

    def row(d, single=False):
        brand,art,name = d['brand'],d.get('art','Серия'),d['name']
        group = d['kind'] if single else GROUP[d['kind']]
        source = link(d['url' if single else 'link'],esc(brand)+' ↗','brand')
        docs = [(d['type'],d['url'])] if single else d['docs']
        links,extra = [],[]
        pointed = {lookup(url) for _,url in docs if '#' in url}
        for label,url in docs:
            if url in pointed:
                continue
            key,frag = urldefrag(url)
            if key not in local:
                continue
            p = papers[key]
            title = 'Паспорт серии' if label.startswith('Паспорт серии') else p['type']
            suffix = 'стр. '+frag[5:] if frag else str(p['pages'])+' стр.'
            dest = local[key]+('#'+frag if frag else '')
            links.append(link(dest,f'<b>{esc(title)}</b><small>{suffix}</small>','pdf'))
            extra.append(p['name']+' '+p['type'])
        if not links:
            links.append('<small>Только онлайн</small>')
            links.extend(link(u,esc(t)+' ↗','remote') for t,u in docs)
        return (f'<li data-kind="{esc(group)}" data-brand="{esc(brand)}" data-file="{int(bool(extra))}" '
                f'data-extra="{esc(" ".join(extra))}"><div class="item"><div class="meta">{source}'
                f'<code>{esc(art)}</code></div><h2>{esc(name)}</h2></div><div class="links">{"".join(links)}</div></li>')

    linked = {lookup(u) for d in products for _,u in d['docs']}
    single = [p for u,p in papers.items() if u not in linked]
    ordered = sorted(products,key=lambda d:(d['kind'] not in ('mcb','cable'),d['kind']!='mcb',d['brand'],d['name']))
    rows = [row(d) for d in ordered]+[row(p,True) for p in single]
    def opts(items):
        return ''.join('<option>'+esc(s)+'</option>' for s in sorted(set(items)))
    count = sum(any(lookup(u) in local for _,u in d['docs']) for d in products)
    data = dict(N=len(rows),NLOCAL=count,NITEMS=len(products),NFILES=len(papers),
                BRANDS=opts(x['brand'] for x in products+single),ROWS=''.join(rows),
                KINDS=opts([GROUP[x['kind']] for x in products]+[p['kind'] for p in single]))
    template = (ROOT/'tools/catalog-index.html').read_text('utf8')
    result = re.sub(r'@@([A-Z]+)@@',lambda m:str(data[m[1]]),template)
    refs = {html.unescape(path).split('#')[0] for path in re.findall('href="(PDF/[^"]+)"',result)}
    check(refs==set(local.values()),'Offline document links do not match')
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folders',type=Path,nargs='+')
    parser.add_argument('--archive',type=Path,required=True)
    parser.add_argument('--output',type=Path)
    parser.add_argument('--manifest',type=Path,help='URL to SHA-256 map for a legacy archive')
    parser.add_argument('--write',action='store_true')
    a = parser.parse_args()
    base = ROOT/'js/product-data.js'
    docs = ROOT/'js/series-papers.js'
    hp,prod = load_js(base)
    hs,series = load_js(docs)
    products = {p['art']:p for p in prod}
    papers = {p['url']:p for p in series}
    check(len(products)==len(prod) and len(papers)==len(series),'Duplicate source keys')
    files = {}
    with zipfile.ZipFile(a.archive) as z:
        hashes = json.loads(a.manifest.read_text('utf8') if a.manifest else z.read('manifest.json'))
        check(set(hashes)==set(papers) and len(set(hashes.values()))==len(hashes),'Archive does not match JS')
        for folder in a.folders:
            merge(folder,products,papers,hashes,files)
        gap = [p['art'] for p in products.values() if not any(lookup(u) in hashes for _,u in p['docs'])]
        print(json.dumps(dict(products=len(products),added=len(products)-len(prod),pdf=len(papers),
                              addedPDF=len(files),pages=sum(p['pages'] for p in papers.values()),
                              passports=sum('паспорт' in p['type'].lower() for p in papers.values()),
                              cable=sum(d['kind']=='cable' for d in products.values()),missing=gap),ensure_ascii=False))
        if not a.write:
            return
        check(a.output and a.output.resolve()!=a.archive.resolve() and a.output.suffix=='.zip','Choose another ZIP')
        old = {hashlib.sha256(z.read(p)).hexdigest():p for p in z.namelist() if p.lower().endswith('.pdf')}
        check(set(old)=={h for u,h in hashes.items() if u not in files},'Damaged input ZIP')
        names = {u:old.get(h,'PDF/'+h[:24]+'.pdf') for u,h in hashes.items()}
        check(len(set(names.values()))==len(names),'Duplicate paths')
        check(all(re.fullmatch(r'PDF/[^\\:#?]+\.pdf',n) and '..' not in n.split('/') for n in names.values()),'Unsafe path')
        page = make_index(list(products.values()),papers,names)
        with tempfile.TemporaryDirectory(dir=a.output.parent) as tmp:
            result = Path(tmp)/'new.zip'
            with zipfile.ZipFile(result,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=2) as out:
                out.writestr('index.html',page)
                out.writestr('manifest.json',json.dumps(hashes,ensure_ascii=False))
                for u,name in names.items():
                    data = files[u].read_bytes() if u in files else z.read(name)
                    out.writestr(name,data)
            with zipfile.ZipFile(result) as test:
                for u,name in names.items():
                    check(hashlib.sha256(test.read(name)).hexdigest()==hashes[u],name)
            result.replace(a.output)
    for path,header,rows in ((base,hp,products.values()),(docs,hs,papers.values())):
        path.write_text(render_js(header,rows),encoding='utf8',newline='\n')


if __name__ == '__main__':
    main()
