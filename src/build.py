#!/usr/bin/env python3
"""Skleja src/ w jeden plik index.html (działa po dwukliku, bez serwera)."""
import base64, json, os
D = os.path.dirname(os.path.abspath(__file__))
R = lambda p, m='r': open(os.path.join(D, p), m, **({} if 'b' in m else {'encoding': 'utf-8'})).read()
b64 = lambda b: base64.b64encode(b).decode()
pieces = {n[:-4]: 'data:image/svg+xml;base64,' + b64(R('pieces/' + n, 'rb')) for n in sorted(os.listdir(os.path.join(D, 'pieces')))}
data = ('window.SF_JS_B64="%s";\nwindow.SF_WASM_B64="%s";\nwindow.PIECES=%s;\nwindow.OPENINGS=%s;' % (
    b64(R('vendor/stockfish-19-lite-single.js', 'rb')), b64(R('vendor/stockfish-19-lite-single.wasm', 'rb')),
    json.dumps(pieces), R('openings.json'))).replace('</', '<\\/')
chessjs = R('vendor/chess.js')
chessjs = chessjs[:chessjs.rindex('export {')]
html = R('index.html')
for k, v in [('/*CSS*/', R('style.css')), ('/*DATA*/', data), ('/*CHESSJS*/', chessjs), ('/*APP*/', R('app.js'))]:
    html = html.replace(k, v, 1)
out = os.path.join(D, '..', 'index.html')
open(out, 'w', encoding='utf-8', newline='\n').write(html)
print('OK', out, round(len(html) / 1e6, 2), 'MB')
