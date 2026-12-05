"""Independent checks for 12 signed-off wording patterns. Does not execute provider content."""
from argparse import ArgumentParser
from fractions import Fraction as Q
from hashlib import sha256
from math import isqrt, lcm
from pathlib import Path
import json
import re

HERE=Path(__file__).resolve().parent
# Full human-reviewed sentence skeletons. Stop on changes of sign, quantifier,
# domain or wording; never silently validate a new question using an old formula.
PATTERNS={
'param-linear':'Найдите все значения a, при которых уравнение (a − _)x = a² − _ имеет ровно одно положительное решение. В полном обосновании запишите множество a. Для проверки введите нижнюю границу этого множества и исключённую внутреннюю точку.',
'param-positive-roots':'При каких a уравнение x² − _ax + a + _ = _ имеет два различных положительных корня? Запишите все ограничения и их пересечение.',
'param-modules':'Найдите все a, при которых |x − _| + |x + _| = a имеет ровно два действительных решения. Отдельно укажите число решений при граничном значении параметра.',
'param-hole':'Найдите все значения a, при которых уравнение (x² − _)/(x − _) = a имеет ровно одно положительное решение. Запишите множество параметров в обосновании. Для проверки укажите нижнюю границу и исключённое значение a.',
'param-tangent':'При каких значениях a система x² + y² = _, x + y = a имеет ровно одно решение (x; y)? Укажите оба значения параметра и обоснуйте единственность.',
'param-system':'Найдите все a, при которых система x² + y² = _, y = |x| + a имеет ровно три различных решения (x; y). Каково наибольшее возможное число её решений при любом a?',
'numbers-remainders':'Натуральное число n при делении на _ даёт остаток _, а при делении на _ — остаток _. Найдите наименьшее такое число и количество таких чисел, не превосходящих _. Опишите все решения.',
'numbers-digits':'У двузначного числа N сумма цифр равна _. Если поменять цифры местами, исходное число уменьшится на _. Найдите N. Сколько всего двузначных чисел имеют сумму цифр _ (без условия про перестановку)?',
'numbers-extremum':'Два положительных целых числа x ≤ y имеют сумму _. Найдите наибольшее возможное произведение xy и пару, на которой оно достигается. Докажите, что большего произведения быть не может.',
'numbers-counterexample':'Ученик предположил, что n² + n + _ — простое число при каждом натуральном n. Число _ простое. Найдите наименьшее натуральное n, при котором выражение делится на _, и используйте его как контрпример. Минимальность требуется именно для делимости на _, а не для составности вообще.',
'numbers-invariant':'На доске записаны числа _, _, …, _. За один ход любые два числа a и b стирают и вместо них записывают a + b − _. Так продолжают, пока не останется одно число. Какие значения может принимать последнее число? Числа во время процесса могут быть любыми целыми.',
'numbers-diophantine':'Найдите количество пар положительных целых чисел (u; v), для которых u > v и u² − v² = _. Найдите наибольшее возможное v и соответствующее ему u. В доказательстве перечислите все пары множителей.'}
def hash_text(s):return sha256(s.encode()).hexdigest()
def sqroot(n):
 r=isqrt(n)
 if r*r!=n:raise ValueError(f'not an integral square: {n}')
 return r
def pos_roots(b,c,discriminant):
 # Number of distinct positive roots of a monic quadratic, using sign and Vieta.
 if discriminant<0:return 0
 if discriminant==0:return int(b<0)
 if c<0:return 1
 if c==0:return int(b<0)
 return 2 if b<0 else 0
