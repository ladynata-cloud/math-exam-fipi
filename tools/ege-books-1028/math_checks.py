from fractions import Fraction as F
from math import pi,cos,sin
def values(alpha,left,right,exclude=False,step=F(1)):
 return {x for a in alpha for k in range(-10,11) if (x:=F(a)+step*k)>=left and (x<right or (x==right and not exclude))}
def check(title,rows,candidates,func):
 expected={F(x) for x in candidates.split()}
 assert rows==expected,(rows,expected)
 assert all(abs(func(pi*x))<1e-10 for x in rows)
 print(title,','.join(str(x) for x in sorted(rows)))
check('book',values(['1/2','7/12','11/12'],1,F(5,2)),'3/2 19/12 23/12 5/2',lambda x:cos(x)*(2*sin(2*x)+1))
check('paper2',values([0,'1/3','-1/3'],F(1,2),2),'2/3 1 4/3 5/3 2',lambda x:sin(x)*(2*cos(2*x)+1))
check('paper3',values([0],-1,1)|values(['1/3','-1/3'],-1,1,step=2),'-1 -1/3 0 1/3 1',lambda x:sin(2*x)-sin(x))
check('solo',values([0],F(-1,2),2)|values(['2/3','-2/3'],F(-1,2),2,step=2),'0 2/3 1 4/3 2',lambda x:sin(2*x)+sin(x))
check('transfer',values([0,'2/3','-2/3'],-2,1,step=2),'-2 -4/3 -2/3 0 2/3',lambda x:2*cos(x)**2-1-cos(x))
check('delay',values(['1/2'],F(-1,2),F(3,2),True)|values(['1/6','5/6'],F(-1,2),F(3,2),True,2),'-1/2 1/6 1/2 5/6',lambda x:cos(x)-sin(2*x))
assert 1000*F(4,5)*F(6,5)==960
assert 160*F(6,5)*F(3,4)==144
assert 24*F(3,2)*F(3,4)==27
assert F(5,4)*F(4,5)==1
assert 100*F(7,10)*F(6,5)==84
assert 32*F(5,4)*F(3,4)==30
assert 60*F(4,5)*F(6,5)==F('57.6')
assert 12000*F(4,5)*F(9,10)*F(23,20)-12000==-2064
print('8 exact arithmetic checks passed')
