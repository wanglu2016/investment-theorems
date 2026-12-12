"""用 Python 3.9+ 标准库复算三例。仓库仅供读取，脚本不改写文件。
运行 python3 research/history.py /path/to/agu-jiangyu，传入解压后的数据仓库根目录。
核对版本 wanglu2016/agu-jiangyu @ 669aa39e3fb2939f4d1f6f22e5ecca5651754472
"""
from pathlib import Path
from statistics import mean, median
from math import comb, isclose
import sys, json, base64, zlib, struct
root = Path(sys.argv[1] if len(sys.argv)>1 else '.') / 'assets'
def get(path):
    s=(root/path).read_text(encoding='utf-8')
    return json.JSONDecoder().raw_decode(s[s.index('{'):])[0]
D,I,Q,G=map(get, ['data.js','ks/index.js','quality.js','extra.js'])
mon=D['months']
def month(m):
    s=(root/'ks'/'m'/(m+'.js')).read_text(encoding='utf-8')
    raw=zlib.decompress(base64.b64decode(s.split("'")[3]))
    k=len(I['pf'])
    width=4+k+len(I['ext']['pf'])+len(I['ext']['ipf'])
    n, rem=divmod(len(raw),width)
    assert rem==0
    rows={}
    for j in range(n):
        i=raw[j]+256*raw[n+j]
        if raw[2*n+j]:
            rows[I['co'][i][0]]=raw[4*n+j*k:4*n+(j+1)*k]
    assert len(rows)==I['ne'][I['months'].index(m)]
    return rows

# 1. 事后峰值与当时的新高，按行业、按事件两种权重。
after=[];events=[];sectors=[]
for meta,values in zip(D['sectors'],D['sec']):
    share=[100*x/y for x,y in zip(values,D['tot'])]
    pk=24; local=[]
    assert mon[pk]=='2002-01'
    for t in range(25,len(mon)):
        if share[t]<=share[pk]: continue
        pk=t
        if share[t]>=3 and t+24<len(mon):
            local.append(100*share[t+24]/share[t])
    if share[pk]>=3 and pk+24<len(mon):
        after.append(100*share[pk+24]/share[pk])
    if local:
        events.extend(local);sectors.append(mean(local))
        if meta[1]=='白酒': liquor=local
out=dict(peak=dict(n=len(after),mean=mean(after),sectorCount=len(sectors),eventCount=len(events),up=sum(x>100 for x in events),average=mean(events),median=median(events),equal=mean(sectors),liquor=liquor))
# 2. 仅对 2021 全年 GDP 作假设变动，复核 A1 规则输出。
m='2021-07'
g0,g1=G['gdp']['2020'],G['gdp']['2021']
def sea(f):
    return round(100*D['tot'][mon.index(m)]/(g0+(f*g1-g0)*7/12),1)
x,y=sea(1),sea(1.002)
assert x==I['sea'][I['months'].index(m)]
def action(s,w):
    if w<70: return '买' if s<=65 else '不动'
    if w<80: return '卖' if s>65 else ('买' if s<=45 else '不动')
    return '卖' if s>45 else '不动'
chg={}
for p in month(m).values():
    v=[p[I['pf'].index(k)] for k in ['turn','cap','vol','m3']]
    s=mean(50 if t==255 else t for t in v)
    key=(action(s,x),action(s,y))
    chg[key]=chg.get(key,0)+1
out["sea"]=dict(g0=g0,g1=g1,cap=D['tot'][mon.index(m)],before=x,after=y,n=sum(chg.values()),buy=chg['不动','买'],hold=chg['卖','不动'],sell=chg['卖','卖'])
# 3. 年末复权指数按库中编码解码，用树状数组精确计算严格反序的股票对数。
# 第一年的回报相等时按第二年升序，不产生虚假的逆序。第二年相同也不计胜。
def inversions(xy):
    ranks={x:j+1 for j,x in enumerate(sorted({b for a,b in xy}))}
    tree=[0]*(len(ranks)+1)
    count=0
    for n,(a,b) in enumerate(sorted(xy)):
        j=ranks[b];count+=n
        while j:
            count-=tree[j];j-=j&-j
        j=ranks[b]
        while j<len(tree):
            tree[j]+=1;j+=j&-j
    return count
T=list(struct.iter_unpack('<%dH'%Q['nt'],base64.b64decode(Q['tr'])))
assert len(T)==len(D['co'])
E={y:set(month(str(y)+'-12')) for y in range(2013,2025)}
out["windows"]=[]
for mode in ('双时点合格','仅起点合格','双时点合格且终点仍在图'):
    collection=[]
    out["windows"].append(collection)
    for y in range(2013,2024):
        rows=[]
        for meta,t in zip(D['co'],T):
            code,last=meta[0],meta[5]
            if code not in E[y]:continue
            if mode!='仅起点合格' and code not in E[y+1]:continue
            if mode.endswith('终点仍在图') and last<(y+2-2000)*12+11:continue
            u,v,w=(t[i] if last>=12*i+11 else t[-1] for i in range(y-2000,y-2000+3))
            if min(u,v,w)>0: rows.append((v-u,w-v))
        n=len(rows); h=comb(n,2); z=inversions(rows)
        r1=[10**(a/9000) for a,b in rows]; r2=[10**(b/9000) for a,b in rows]
        gap=100*(mean(r1)*mean(r2)-mean(a*b for a,b in zip(r1,r2)))
        delta2=gap*n/(2*(n-1)); delta5=gap*4*n/(5*(n-1))
        assert isclose(delta5,1.6*delta2,abs_tol=1e-12)
        collection.append(dict(year=y,n=n,pairs=h,win=z,d2=round(delta2,8),d5=round(delta5,8),all=round(gap,8)))
print(json.dumps(out,ensure_ascii=False,indent=1))