COUNT_TARGET={'param-linear':'positive_x','param-positive-roots':'positive_x','param-modules':'real_x','param-hole':'positive_x','param-tangent':'ordered_pairs','param-system':'ordered_pairs'}
def count_at(family,ns,a):
 if family=='param-linear':
  r,c=ns
  if a==r:return '∞' if a*a==c else 0
  return int((a*a-c)/(a-r)>0)
 if family=='param-positive-roots':
  _,p,_=ns
  return pos_roots(-2*a,a+p,4*(a*a-a-p))
 if family=='param-modules':
  h,j=ns
  if a==h+j:return '∞'
  roots={x for x in [-a/2,a/2] if abs(x-h)+abs(x+j)==a}
  return len(roots)
 if family=='param-hole':
  c,h=ns;x=a-h
  return int(x>0 and x!=h and (x*x-c)/(x-h)==a)
 if family=='param-tangent':
  R2,=ns;D=8*R2-4*a*a
  return 0 if D<0 else 1 if D==0 else 2
 if family=='param-system':
  R2,=ns;c=(a*a-R2)/2
  return 2*pos_roots(a,c,2*R2-a*a)+int(c==0)
 raise ValueError('unsupported family')
def canonical(v):
 if isinstance(v,bool):return ('invalid',v)
 if isinstance(v,int):return ('number',v)
 if not isinstance(v,str):return ('invalid',str(v))
 s=v.replace(' ','').replace('а','a').replace('−','-')
 if s in ['∞','бесконечномного','бесконечность']:return ('infinity',)
 if re.fullmatch('-?[0-9]+',s):return ('number',int(s))
 for p in (r'a>(-?[0-9]+)',r'(-?[0-9]+)<a',r'\((-?[0-9]+);\+?∞\)'):
  m=re.fullmatch(p,s)
  if m:return ('greater_than',int(m[1]))
 return ('invalid',s)
