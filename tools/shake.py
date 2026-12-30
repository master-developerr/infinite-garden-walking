"""Keeps only what js/after.js needs of the pmndrs library "postprocessing" (6.37.8, Zlib licence) and writes it to vendor/post.
python tools/shake.py <index.js of the package>: every statement at the left margin is a node; what the wanted names reach stays."""
import re, sys, hashlib, glob, os
WANT = ['EffectComposer', 'RenderPass', 'EffectPass', 'Effect', 'EffectAttribute', 'BlendFunction', 'Pass']
src = open(sys.argv[1], encoding='utf8').read(); src = src[:src.rindex('export {')]; lines = src.split('\n'); nodes = []; cur = []
for l in lines:
    if l and not l[0].isspace() and l[0] not in ')}]`':
        joined = '\n'.join(cur)
        if joined.count('`') % 2 == 0: nodes.append(joined); cur = []
    cur.append(l)
nodes.append('\n'.join(cur)); names = {}; imports = {}
for i, n in enumerate(nodes):
    b = re.sub(r'^(\s*//[^\n]*\n)+', '', n); m = re.match(r'(?:var|let|const|function|class)\s+([\w$]+)', b)
    if b.startswith('import'):
        for a in re.search(r'\{(.*?)\}', b, re.S)[1].split(','):
            p = a.split(' as '); p[0].strip() and imports.__setitem__(p[-1].strip(), p[0].strip())
    elif m: names[m[1]] = i
    elif b.strip() and not b.strip().startswith(('/*', '//')): print('loose:', b[:90].replace('\n', ' '))
word = re.compile(r'[\w$]+'); keep = set(); todo = [w for w in WANT]; used = set()
while todo:
    w = todo.pop()
    if w in imports: used.add(w); continue
    i = names.get(w)
    if i is None or i in keep: continue
    keep.add(i); todo += set(word.findall(re.sub(r'/\*.*?\*/|//[^\n]*', '', nodes[i], flags=re.S)))
body = '\n'.join(re.sub(r'\n\s*//[^\n]*', '', re.sub(r'/\*(?!!).*?\*/', '', nodes[i], flags=re.S)) for i in sorted(keep)); body = re.sub(r'\n\s*\n+', '\n', re.sub(r'\n[ \t]+', '\n', body))
out = '/* postprocessing 6.37.8 (c) Raoul van Rueschen, Zlib licence, see LICENSE.md. ALTERED: only the parts this page uses, by tools/shake.py */\nimport { ' + ', '.join(f'{imports[w]} as {w}' if imports[w] != w else w for w in sorted(used)) + ' } from "three";\n' + body + '\nexport { ' + ', '.join(WANT) + ' };\n'
os.makedirs('vendor/post', exist_ok=True); [os.remove(f) for f in glob.glob('vendor/post/post-*.js')]; f = f'vendor/post/post-{hashlib.sha1(out.encode()).hexdigest()[:8]}.js'; open(f, 'w', encoding='utf8', newline='\n').write(out); print(f, len(out), 'of', len(src))
