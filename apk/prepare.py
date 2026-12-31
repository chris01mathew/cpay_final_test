import pathlib, shutil, urllib.request
www = pathlib.Path('www'); www.mkdir(exist_ok=True)
for f in ['icon-192.png', 'icon-512.png', 'manifest.webmanifest']:
    shutil.copy(f, www)
shutil.copy('apk/apps.js', www)
shutil.copy('apk/sync.js', www)
fa = pathlib.Path('node_modules/@fortawesome/fontawesome-free')
shutil.copytree(fa / 'css', www / 'fa/css', dirs_exist_ok=True)
shutil.copytree(fa / 'webfonts', www / 'fa/webfonts', dirs_exist_ok=True)
shutil.copy('node_modules/chart.js/dist/chart.umd.js', www / 'chart.js')
req = urllib.request.Request('https://cdn.tailwindcss.com/3.4.17', headers={'User-Agent': 'Mozilla/5.0'})
(www / 'tailwind.js').write_bytes(urllib.request.urlopen(req).read())
html = pathlib.Path('index.html').read_text()
for old, new in [
    ('https://cdn.tailwindcss.com', 'tailwind.js'),
    ('https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css', 'fa/css/all.min.css'),
    ('https://cdn.jsdelivr.net/npm/chart.js', 'chart.js'),
    ('</body>', '<script src="apps.js"></script><script src="sync.js"></script>\n</body>')]:
    assert old in html, old
    html = html.replace(old, new)
(www / 'index.html').write_text(html)
