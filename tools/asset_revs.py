#!/usr/bin/env python3
"""Generate content-addressed WebP URLs; unchanged art stays cached across releases."""
from pathlib import Path
import hashlib,json,re,runpy
root=Path(__file__).resolve().parent.parent/'docs'
revs={p.relative_to(root/'assets').with_suffix('').as_posix():hashlib.sha256(p.read_bytes()).hexdigest()[:10] for p in sorted((root/'assets').rglob('*.webp'))}
p=root/'data.js';s=p.read_text();s,n=re.subn(r'// ASSET_REVISIONS_BEGIN\n.*?\n// ASSET_REVISIONS_END','// ASSET_REVISIONS_BEGIN\nconst ASSET_REVISIONS = '+json.dumps(revs,separators=(',',':'))+';\n// ASSET_REVISIONS_END',s,flags=re.S);assert n==1;p.write_text(s)
for name in ['index.html','style.css']:
 p=root/name;s=p.read_text();s=re.sub(r'assets/([a-zA-Z0-9_/-]+)\.webp(?:\?v=[a-f0-9]+)?',lambda m:m.group(0) if m[1] not in revs else f'assets/{m[1]}.webp?v={revs[m[1]]}',s);p.write_text(s)
print(f'{len(revs)} content-addressed artwork files')

runpy.run_path(str(Path(__file__).with_name('sync_app_entries.py')))
