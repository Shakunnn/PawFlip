from pathlib import Path
import base64
p=Path('dist')
def file(n): return (p/n).read_text()
def data(n,t):
 return "data:"+t+";base64,"+base64.b64encode((p/n).read_bytes()).decode()
h=file('index.html')
for f in ['sprites','engine','game']:
 h=h.replace('<script src="'+f+'.js"></script>', '<script>\n'+file(f+'.js')+'\n</script>')
css=file('style.css').replace('dusk.png',data('dusk.png','image/png')).replace('paw.woff',data('paw.woff','font/woff'))
h=h.replace('<link rel="stylesheet" href="style.css">','<style>'+css+'</style>').replace('favicon.svg',data('favicon.svg','image/svg+xml'))
Path('PawFlip.html').write_text(h)
