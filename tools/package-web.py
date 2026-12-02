"""Package the built local browser game plus editable source; does not build/deploy."""
import hashlib,json,re,zipfile
from pathlib import Path
from urllib.parse import unquote

ROOT=Path(__file__).resolve().parents[1]
BASE=ROOT.parents[1]
OUT=BASE/'outputs/TheFifthSeason_Web.zip'
dist=ROOT/'dist'
assert (dist/'index.html').is_file(),'Build dist/index.html first'
assert (ROOT/'package.json').is_file() and (ROOT/'package-lock.json').is_file(),'Pinned build dependencies required'
html=(dist/'index.html').read_text(encoding='utf-8')
remote_tags=re.findall(r'<(?:script|link|img|source|video|audio)\b[^>]*(?:src|href)\s*=\s*["\'](?:https?:)?//[^"\']+',html,re.I)
assert not remote_tags,'External runtime HTML resource found'
assert not re.search(r'<script\b[^>]*type=["\']module',html,re.I),'Use file-compatible classic IIFE script'
refs=re.findall(r'(?:src|href|poster)\s*=\s*["\']([^"\']+)',html,re.I)
for ref in refs:
    if ref.startswith(('data:','#','mailto:')):continue
    assert not re.match(r'^(?:https?:)?//',ref),ref
    path=(dist/unquote(ref.split('?')[0].split('#')[0])).resolve()
    assert path.is_relative_to(dist.resolve()) and path.is_file(),f'Missing local runtime resource: {ref}'
runtime=[p for p in dist.rglob('*') if p.is_file()]
assert runtime,'No runtime files'
for p in runtime:
    if p.suffix.lower() not in {'.js','.html','.css'}:continue
    text=p.read_text(encoding='utf-8')
    assert not re.search(r'\b(?:fetch|importScripts)\s*\(\s*["\']https?://',text),f'External runtime fetch: {p.name}'
    assert not re.search(r'url\(\s*["\']?https?://',text),f'External CSS URL: {p.name}'
files=[]
for folder in ['dist','src','tools','tests','assets']:
    for p in (ROOT/folder).rglob('*'):
        if p.is_file() and not any(x in p.parts for x in ['__pycache__','source-cache']) and p.suffix not in {'.pyc','.log'}:files.append((p,p.relative_to(ROOT).as_posix()))
for name in ['package.json','package-lock.json','README_KO.md','CREDITS.md']:
    p=ROOT/name;assert p.is_file(),p;files.append((p,name))
licenses=[]
for package in ['three','esbuild','playwright-core']:
    directory=ROOT/'node_modules'/package
    candidates=[p for p in directory.glob('*') if p.is_file() and p.name.lower().startswith(('license','copying'))]
    assert candidates,f'Missing actual dependency license: {package}'
    licenses.extend((p,'THIRD_PARTY_LICENSES/'+package+'/'+p.name) for p in candidates)
files+=licenses
for p in ROOT.glob('*manifest*.json'):files.append((p,p.name))
for p in (BASE/'outputs').glob('Web*_Verification.json'):files.append((p,'Verification/'+p.name))
for p in (BASE/'outputs').glob('Web_*.png'):files.append((p,'Previews/'+p.name))
browser_report=json.loads((BASE/'outputs/Web_Browser_Verification.json').read_text(encoding='utf-8-sig'))
route_report=json.loads((BASE/'outputs/Web_Route_Verification.json').read_text(encoding='utf-8-sig'))
browser_pass=browser_report.get('all_passed') is True
route_pass=route_report.get('passed',route_report.get('all_passed')) is True
manifest={'verification_methods':{'browser':browser_report.get('method'),'route':route_report.get('method'),'manual_full_walk':False,'actual_ray_nodes':17 if route_report.get('all17_actual_ray') else 0},'format':'local browser game and editable source','runtime':'dist/index.html; local resources, no CDN','checks':{'html_local_references':True,'classic_script':True,'no_literal_external_runtime_fetch':True,'browser_gameplay_verified':browser_pass and route_pass,'browser_check_count':len(browser_report.get('checks',{})),'route_verified':route_pass},'files':[{'path':n,'bytes':p.stat().st_size,'sha256':hashlib.sha256(p.read_bytes()).hexdigest()} for p,n in files]}
with zipfile.ZipFile(OUT,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for p,n in files:z.write(p,'TheFifthSeason_Web/'+n)
    z.writestr('TheFifthSeason_Web/PACKAGE_MANIFEST.json',json.dumps(manifest,ensure_ascii=False,indent=2))
with zipfile.ZipFile(OUT) as z:assert z.testzip() is None
print(json.dumps({'archive':str(OUT),'bytes':OUT.stat().st_size,'files':len(files)+1,'crc':'PASS','sha256':hashlib.sha256(OUT.read_bytes()).hexdigest(),'network_check':'static local-reference checks only; actual network/browser verification separate'},ensure_ascii=False))

# Compact Library companion: omit movies and large preview captures, retain source.
core_out=BASE/'outputs/TheFifthSeason_Web_Core.zip'
with zipfile.ZipFile(core_out,'w',zipfile.ZIP_DEFLATED,compresslevel=6) as z:
    for p,n in files:
        if n.startswith('Previews/') or p.suffix.lower() in {'.mp4','.mov','.webm'}:continue
        if n.startswith('assets/') and p.suffix.lower() in {'.jpg','.jpeg','.png','.gltf','.glb','.bin'}:continue
        z.write(p,'TheFifthSeason_Web/'+n)
    z.writestr('TheFifthSeason_Web/CORE_README_KO.txt','이 ZIP은 영상과 원본 변환 중간 모델/이미지를 제외한 웹 게임과 편집 소스입니다. 내장 model-data.js/ground-data.js는 포함합니다.\n기존 최신60초 오프닝 MP4를 dist/assets/opening.mp4,48초 엔딩 MP4를 dist/assets/ending.mp4로 복사하세요.\n두 MP4는 같은 Library Page에서 별도로 내려받을 수 있습니다. 파일 이름과 상대 위치를 정확히 맞추세요.\n전체 TheFifthSeason_Web.zip에는 두 영상이 이미 포함됩니다.\n')
with zipfile.ZipFile(core_out) as z:assert z.testzip() is None
print(json.dumps({'core_archive':str(core_out),'bytes':core_out.stat().st_size,'crc':'PASS','library_under_10MiB':core_out.stat().st_size<=10*1024*1024,'sha256':hashlib.sha256(core_out.read_bytes()).hexdigest()}))
