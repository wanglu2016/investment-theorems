"""Check both sides of every conditional claim with Z3 over the reals."""
from pathlib import Path
import ctypes as ct, ctypes.util, json, shutil, subprocess, sys
from catalog import book
ROOT=Path(__file__).resolve().parents[1]

class Solver:
    def __init__(self):
        self.lib=None
        if shutil.which('z3'):return
        name=ctypes.util.find_library('z3')
        if not name:sys.exit('请安装 z3 命令行或 libz3')
        self.lib=ct.CDLL(name)
        def bind(key,ret,*args):
            f=getattr(self.lib,'Z3_'+key)
            f.restype=ret;f.argtypes=args
            return f
        P,S=ct.c_void_p,ct.c_char_p
        self.cfg=bind('mk_config',P)()
        self.mk=bind('mk_context',P,P)
        self.eval=bind('eval_smtlib2_string',S,P,S)
        self.dl=bind('del_context',None,P)
    def query(self,s):
        if self.lib:
            ctx=self.mk(self.cfg)
            try:out=self.eval(ctx,s.encode()).decode()
            finally:self.dl(ctx)
        else:
            p=subprocess.run(['z3','-in','-smt2'],input=s,text=True,capture_output=True,timeout=25)
            if p.returncode:raise RuntimeError(p.stdout+p.stderr)
            out=p.stdout
        if 'unknown' in out or '(error' in out: raise ValueError(out)
        return out.strip()

def prelude(t,mask):
    xs=['(set-logic QF_NRA)','(set-option :timeout 10000)']
    xs+=['(declare-const '+v+' Real)' for v in t['vars'].split()]
    xs+=[f'(define-fun {v} () Real {exp})' for v,exp in t['defs'].items()]
    xs+=['(assert '+t['base']+')']
    xs+=['(assert '+a[1]+')' for i,a in enumerate(t['hyp']) if mask>>i&1]
    return '\n'.join(xs)+'\n'

def example_constraint(code,mask,negative):
    """Use realizable count examples after the unrestricted entailment check.
    k=5 judgments use n=5000 only for C01. Cases involving permutations
    use identity or a two-block transposition, not fractional stock counts.
    """
    if code=='R07':
        return '(assert (and (= n 6) (= k %s) (= s 1)))' % (2 if negative else 5)
    if code=='I06':return '(assert (= m 1))'
    if code=='C01':
        if mask&2:n,k,m=(10,5,5) if negative else (5000,5,5)
        else:n,k,m=(5000,5,5) if not negative else (5000,5,0)
        e=0 if not m else k*(n-k)
        # In n=5000, moving k=5 bottom names IS above the 99.8% threshold.
        # Reverse the entire order for the opposite example.
        if negative and not mask&2:m,e=5,5000*4999//2
    elif code=='C02':
        n,k,m=(10,5,5) if not negative else ((10,5,0) if mask&1 else (10,2,2))
        e=m*m
    elif code=='C03':
        n,k,m=(10,5,0) if not negative else ((10,5,4) if mask&1 else (10,2,0))
        e=m*m
    else:return ''
    return f'(assert (and (= n {n}) (= k {k}) (= m {m}) (= e {e})))'

def check(t,mask,solver):
    top=prelude(t,mask)
    goal=t['goal']
    qs=[goal,'(not '+goal+')']
    blocks=['(push)\n(assert '+g+')\n(check-sat)\n(pop)' for g in qs]
    out=solver.query(top+'\n'.join(blocks)).splitlines()
    typ={('sat','unsat'):'yes',('unsat','sat'):'no',('sat','sat'):'open',('unsat','unsat'):'conflict'}[tuple(out)]
    witnesses=[]
    for g,ans in zip(qs,out):
        if ans=='unsat':witnesses.append(None)
        else:
            inp=top+example_constraint(t['id'],mask,len(witnesses))+'(assert '+g+')\n(check-sat)\n(get-value ('+t['vars']+'))'
            wr=solver.query(inp)
            if not wr.startswith('sat'):raise RuntimeError(wr)
            witnesses.append(' '.join(wr[3:].split()))
    return dict(state=typ,models=witnesses)
def build():
    z=Solver()
    directory=ROOT/'proof'/'smt'
    directory.mkdir(exist_ok=True)
    if len({t['id'] for t in book})!=len(book):raise ValueError('编号重复')
    cases=0
    for t in book:
        n=len(t['hyp']); full=(1<<n)-1
        states=[check(t,m,z) for m in range(full+1)]
        typ=states[-1]['state']
        if typ!=t['expected']:raise ValueError((t['id'],states))
        cases+=len(states)
        for m,res in enumerate(states):
            fits=[j for j in range(m+1) if (m&j)==j and states[j]['state']==res['state']]
            res['minimal']=[j for j in fits if not any((j&k)==k and j!=k for k in fits)] if res['state']!='open' else []
        t['cases']=states
        smt=prelude(t,full)+'; Can the claim hold?\n(push)\n(assert '+t['goal']+')\n(check-sat)\n(pop)\n; Can its negation hold?\n(assert (not '+t['goal']+'))\n(check-sat)\n'
        (directory/(t['id']+'.smt2')).write_text(smt,encoding='utf8')
        t['smt']=smt
        print(t['id'],typ,len(states))
    (ROOT/'data'/'book.json').write_text(json.dumps(book,ensure_ascii=False,indent=1)+'\n',encoding='utf8')
    print(len(book),'claims;',cases,'assumption sets;',cases*2,'decision queries, plus witnesses')
if __name__=='__main__':build()
