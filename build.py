"""src/ 모듈을 합쳐 하나의 HTML로 빌드.
  python3 build.py            → dist/game.js, dist/htmlsurviv.html (테스트용)
  python3 build.py --release  → 위 + releases/htmlsurviv-v<VERSION>.html
  python3 build.py --raw      → 주석·공백 줄이기를 건너뜀 (디버깅용)
주석·들여쓰기·필요 없는 공백은 tools/strip.js(espree 토큰 기준, 결과 토큰열 검증)로 없앤다 (v7.0).
node나 espree가 없으면 원본 그대로 쓴다.
"""
import glob, os, re, subprocess, sys
os.chdir(os.path.dirname(os.path.abspath(__file__)))
src = sorted(glob.glob('src/[0-9]*.js'))
js = '\n'.join(open(f, encoding='utf-8').read() for f in src)
shell = open('src/shell.html', encoding='utf-8').read()
assert '/*__JS__*/' in shell
version = re.search(r"const VERSION = '([0-9.]+)'", js).group(1)
def strip(code):
    if '--raw' in sys.argv: return code
    try:
        r = subprocess.run(['node', 'tools/strip.js'], input=code.encode('utf-8'), capture_output=True, timeout=180)
        if r.stderr: print(r.stderr.decode('utf-8', 'replace').strip())
        if r.returncode == 0 and r.stdout: return r.stdout.decode('utf-8')
    except Exception as e:
        print('strip 건너뜀:', e)
    return code
raw_len = len(js.encode('utf-8'))
js = strip(js)
shell = re.sub(r'(<span class="ver" id="verTag">)v[0-9.]+(</span>)', r'\g<1>v' + version + r'\2', shell)
out = shell.replace('/*__JS__*/', js)
os.makedirs('dist', exist_ok=True)
open('dist/game.js', 'w', encoding='utf-8').write(js)
open('dist/htmlsurviv.html', 'w', encoding='utf-8').write(out)
print(f'built v{version}: {len(out.encode("utf-8"))} bytes (JS {raw_len} → {len(js.encode("utf-8"))}), {out.count(chr(10))} lines')
if '--release' in sys.argv:
    os.makedirs('releases', exist_ok=True)
    name = f'releases/htmlsurviv-v{version}.html'
    open(name, 'w', encoding='utf-8').write(out)
    print('release →', name)
