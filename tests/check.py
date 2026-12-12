"""Recheck published data, links, minimal assumptions and constructive examples."""
import json,sys,subprocess
from collections import Counter
from pathlib import Path
from statistics import mean
from math import comb, isclose
ROOT=Path(__file__).resolve().parents[1]
def load(n):
    return json.loads((ROOT/'data'/(n+'.json')).read_text(encoding='utf8'))

if not __debug__:sys.exit('请勿使用 -O 关闭断言')
book=load('book')
ids={t['id'] for t in book}
assert len(ids)==len(book)
assert {'yes':19,'no':2,'open':6}==Counter(t['expected'] for t in book)
assert sum(len(t['cases']) for t in book)==114
for t in book:
    cases=t['cases']
    assert len(cases)==1<<len(t['hyp'])
    assert t['expected']==cases[-1]['state']
    assert set(t['links'])<=ids
    for mask,c in enumerate(cases):
        assert list(map(bool,c['models']))=={'yes':[1,0],'no':[0,1],'open':[1,1],'conflict':[0,0]}[c['state']]
        valid={u for u,x in enumerate(cases) if u&mask==u and x['state']==c['state']}
        minimal=[u for u in valid if all((u&v)!=v or v==u for v in valid)]
        assert set(c['minimal'])==(set(minimal) if c['state']!='open' else set())
h=load('history')
for series in h['windows']:
    assert [r['year'] for r in series]==list(range(2013,2024))
    for r in series:
        assert 0<=r['win']<=r['pairs']==comb(r['n'],2)
        assert isclose(1.6*r['d2'],r['d5'],abs_tol=2e-8)
p=h['peak']
assert (p['eventCount'],p['up'],p['sectorCount'],p['n'],len(p['liquor']))==(203,99,23,19,14)
s=h['sea']
assert s['buy']+s['hold']==2875 and s['buy']+s['hold']+s['sell']==s['n']
for z,k in [(1,'before'),(1.002,'after')]:
    assert round(s['cap']*1200/(5*s['g0']+7*s['g1']*z),1)==s[k]
rows=load('oracle')['rows']
assert [r['year'] for r in rows]==list(range(2013,2025))
assert sum(r['oracle']<0 for r in rows)==4
assert sum(r['missing'] for r in rows)==1891
assert sum(r['n'] for r in rows)==39685
for r in rows:
    assert 0<r['up']<=r['n'] and r['eligible']==r['n']+r['missing']+r['noPrice']
    assert abs(r['oracle']-r['base']-r['diff'])<2e-8 and r['diff']>0
    assert 0<r['low']<=r['oracle']-r['full']+2e-8<=r['high']+4e-8
assert [round(mean(r[k] for r in rows),2) for k in ('diff','low','high')]==[7.48,5.44,9.08]
subprocess.run([sys.executable,str(ROOT/'proof/check_examples.py')],check=True)
if len(sys.argv)>1:
    for name in ('history','oracle'):
        obj=json.loads(subprocess.check_output([sys.executable,str(ROOT/'research'/(name+'.py')),sys.argv[1]]))
        assert obj==load(name),name
        print(name,'数据仓库复算通过')
print('命题快照、极小前提、历史表校验通过')
