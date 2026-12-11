"""Build the stand-alone download from the web entry point."""
from pathlib import Path
import base64

root=Path(__file__).parent
html=(root/'index.html').read_text()
html=html.replace('<html lang="de">','<html lang="de" data-offline>')
css=(root/'style.css').read_text()
html=html.replace('<link rel="stylesheet" href="style.css?v=1">','<style>'+css+'</style>')
for name in ['shared/saved-games.js','model.js','app.js']:
    html=html.replace(f'<script defer src="{name}?v=1"></script>','')
    code=(root/name).read_text().replace('</script','<\\/script')
    html=html.replace('</body>','<script>'+code+'</script>\n</body>',1)
art=base64.b64encode((root/'assets/andy.webp').read_bytes()).decode('ascii')
html=html.replace('src="assets/andy.webp"','src="data:image/webp;base64,'+art+'"')
out=root/'download'/'hamsterheim-4m3.html'
out.parent.mkdir(exist_ok=True)
out.write_text(html)
