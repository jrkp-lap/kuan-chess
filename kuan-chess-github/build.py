# สร้างไฟล์ดาวน์โหลดใน dist/ : python3 build.py
import pathlib, zipfile
root=pathlib.Path(__file__).parent; dist=root/'dist'; dist.mkdir(exist_ok=True)
read=lambda n:(root/n).read_text(encoding='utf-8')
html=read('index.html').replace('<link rel="stylesheet" href="style.css">','<style>'+read('style.css')+'</style>')
for js in ('engine.js','app.js'):
    html=html.replace(f'<script src="{js}"></script>','<script>'+read(js)+'</script>')
html=html.replace('<nav><a href="download.html">⬇ ดาวน์โหลด (ถ้ากล้า)</a></nav>','')
(dist/'kuan-chess-offline.html').write_text(html,encoding='utf-8')
with zipfile.ZipFile(dist/'kuan-chess.zip','w',zipfile.ZIP_DEFLATED) as z:
    for n in ['index.html','download.html','style.css','engine.js','app.js','README.md']:
        z.write(root/n,'kuan-chess/'+n)
    z.write(dist/'kuan-chess-offline.html','kuan-chess/dist/kuan-chess-offline.html')
