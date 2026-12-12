"""复核已导出的证明脚本与每一组实例。用小规模穷举检查机器代数所依赖的计数步骤。"""
from collections import Counter
from fractions import Fraction as F
from itertools import combinations, combinations_with_replacement, permutations
from pathlib import Path
import sys,json,re
from verify import Solver, prelude, ROOT
sys.path.insert(0,str(ROOT))
from research.oracle import bounds

def parse(s):
    tokens=iter(re.findall(r'\(|\)|[^() ]+',s))
    def read(x):
        if x!='(': return x
        lst=[]
        for t in tokens:
            if t==')': return lst
            lst.append(read(t))
        raise ValueError(s)
    return read(next(tokens))

def expr(x):
    return x if isinstance(x,str) else '('+' '.join(map(expr,x))+')'

def validate_models():
    book=json.loads((ROOT/'data/book.json').read_text(encoding='utf8'))
    ids={t['id'] for t in book}
    z=Solver()
    total=0
    for t in book:
        assert set(t['links'])<=ids
        assert t['smt']==(ROOT/'proof/smt'/(t['id']+'.smt2')).read_text(encoding='utf8')
        assert z.query(t['smt']).splitlines()==['sat' if m else 'unsat' for m in t['cases'][-1]['models']]
        for i,c in enumerate(t['cases']):
            for j,s in enumerate(c['models']):
                if not s:continue
                values=parse(s)
                assert set(k for k,_ in values)==set(t['vars'].split())
                constraints=''.join('(assert (= '+key+' '+expr(value)+'))\n' for key,value in values)
                goal=t['goal'] if not j else '(not '+t['goal']+')'
                assert z.query(prelude(t,i)+constraints+'(assert '+goal+')\n(check-sat)')=='sat'
                total+=1
    print('命题状态',dict(Counter(t['expected'] for t in book)),'正反实例',total)

def gap(xy):
    n=len(xy)
    a,b=zip(*xy)
    return F(sum(a)*sum(b),n*n)-F(sum(x*y for x,y in xy),n)

def rebalance():
    cases=0
    for n in range(2,8):
        for xy in combinations_with_replacement([(1,0),(1,1),(2,1),(2,0),(3,4)],n):
            d2=sum(gap(p) for p in combinations(xy,2))/F(n*(n-1),2)
            for k in range(2,n+1):
                ds=[gap(subset) for subset in combinations(xy,k)]
                assert sum(ds)/len(ds)==F(2*(k-1),k)*d2
                cases+=1
    print('R07 比例公式',cases)

def ranks():
    cases=0
    for n in range(2,9):
        best={}
        for order in permutations(range(n)):
            err=sum(x>y for x,y in combinations(order,2))
            for k in range(1,n):
                m=sum(x>=k for x in order[:k])
                assert m*m<=err
                best[(m,k)]=min(best.get((m,k),n*n),err)
                cases+=1
        assert all(m*m==e for (m,k),e in best.items())
    print('C02 排序下界与可达性',cases)

def check_bounds():
    n=0
    for count in range(9):
        for u in combinations_with_replacement([-1,0,1,2,4],count):
            a=[1,1,0]
            x=[(sum(a)+sum(vals))/(len(a)+len(vals)) for k in range(count+1) for vals in combinations(u,k)]
            assert (min(x),max(x))==bounds(a,u)
            n+=1
    print('I06 缺失标签上下界',n)

if __name__=='__main__':
    if not __debug__:sys.exit('请勿使用 -O 关闭断言')
    validate_models()
    rebalance()
    ranks()
    check_bounds()
