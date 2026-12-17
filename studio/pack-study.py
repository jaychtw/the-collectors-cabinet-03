from pathlib import Path
import base64
p=Path(__file__).parent
s=(p/'study.html').read_text().replace('/*OPTICS*/',(p/'optics.js').read_text())
(p.parent/'finder.html').write_text(s.replace('STILL_WEBP',base64.b64encode((p/'Dadaocheng.webp').read_bytes()).decode()))
