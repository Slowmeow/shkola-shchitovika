"""Однофайловое издание для локального просмотра. Сначала запустить build.py."""
from base64 import b64encode
from pathlib import Path
import re
import sys
from page_policy import protect

ROOT = Path(__file__).resolve().parents[1]
if len(sys.argv) not in (2, 3):
    raise SystemExit('python tools/build_portable.py путь/Школа.html [локальная_библиотека.shkcad]')
dest = Path(sys.argv[1]).resolve()
if dest in (ROOT / 'app.html', ROOT / 'index.html'):
    raise SystemExit('Выберите отдельный файл для локальной версии.')


def data(path, mime):
    return 'data:' + mime + ';base64,' + b64encode((ROOT / path).read_bytes()).decode('ascii')


def include(match):
    path = match[1]
    src = (ROOT / path).read_text('utf8')
    if path == 'js/panel-guide.js':
        import json
        items = {'img/'+p.name:data('img/'+p.name,'image/webp') for p in (ROOT/'img').glob('pg-*.webp')}
        items['audio/panel-guide.mp3']=data('audio/panel-guide.mp3','audio/mpeg')
        src='window.SHK.guideAssets='+json.dumps(items)+';\n'+src
    if path == 'js/volume.js':
        license_text = (ROOT / 'vendor/three.LICENSE.txt').read_text('utf8')
        lib = (ROOT / 'vendor/three-r160.min.js').read_text('utf8')
        src = '/*\n' + license_text + '\n*/\n' + lib + '\n' + src
    if path == 'js/media-data.js':
        import json
        meta = json.loads(src.split('=',1)[1].strip().rstrip(';'))
        for m in meta:
            mime = {'.mp4':'video/mp4','.webm':'video/webm','.gif':'image/gif','.webp':'image/webp'}[Path(m['filename']).suffix]
            m['embedded'] = data('img/'+m['filename'],mime)
        src = 'window.SHK.media='+json.dumps(meta,ensure_ascii=False)+';'
    if path == 'js/photos.js':
        src = re.sub(r"'(img/\d+\.webp)'", lambda m: "'" + data(m[1], 'image/webp') + "'", src)
    if path == 'js/program.js':
        import json
        # Assemble links once, without embedding a package in every anchor.
        for key in ('shkola-shchitovika','master','expert'):
            packed = b64encode((ROOT/'anki'/(key+'.apkg')).read_bytes()).decode('ascii')
            field = 'SHK.anki.url' if key == 'shkola-shchitovika' else 'SHK.anki.packs.'+key
            src += "\nSHK.anki.packs??={};"+field+"=URL.createObjectURL(new Blob([Uint8Array.from(atob('"+packed+"'),c=>c.charCodeAt(0))],{type:'application/octet-stream'}));"
        pics = {p.name:data(str(p.relative_to(ROOT)), 'image/'+p.suffix[1:]) for p in (ROOT/'anki/short').glob('shk2-*') if p.suffix in ('.png','.gif')}
        src += 'SHK.anki.figures='+json.dumps(pics)+';'
    src = re.sub('</script', lambda _: r'<\/script', src, flags=re.I)
    return '<script>\n' + src + '\n</script>'


html = (ROOT / 'index.html').read_text('utf8').replace("window.SHK_ENV='pages'", "window.SHK_ENV='local'")
html = re.sub(r'<meta (?:name="(?:shk-three|referrer)"|http-equiv="Content-Security-Policy")[^>]*>', '', html)
html = re.sub(r' integrity="sha256-[^"]+"', '', html)
html = re.sub('<link [^>]+>', '', html)
html = html.replace('</head>', '<link rel="icon" href="' + data('icons/favicon.svg', 'image/svg+xml') + '"></head>')
html = re.sub(r'url\((fonts/[^)]+)\)', lambda m: 'url(' + data(m[1], 'font/woff2') + ')', html)
html = html.replace('</style>', '/*\n' + (ROOT / 'fonts/OFL.txt').read_text('utf8') + '\n*/\n</style>')
html = re.sub(r'<script src="(js/[\w.-]+\.js)\?v=[^"]*"></script>', include, html)
html = html.replace('download target="_blank" rel="noopener"', 'download="shkola-shchitovika.apkg" target="_blank" rel="noopener"')
html = re.sub(r'"src": "(anki/media/shk-real-[a-z0-9-]+.webp)"', lambda m: '"src": "'+data(m[1],'image/webp')+'"', html)
if '<script src=' in html:
    raise SystemExit('Не все скрипты встроены.')
if len(sys.argv) == 3:
    pack = Path(sys.argv[2]).resolve()
    if dest.is_relative_to(ROOT) or dest == pack:
        raise SystemExit('Сохрани личную версию отдельно от репозитория и исходного набора.')
    raw = pack.read_bytes()
    if not raw.startswith(b'SHKCAD1\n') or len(raw) > 80 * 1024 * 1024:
        raise SystemExit('Нужна библиотека SHKCAD1 размером до 80 МиБ.')
    embedded = 'window.SHK.embeddedCad="' + b64encode(raw).decode('ascii') + '";'
    embedded += "if(!location.hash)history.replaceState(null,'','#builder.3d');"
    marker = '/* Локальная библиотека геометрии.'
    if marker not in html:
        raise SystemExit('Обнови index.html перед сборкой с библиотекой.')
    html = html.replace(marker, embedded + '\n' + marker, 1)
dest.parent.mkdir(exist_ok=True, parents=True)
dest.write_text(protect(html,local=True), encoding='utf-8', newline='\n')
print(f'{dest.name} — {dest.stat().st_size} байт')
