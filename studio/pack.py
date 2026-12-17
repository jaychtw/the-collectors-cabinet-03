import base64
from pathlib import Path
p=Path(__file__).resolve().parent
page=(p/'viewer.html').read_text()
for key in ['three.min.js','meshes.js','app.js','optics.js']:
 page=page.replace('/*'+key+'*/',(p/key).read_text())
page=page.replace('STILL_WEBP',base64.b64encode((p/'Dadaocheng.webp').read_bytes()).decode())
(p.parent/'index.html').write_text(page)
