"""Однофайловое издание для локального просмотра. Сначала запустить build.py."""
from base64 import b64encode
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
if len(sys.argv) != 2:
    raise SystemExit('python tools/build_portable.py путь/Школа.html')
dest = Path(sys.argv[1]).resolve()
if dest in (ROOT / 'app.html', ROOT / 'index.html'):
    raise SystemExit('Выберите отдельный файл для локальной версии.')


def data(path, mime):
    return 'data:' + mime + ';base64,' + b64encode((ROOT / path).read_bytes()).decode('ascii')


def include(match):
    path = match[1]
    src = (ROOT / path).read_text('utf8')
    if path == 'js/volume.js':
        license_text = (ROOT / 'vendor/three.LICENSE.txt').read_text('utf8')
        lib = (ROOT / 'vendor/three-r160.min.js').read_text('utf8')
        src = '/*\n' + license_text + '\n*/\n' + lib + '\n' + src
    if path == 'js/photos.js':
        src = re.sub(r"'(img/\d+\.webp)'", lambda m: "'" + data(m[1], 'image/webp') + "'", src)
    if path == 'js/program.js':
        # Один локальный адрес для всех ссылок на колоду, без длинных href в разметке.
        deck = ROOT / 'anki/shkola-shchitovika.apkg'
        src += """
(function(){
  const raw = atob('""" + b64encode(deck.read_bytes()).decode('ascii') + """');
  const bytes = new Uint8Array(raw.length);
  for (let i=0; i<raw.length; i++) bytes[i]=raw.charCodeAt(i);
  SHK.anki.url=URL.createObjectURL(new Blob([bytes],{type:'application/octet-stream'}));
})();
"""
    src = re.sub('</script', lambda _: r'<\/script', src, flags=re.I)
    return '<script>\n' + src + '\n</script>'


html = (ROOT / 'index.html').read_text('utf8').replace("window.SHK_ENV='pages'", "window.SHK_ENV='local'")
html = re.sub('<link [^>]+>', '', html)
html = html.replace('</head>', '<link rel="icon" href="' + data('icons/favicon.svg', 'image/svg+xml') + '"></head>')
html = re.sub(r'url\((fonts/[^)]+)\)', lambda m: 'url(' + data(m[1], 'font/woff2') + ')', html)
html = html.replace('</style>', '/*\n' + (ROOT / 'fonts/OFL.txt').read_text('utf8') + '\n*/\n</style>')
html = re.sub(r'<script src="(js/[\w.-]+\.js)\?v=[^"]*"></script>', include, html)
html = html.replace('download target="_blank" rel="noopener"', 'download="shkola-shchitovika.apkg" target="_blank" rel="noopener"')
if '<script src=' in html:
    raise SystemExit('Не все скрипты встроены.')
dest.parent.mkdir(exist_ok=True, parents=True)
dest.write_text(html, encoding='utf-8', newline='\n')
print(f'{dest.name} — {dest.stat().st_size} байт')