def solve(task):
 family=task['id'].rsplit('-',1)[0];prompt=task['prompt']
 if re.sub('[0-9]+','_',prompt)!=PATTERNS[family]:raise ValueError('unrecognized complete condition')
 ns=list(map(int,re.findall('[0-9]+',prompt))); evidence={}; probes={}
 def record(values):
  for a in sorted(set(values)):probes[str(a)]=count_at(family,ns,Q(a))
 if family=='param-linear':
  r,c=ns; assert r*r==c and r>0
  record([-r-1,-r,-r+Q(1,3),0,r-Q(1,3),r,r+1])
  step=[r,-r,r]; final=[-r,r];evidence['parameter_set']=f'a>{-r}, a≠{r}'
 elif family=='param-positive-roots':
  b,p,z=ns; assert b==2 and z==0 and p>0
  d=sqroot(1+4*p);assert d%2==1;m=(1+d)//2
  critical=sorted(set([-p,0,1-m,m])); samples=critical+[critical[0]-1,critical[-1]+1]
  samples.extend(Q(a+b,2) for a,b in zip(critical,critical[1:]))
  record(samples);assert all((c==2)==(Q(a)>m) for a,c in probes.items())
  step=[0,m,m];final=[m,f'a>{m}'];evidence['critical']=critical
 elif family=='param-modules':
  h,j=ns;assert h==j and h>0;m=2*h
  record([0,m-1,m,m+1,m+2])
  step=[m,'∞',2];final=[f'a>{m}','∞'];evidence['boundary_root_interval']=[-h,h]
 elif family=='param-hole':
  c,h=ns;assert c==h*h and h>0
  record([0,h-1,h,h+Q(1,2),2*h-Q(1,2),2*h,2*h+Q(1,2)])
  step=[h,2*h,h];final=[h,2*h];evidence['excluded_point']=[h,2*h]
 elif family=='param-tangent':
  R2,=ns;k=sqroot(2*R2); assert k>0
  # Substitute y=a−x: 2x²−2ax+a²−R²=0; each root gives exactly one ordered pair.
  record([-k-1,-k,-k+Q(1,2),0,k-Q(1,2),k,k+1])
  step=[R2,2*R2,k];final=[-k,k];evidence['tangencies']=[[str(Q(t,2)),str(Q(t,2))] for t in [-k,k]]
 elif family=='param-system':
  R2,=ns;r=sqroot(R2);assert r>0
  record([-2*r,-Q(6*r,5),-r,-Q(r,2),0,Q(r,2),r,Q(6*r,5),2*r])
  assert probes[str(-Q(6*r,5))]==4 and probes[str(-r)]==3 and probes[str(r)]==1
  # Algebraic irrational endpoints: at -R√2 the double t is positive (two x);
  # at +R√2 it is negative (no x). An odd cardinality needs x=0 and hence |a|=R.
  probes[f'-{r}√2']=2;probes[f'{r}√2']=0
  step=[2,-r,r];final=[-r,4];evidence['three_points']=[[0,-r],[r,0],[-r,0]];evidence['four_point_parameter']=str(-Q(6*r,5))
 elif family=='numbers-remainders':
  m,a,n,b,limit=ns;assert 0<=a<m and 0<=b<n
  period=lcm(m,n);within=[x for x in range(1,limit+1) if x%m==a and x%n==b]
  cls=[x for x in range(1,period+1) if x%m==a and x%n==b]
  assert len(cls)==1 and within;first=cls[0];step=[((first-a)//m)%n,first,period];final=[first,len(within)];evidence.update(within=within,remainder_mod_lcm=first,period=period)
 elif family=='numbers-digits':
  s,delta,s2=ns;assert s==s2
  sums=[v for v in range(10,100) if v//10+v%10==s];matches=[v for v in sums if v-int(str(v)[::-1])==delta]
  assert len(matches)==1;v=matches[0];step=[v//10-v%10,v//10,sums[0]//10];final=[v,len(sums)];evidence['all_same_sum']=sums
 elif family=='numbers-extremum':
  S,=ns;pairs=[(x,S-x) for x in range(1,S//2+1)];value=max(x*y for x,y in pairs)
  winners=[(x,y) for x,y in pairs if x*y==value];assert len(winners)==1
  x,y=winners[0];step=[y-x,x,value];final=[value,x,y];evidence.update(all_products=[x*y for x,y in pairs],attainment=[x,y])
 elif family=='numbers-counterexample':
  q,*rest=ns;assert all(p==q for p in rest) and not any(q%k==0 for k in range(2,isqrt(q)+1)) and q>=2
  residues=[n for n in range(1,q+1) if (n*n+n+q)%q==0];n=residues[0];v=n*n+n+q
  divisors=[d for d in range(2,v) if v%d==0];assert divisors==[q]
  step=[n,v,q];final=[n,v];evidence.update(prime=q,divisible_residues=[i%q for i in residues],proper_divisors=divisors)
 elif family=='numbers-invariant':
  first,second,n,c=ns;assert (first,second)==(1,2)
  values=list(range(1,n+1)); trace=[]
  while len(values)>1:
   a=values.pop(0);b=values.pop(0);t=a+b-c;values.append(t);trace.append([a,b,t])
  total=sum(range(1,n+1)); final_value=total-(n-1)*c
  assert values==[final_value];step=[c,n-1,total];final=[final_value,1]
  evidence.update(invariant=f'S - {c}k remains constant because ΔS = −{c}, Δk = −1.',one_complete_run=trace)
 elif family=='numbers-diophantine':
  N,=ns;assert N>0
  # (u-v)(u+v)=N implies u<N for every positive v, so this rectangle is exhaustive.
  sols=[(u,v) for u in range(2,N+1) for v in range(1,u) if u*u-v*v==N]
  w=max(sols,key=lambda uv:uv[1]);min_diff=min(u-v for u,v in sols)
  assert len([s for s in sols if s[0]-s[1]==min_diff])==1
  step=[min_diff,w[1],len(sols)];final=[len(sols),w[1],w[0]];evidence['all_solutions']=sols
 else:raise ValueError(family)
 return step,final,evidence,probes

def check_bank(tasks):
 result={};bad=[]
 for t in tasks:
  tid=t['id']
  if tid in result:raise ValueError(f'duplicate {tid}')
  steps,final,evidence,probes=solve(t)
  row={'task_id':tid,'prompt_sha256':hash_text(t['prompt']),'record_sha256':hash_text(json.dumps(t,sort_keys=True,ensure_ascii=False,separators=(',',':'))),'steps':steps,'final':final,'witness':evidence,'root_counts':probes,'count_target':COUNT_TARGET.get(tid.rsplit('-',1)[0]),'coefficients_from_prompt':list(map(int,re.findall('[0-9]+',t['prompt'])))}
  for key,expected in [('steps',steps),('final',final)]:
   if len(t[key])!=len(expected):bad.append([tid,key,'arity']);continue
   for i,(field,right) in enumerate(zip(t[key],expected)):
    if not field['answers'] or any(canonical(v)!=canonical(right) for v in field['answers']):bad.append([tid,key,i,field['answers'],right])
  result[tid]=row
 expected={f'{fam}-{i}' for fam in PATTERNS for i in range(1,7)}
 if set(result)!=expected:raise ValueError(f'unexpected coverage {set(result)^expected}')
 return result,bad
def rational(value):
 if isinstance(value,bool):return None
 s=str(value)
 if not re.fullmatch(r'[+-]?[0-9]{1,12}(?:/[1-9][0-9]{0,11})?',s):return None
 return Q(s)
def integer(value):
 v=rational(value)
 return int(v) if v is not None and v.denominator==1 else None
def witness(row,claim):
 fam=row['task_id'].rsplit('-',1)[0];ns=row['coefficients_from_prompt'];mode=claim.get('kind');v=claim.get('value')
 if mode=='ordered_solution' and fam.startswith('param-'):
  a=rational(claim.get('parameter'))
  if a is None:return None
  if fam in ('param-system','param-tangent'):
   if not isinstance(v,list) or len(v)!=2:return None
   x,y=map(rational,v)
   if x is None or y is None:return None
   return x*x+y*y==ns[0] and (x+y==a if fam=='param-tangent' else y==abs(x)+a)
  x=rational(v)
  if x is None:return None
  if fam=='param-linear':
   r,c=ns;return x>0 and (a-r)*x==a*a-c
  if fam=='param-positive-roots':
   k,p,z=ns;return x>0 and x*x-k*a*x+a+p==z
  if fam=='param-hole':
   c,h=ns;return x>0 and x!=h and (x*x-c)==a*(x-h)
  if fam=='param-modules':
   h,j=ns;return abs(x-h)+abs(x+j)==a
 if mode=='witness' and fam=='numbers-remainders':
  n=integer(v);m,a,k,b,limit=ns
  return None if n is None else 1<=n<=limit and n%m==a and n%k==b
 if mode=='witness' and fam=='numbers-digits':
  n=integer(v);s,delta,_=ns
  return None if n is None else 10<=n<=99 and n//10+n%10==s and n-int(str(n)[::-1])==delta
 if mode=='attaining_pair' and fam=='numbers-extremum':
  if not isinstance(v,list) or len(v)!=2:return None
  x,y=map(integer,v)
  return None if x is None or y is None else 0<x<=y and x+y==ns[0] and x*y==row['final'][0]
 if mode in ['composite_example','minimal_divisible_example'] and fam=='numbers-counterexample':
  n=integer(v);q=ns[0]
  if n is None or abs(n)>10**5:return None
  if n<1:return False
  if mode=='minimal_divisible_example':return n==row['final'][0]
  expr=n*n+n+q
  return any(expr%k==0 for k in range(2,isqrt(expr)+1))
 if mode=='complete_moves' and fam=='numbers-invariant':
  _,_,n,c=ns
  if not isinstance(v,list) or len(v)!=n-1:return False
  board=list(range(1,n+1))
  for move in v:
   if not isinstance(move,list) or len(move)!=3:return None
   a,b,t=map(integer,move)
   if None in (a,b,t):return None
   if a not in board:return False
   board.remove(a)
   if b not in board:return False
   board.remove(b)
   if a+b-c!=t:return False
   board.append(t)
  return board==[row['final'][0]]
 if fam=='numbers-diophantine' and mode in ('witness','all_pairs'):
  def pair(p):
   if not isinstance(p,list) or len(p)!=2:return None
   u,v=map(integer,p)
   if u is None or v is None:return None
   return (u,v)
  if mode=='witness':
   uv=pair(v);return None if uv is None else uv in set(map(tuple,row['witness']['all_solutions']))
  if not isinstance(v,list):return None
  proposed=[pair(p) for p in v]
  if None in proposed:return None
  return len(set(proposed))==len(proposed) and set(proposed)==set(map(tuple,row['witness']['all_solutions']))
 return None
def examine(rows,claims):
 out=[]
 for item in claims:
  row=rows.get(item.get('task_id'));answer={'claim':item}
  if row is None or row['prompt_sha256']!=item.get('prompt_sha256') or row['record_sha256']!=item.get('record_sha256'):
   answer['status']='unbound_source'
  elif item.get('kind')=='field_value' and item.get('field') in ['steps','final'] and type(item.get('index'))==int and 0<=item['index']<len(row[item['field']]):
   expected=row[item['field']][item['index']]; answer.update(expected=expected,status='consistent' if canonical(item.get('value'))==canonical(expected) else 'contradicted')
  elif item.get('kind')=='root_count' and row['count_target'] and item.get('count_target')==row['count_target']:
   parameter=str(item.get('parameter'))
   expected=row['root_counts'].get(parameter)
   # Rational claims can be checked exactly as well. Never evaluate arbitrary provider expressions.
   if expected is None and re.fullmatch(r'[+-]?[0-9]{1,12}(?:/(?:[1-9][0-9]{0,11}))?',parameter):
    expected=count_at(row['task_id'].rsplit('-',1)[0],row['coefficients_from_prompt'],Q(parameter))
   if expected is None:answer['status']='requires_adjudication'
   else:answer.update(expected=expected,status='consistent' if canonical(item.get('value'))==canonical(expected) else 'contradicted')
  else:
   checked=witness(row,item)
   answer['status']='consistent' if checked is True else 'contradicted' if checked is False else 'requires_adjudication'
  out.append(answer)
 return out

def bank_from_repo(repo):
 import subprocess
 node_program="""const fs=require('node:fs'),vm=require('node:vm');const ctx={};ctx.window=ctx;
vm.runInNewContext(fs.readFileSync(process.argv[1],'utf8'),ctx,{timeout:3000});
process.stdout.write(JSON.stringify(ctx.ProfilePartTwoLessons.filter(l=>/^(param|numbers)-/.test(l.id)).flatMap(l=>l.tasks)));"""
 return json.loads(subprocess.check_output(['node','-e',node_program,str(repo/'ege-profil/part-two/content-models.js')]))

if __name__=='__main__':
 parser=ArgumentParser(description='Recompute the printed conditions of all 36 parameters and 36 number problems.');parser.add_argument('--repo',type=Path,default=Path.cwd());parser.add_argument('--bank',type=Path);parser.add_argument('--claims',type=Path);parser.add_argument('--out',type=Path)
 args=parser.parse_args();tasks=json.loads(args.bank.read_text()) if args.bank else bank_from_repo(args.repo);rows,bad=check_bank(tasks)
 counts={'tasks':len(rows),'field_groups':sum(len(r['steps'])+len(r['final']) for r in rows.values()),'answer_aliases':sum(len(f['answers']) for t in tasks for f in t['steps']+t['final']),'edge_probes':sum(len(r['root_counts']) for r in rows.values())}
 report={'counts':counts,'mismatches':bad,'tasks':rows}
 if args.claims:report['claim_results']=examine(rows,json.loads(args.claims.read_text()))
 if args.out:args.out.write_text(json.dumps(report,ensure_ascii=False,indent=2))
 print(json.dumps(counts),'mismatches:',json.dumps(bad,ensure_ascii=False));raise SystemExit(bool(bad))
