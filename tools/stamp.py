"""Gives every script and style sheet an address that changes with its content (site.js?v=1a2b3c4d), so that no browser can run an old script inside a new page.
Run it after changing anything in js/ or css/:  python tools/stamp.py
It writes the addresses into the four pages (the import map carries them to the scripts that are fetched by other scripts) and renews the fingerprint of the import map in vercel.json and .htaccess."""
import base64, hashlib, json, pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
HIDDEN = {'camel.js', 'ride.js', 'ground.js', 'globe-planet.js'}       # paused, not served
def read(p): return (root / p).read_bytes().decode('utf8').replace('\r\n', '\n')
def write(p, s): (root / p).write_bytes(s.encode('utf8'))
mark = lambda p: hashlib.sha256(read(p).encode()).hexdigest()[:8]
sha = lambda s: 'sha256-' + base64.b64encode(hashlib.sha256(s.encode()).digest()).decode()
files = {f'{d}/{f.name}': mark(f'{d}/{f.name}') for d in ('js', 'css') for f in sorted((root / d).glob('*.' + d)) if f.name not in HIDDEN}
page = read('index.html'); old = re.search(r'<script type="importmap">(.*?)</script>', page, re.S)[1]
new = ' ' .join(['{ "imports":', json.dumps({'three': './vendor/three/build/three.module.min.js', **{f'./{f}': f'./{f}?v={v}' for f, v in files.items() if f.startswith('js/')}}), '}'])
for p in ('index.html', 'privacy.html', 'terms.html', '404.html'):
    s = read(p).replace(old, new) if p == 'index.html' else read(p)
    s = re.sub(r'((?:href|src)=")(\.?/)((?:js|css)/[\w-]+\.(?:js|css))(?:\?v=\w+)?"', lambda m: f'{m[1]}{m[2]}{m[3]}?v={files[m[3]]}"', s); write(p, s)
for p in ('vercel.json', '.htaccess'):
    s = read(p); assert sha(old) in s, f'{p}: the fingerprint of the import map is not in there'; write(p, s.replace(sha(old), sha(new)))
print(len(files), 'files stamped,', sha(new))
