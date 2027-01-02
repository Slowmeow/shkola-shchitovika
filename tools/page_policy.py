"""Политика страницы и контрольные суммы всех исполняемых скриптов."""
from base64 import b64encode
from hashlib import sha256, sha384
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
def integrity(data):
    return 'sha256-' + b64encode(sha256(data).digest()).decode('ascii')

def protect(html, local=False):
    hashes = []
    def sign(match):
        if match[1]:
            src=match[1]
            digest=integrity((ROOT / src.split('?')[0]).read_bytes())
            hashes.append(digest)
            return f'<script src="{src}" integrity="{digest}"></script>'
        hashes.append(integrity(match[2].replace('\r\n','\n').encode('utf-8')))
        return match[0]

    html = re.sub(r'<script(?: src="([^"]+)")?>(.*?)</script>',sign,html,flags=re.S)
    meta=''
    if not local:
        three = integrity((ROOT / 'vendor/three-r160.min.js').read_bytes())
        hashes.append(three)
        loader = (ROOT / 'js/sim-ex-meter.js').read_text(encoding='utf-8')
        for part in ('housings', 'ohm-forms'):
            asset = (ROOT / 'js' / f'sim-ex-{part}.js').read_bytes()
            digest = b64encode(sha384(asset).digest()).decode('ascii')
            if f"'{digest}'" not in loader:
                raise ValueError(f'Проверьте контрольную сумму модели {part}')
            hashes.append('sha384-' + digest)
        meta=f'<meta name="shk-three" content="{three}">\n'
    rules = [
        "default-src 'none'", "base-uri 'none'", "object-src 'none'", "form-action 'none'",
        "frame-src 'none'", "script-src-attr 'none'",
        "script-src " + ' '.join("'"+h+"'" for h in hashes),
        "style-src 'self' 'unsafe-inline'", "font-src 'self' data:",
        "img-src 'self' data: blob:", "media-src 'self' data: blob:",
        "connect-src 'none'" if local else "connect-src 'self'",
        "manifest-src 'self'", "worker-src 'none'" if local else "worker-src 'self'"
    ]
    meta += '<meta http-equiv="Content-Security-Policy" content="' + '; '.join(rules) + '">\n'
    meta += '<meta name="referrer" content="no-referrer">'
    return html.replace('<meta charset="utf-8">', '<meta charset="utf-8">\n'+meta,1)
