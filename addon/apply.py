#!/usr/bin/env python3
"""Puts home-server.js, look.js and look.css into both app files. Run it after changing one of them: python3 addon/apply.py"""
import os, re
here = os.path.dirname(os.path.abspath(__file__)); root = os.path.dirname(here); rd = lambda n: open(os.path.join(here, n), encoding="utf-8").read()
js, css = rd("home-server.js").rstrip() + "\n\n" + rd("look.js"), rd("look.css")
assert "</script" not in js and "</style" not in css
block = f'<style id="look">\n{css}</style><script id="home-server">\n{js}</script>'
for name, copy in (("desktop/app/index.html", "docs/app/index.html"), ("mobile/www/index.html", "docs/app/mobile.html")):
    s = open(os.path.join(root, name), encoding="utf-8").read()
    s = re.sub(r'<style id="look">.*?</style>(?=<script id="home-server">)', "", s, flags=re.S); s = re.sub(r'<script id="home-server">.*?</script>', "", s, flags=re.S)
    i = s.rindex("</body>"); s = s[:i] + block + s[i:]
    for n in (name, copy):
        open(os.path.join(root, n), "w", encoding="utf-8").write(s)
print("Both apps and the web copies are updated.")
