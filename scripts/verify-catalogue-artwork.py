#!/usr/bin/env python3
"""Validate local staged ZIP and all deployed immutable bytes before enabling.
No upload, account changes, paid service, or Git binaries. Run after an approved
free static host is verified. With --local-fixture, only loopback is permitted;
the generated file is strictly for a disposable test build, never publication."""
import argparse, hashlib, json, pathlib, re, urllib.error, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor

p=argparse.ArgumentParser(description=__doc__)
p.add_argument('--zip',required=True,type=pathlib.Path)
p.add_argument('--origin',required=True)
p.add_argument('--output',required=True,type=pathlib.Path)
p.add_argument('--local-fixture',action='store_true')
p.add_argument('--recipe-manifest',type=pathlib.Path,help='Locally reviewed recipe artwork manifest')
p.add_argument('--recipe-dir',type=pathlib.Path,help='Directory containing content-addressed recipes/... files')
a=p.parse_args()
origin=a.origin
production=re.fullmatch(r'https://(?:[a-z0-9-]+\.web\.app|[a-z0-9-]+\.pages\.dev|[a-z0-9-]+\.[a-z0-9-]+\.workers\.dev)',origin)
local=re.fullmatch(r'http://127\.0\.0\.1:[0-9]+',origin)
if not (local if a.local_fixture else production): raise SystemExit('Require one verified HTTPS static hosting origin (no path, query, credentials or redirect).')
catalogue=json.loads((pathlib.Path(__file__).resolve().parent.parent/'docs/au-catalogue-artwork.json').read_text())
expected={x['objectKeyPrefix'].split('/')[1]:x['name'] for x in catalogue['entries'] if x['status']=='pending-generation-and-hosting'}
assert len(expected)+sum(x['status']=='existing-reviewed' for x in catalogue['entries'])==catalogue['total']
with zipfile.ZipFile(a.zip) as z:
    assert z.testzip() is None
    entries=json.loads(z.read('manifest.json'))['assets']
    assert set(entries)==set(expected)
    assert set(z.namelist())=={x['path'] for x in entries.values()}|{'manifest.json','_headers','index.html','404.html'}
    for key,row in entries.items():
        assert row['name']==expected[key]
        sha=row['sha256']; path=row['path']; size=row['bytes']
        assert re.fullmatch('[a-f0-9]{64}',sha) and path==f'au/{key}/{sha[:16]}.webp' and 12<=size<=1_000_000
        raw=z.read(path); assert len(raw)==size and hashlib.sha256(raw).hexdigest()==sha
        assert raw[:4]==b'RIFF' and raw[8:12]==b'WEBP'
    assert len({r['sha256'] for r in entries.values()})==len(expected)
recipe_entries={}
if bool(a.recipe_manifest)!=bool(a.recipe_dir): raise SystemExit('Provide both --recipe-manifest and --recipe-dir, or neither.')
if a.recipe_manifest:
    reviewed=json.loads(a.recipe_manifest.read_text())
    known=json.loads((pathlib.Path(__file__).resolve().parent.parent/'docs/recipe-artwork-status.json').read_text())
    by_id={r['id']:r for r in known['rows']}
    for rid,row in reviewed['approved'].items():
        assert rid==row['recipeId'] and rid in by_id and by_id[rid]['baseStatus']=='pending'
        assert row['name']==by_id[rid]['name'] and row['recipeDigest']==by_id[rid]['recipeDigest']
        assert row['reviewed'] and row['source']=='original-illustration' and row['style']=='semi-realistic-food'
        assert row['status']=='locally-reviewed-upload-pending' and row['available'] is False
        sha=row['sha256']; path=row['key']; size=row['bytes']
        assert re.fullmatch(r'[a-z0-9-]+',rid) and re.fullmatch('[a-f0-9]{64}',sha) and path==f'recipes/{rid}/{sha[:16]}.webp' and 12<=size<=1_000_000
        raw=(a.recipe_dir/path).read_bytes()
        assert len(raw)==size and hashlib.sha256(raw).hexdigest()==sha and raw[:4]==b'RIFF' and raw[8:12]==b'WEBP'
        signature=json.dumps([rid,row['name'],[[n['name'],n['qty'],n['unit']] for n in row['ingredients']],row['steps']],ensure_ascii=False,separators=(',',':'))
        recipe_entries[rid]={'path':path,'name':row['name'],'sha256':sha,'bytes':size,'signature':signature}
    assert len({r['sha256'] for r in recipe_entries.values()})==len(recipe_entries)
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs): return None
opener=urllib.request.build_opener(NoRedirect)
def req(path,method='GET'):
    # Public anonymous images. No auth headers, cookies or referrer. No retries.
    return opener.open(urllib.request.Request(origin+'/'+path,method=method,headers={'Origin':'https://tracy-maker.github.io','Accept':'image/webp'}),timeout=20)
def validate(row):
    with req(row['path']) as r:
        assert r.status==200 and r.headers.get_content_type()=='image/webp',row['path']
        assert r.headers.get('Access-Control-Allow-Origin')=='*',row['path']
        assert r.headers.get('Access-Control-Allow-Credentials','').lower()!='true',row['path']
        assert r.headers.get('X-Content-Type-Options','').lower()=='nosniff',row['path']
        cache=r.headers.get('Cache-Control','').lower()
        assert 'public' in cache and 'max-age=31536000' in cache and 'immutable' in cache,row['path']
        body=r.read(row['bytes']+1)
        assert len(body)==row['bytes'] and hashlib.sha256(body).hexdigest()==row['sha256'],row['path']
# First perform only one probe to fail quickly on access, MIME or header errors.
ordered=sorted(entries.items()); validate(ordered[0][1])
with req(ordered[0][1]['path'],'HEAD') as r:
    assert r.status==200 and r.headers.get_content_type()=='image/webp' and r.read()==b''
try:
    req('au/nonexistent/0000000000000000.webp')
except urllib.error.HTTPError as e:
    assert e.code==404,e.code
else: raise AssertionError('Missing image must return 404, not app HTML/200')
# Small concurrency, finite requests; no provider keys or fees.
with ThreadPoolExecutor(max_workers=4) as pool: list(pool.map(lambda item:validate(item[1]),ordered[1:]))
if recipe_entries:
    with ThreadPoolExecutor(max_workers=4) as pool: list(pool.map(validate,recipe_entries.values()))
data={'origin':origin,'assets':{row['name']:{'key':row['path'],'alt':row['name'],'sha256':row['sha256'],'bytes':row['bytes']} for key,row in ordered},'recipes':{rid:{'key':row['path'],'alt':row['name'],'sha256':row['sha256'],'bytes':row['bytes'],'signature':row['signature']} for rid,row in recipe_entries.items()}}
tmp=a.output.with_suffix('.tmp'); tmp.write_text(json.dumps(data,indent=2,ensure_ascii=False)+'\n');tmp.replace(a.output)
print(f'{"LOCAL FIXTURE ONLY" if a.local_fixture else "Verified hosted bytes"}: {len(entries)} ingredient and {len(recipe_entries)} recipe immutable WebP images; HEAD, anonymous CORS, cache headers, no redirects and 404 passed. Wrote {a.output}.')
