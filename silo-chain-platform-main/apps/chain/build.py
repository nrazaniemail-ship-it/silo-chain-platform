import json,sys
from pathlib import Path
d=Path(__file__).parent
app=(d/'app_data.json').read_text(encoding='utf-8')
html=(d/'head.html').read_text(encoding='utf-8')
js=(d/'engine.js').read_text(encoding='utf-8')+'\n'+'\n'.join((d/f).read_text(encoding='utf-8') for f in ['ui1.js','ui2.js','ui4.js','ui3.js'])
out=html+'<script>const APP='+app+';</script><script>'+js+'</script></body></html>'
Path(sys.argv[1]).write_text(out,encoding='utf-8');print(len(out)//1024,'KB')
