# 예정의 숲: 옷·모자·가방·무기·삽·낚싯대의 아이템 그림을 실제 3D 모양으로 찍어 g3/ico.webp 에 저장. 먼저 저장소 맨 위에서 python3 -m http.server 8123. 실행: python3 icons.py
import base64, io, os, time
from PIL import Image, ImageEnhance, ImageFilter
from playwright.sync_api import sync_playwright
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../forest/g3/ico.webp')
with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox']); g = b.new_page(viewport={'width': 500, 'height': 260}); g.add_init_script('window.__hold=1'); g.goto('http://localhost:8123/forest/index.html'); g.wait_for_function('window.FR&&FR.ready&&!document.getElementById("ldg")', timeout=90000)
    L = g.evaluate('FICO.L'); S = Image.new('RGBA', (1024, 128 * ((len(L) + 7) // 8)))
    for i, k in enumerate(L):
        slot = {'t': 'top', 'p': 'pants', 'h': 'hat', 'b': 'bag'}.get(k[0]) if k[1] == '_' else None; nm = g.evaluate('k=>FICO.M[k]||null', k) or (k if slot else (k[:-1] + ':' + k[-1] if k[:-1] in ('shovel', 'rod') else k))
        for _ in range(60):
            u = g.evaluate("([k,s])=>{const c=document.createElement('canvas');c.width=c.height=384;return FR.itemPic(c,k,s)?c.toDataURL():null}", [nm, slot])
            if u: break
            time.sleep(.2)
        im = Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))).convert('RGBA').resize((124, 124), Image.LANCZOS); 
        a = im.getchannel('A'); rgb = ImageEnhance.Contrast(ImageEnhance.Brightness(im.convert('RGB').point(lambda v: int(255 * (v / 255) ** .74))).enhance(1.12)).enhance(1.06); im = rgb.convert('RGBA'); im.putalpha(a)  # 어두운 단추 위에서도 보이게 밝게 + 옅은 테두리
        ol = Image.new('RGBA', im.size, (236, 226, 196, 0)); ol.putalpha(a.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(.8)).point(lambda v: int(v * .55))); ol.alpha_composite(im); im = ol; S.paste(im, (i % 8 * 128 + 2, i // 8 * 128 + 2))
    S.save(OUT, quality=88, method=6); S.save('/tmp/ico.png'); bg = Image.new('RGBA', S.size, (40, 46, 36, 255)); bg.alpha_composite(S); bg.convert('RGB').save('/tmp/ico.jpg'); b.close()
