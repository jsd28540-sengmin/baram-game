#!/bin/bash
# 숲 게임 큰 파일의 내용 지문 → g3/hash.js (지문이 같으면 휴대폰이 다시 받지 않음) · .bin 은 압축본(.gz)도 만듦
set -e; cd "$(dirname "$0")/../forest"; for f in g3/*.bin; do gzip -9 -n -c "$f" > "$f.gz"; done
python3 - <<'P'
import hashlib,glob,json
L=sorted(glob.glob('g3/*.bin')+glob.glob('g3/*.gz')+glob.glob('g3/*.webp')+glob.glob('gfx/*.webp')+glob.glob('bgm/*.mp3')); open('g3/hash.js','w').write('window.FHASH='+json.dumps({f:hashlib.sha1(open(f,'rb').read()).hexdigest()[:10] for f in L},separators=(',',':'))+';\n'); print('지문',len(L))
P
