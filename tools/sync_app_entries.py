#!/usr/bin/env python3
"""Keep the two installable pages in sync with the legacy source page."""
from pathlib import Path
import re,sys
root=Path(__file__).resolve().parent.parent/'docs'
source=(root/'index.html').read_text()
for variant in ('play','dev'):
    is_dev=variant=='dev'
    # Base is only for same-origin resources. The URL path itself stays in its own manifest scope.
    def entry():
        if is_dev:
            return """<base href="../">
<script id="gameEntryRoute">
if (!/[?&]dev=1(&|$)/.test(location.search)) {
  const to = new URL(location.href);
  to.searchParams.set('dev','1');
  history.replaceState(history.state,'',to.href);
}
</script>"""
        return """<base href="../">
<script id="gameEntryRoute">
if (/[?&]dev=1(&|$)/.test(location.search) && /^https?:$/.test(location.protocol)) {
  const to = new URL('../dev/', location.href);
  to.search = location.search;
  to.hash = location.hash;
  location.replace(to.href);
}
</script>"""
    html,n=re.subn(r'<script id="gameEntryRoute">[\s\S]*?</script>',lambda m:entry(),source,count=1)
    assert n==1
    # Serve the proper install identity in the original HTML, rather than relying on JS to swap it.
    if is_dev:
        html=html.replace('data-app-boot="normal"','data-app-boot="dev"',1)
        html=html.replace('id="gameThemeColor" name="theme-color" content="#1c1b1b"','id="gameThemeColor" name="theme-color" content="#ddcfbf"',1)
        html=html.replace('<title>リトルヘックス LITTLE HEXES</title>','<title>リトルヘックス LITTLE HEXES DEV</title>',1)
        html=html.replace('assets/icon-192.png','assets/icon-dev-192.png',1).replace('assets/icon-180.png','assets/icon-dev-180.png',1)
        html=html.replace('href="manifest.webmanifest','href="manifest-dev.webmanifest',1)
        html=html.replace('id="gameAppTitle" name="apple-mobile-web-app-title" content="リトルヘックス"','id="gameAppTitle" name="apple-mobile-web-app-title" content="リトルヘックス DEV"',1)
    out=root/variant/'index.html'
    if '--check' in sys.argv:
        assert out.is_file() and out.read_text()==html, f'{out} is stale; run tools/sync_app_entries.py'
    else:
        out.parent.mkdir(exist_ok=True);out.write_text(html)
