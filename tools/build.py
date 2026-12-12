"""Build a self-contained page and a reproducible source distribution."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED
import json
import re

ROOT=Path(__file__).resolve().parents[1]
DIST=ROOT/'docs'
DIST.mkdir(exist_ok=True)
(DIST/'.nojekyll').touch()
def read(name):
    return (ROOT/name).read_text(encoding='utf-8')

db={k:json.loads(read('data/'+k+'.json')) for k in ('book','history','oracle')}
data=json.dumps(db,ensure_ascii=False,allow_nan=False,separators=(',',':')).replace('</','<\\/')
parts={'DATA':data, 'STYLE':read('web/style.css'),'MATH':read('web/math.js'),'APP':read('web/app.js')}
html=re.sub(r'__([A-Z]+)__',lambda match:parts[match[1]],read('web/index.tpl'))
for k in parts:
    assert '__'+k+'__' not in html
(DIST/'index.html').write_bytes(html.encode())
files=[ROOT/'README.md',DIST/'index.html']
for sub in ('web','tools','data','proof','research','tests'):
    files.extend(f for f in (ROOT/sub).rglob('*') if f.is_file() and f.suffix in
        {'.js','.cjs','.css','.tpl','.py','.md','.json','.smt2'} and not f.name.startswith('.'))
with ZipFile(DIST/'investment-theorems.zip','w') as z:
    for f in sorted(files):
        name='index.html' if f.parent==DIST else f.relative_to(ROOT).as_posix()
        zi=ZipInfo('investment-theorems/'+name,(2026,12,12,0,0,0))
        zi.external_attr=0o100644<<16
        z.writestr(zi, f.read_bytes(), compress_type=ZIP_DEFLATED, compresslevel=9)
print('Built docs/index.html and docs/investment-theorems.zip', len(files), 'files')
