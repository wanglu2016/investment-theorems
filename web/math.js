"use strict";
// 随机数仅用于抽样模拟。orderCases 以弱序完整枚举，不调用随机数。
function portfolio(a,b,c,d,w,fee=0){
 const x=1+a/100,y=1+b/100,u=1+c/100,v=1+d/100,t=w/100;
 const H=100*(t*x*u+(1-t)*y*v),R=100*(t*x+(1-t)*y)*(t*u+(1-t)*v)-fee;
 return {H,R,D:R-H}
}
const weak=[];
for(let a of [0,20,-20,40,-40])for(let b of [0,20,-20,40,-40]){
 let signs=[Math.sign(a),Math.sign(b),Math.sign(a-b)];
 if(!weak.some(x=>String(x.signs)===String(signs)))weak.push({a,b,signs})
}
function orderCases(filters,goal){
 const keep=(s,i)=>s.signs.every((v,j)=>filters[3*i+j]===9||filters[3*i+j]===v);
 const worlds=[[],[]];
 for(const a of weak.filter(s=>keep(s,0)))for(const b of weak.filter(s=>keep(s,1))){
  const sign=-a.signs[2]*b.signs[2], seq=[a.a,a.b,b.a,b.b];
  worlds[Number(sign===goal)].push({seq,...portfolio(...seq,50)})
 }
 const [no,yes]=worlds;
 return {state:yes.length?(no.length?'open':'yes'):(no.length?'no':'conflict'),yes,no}
}
function ranks(n,k,errors){
 const pairs=n*(n-1)/2,cut=k*(n-k);
 return {pairs,cut,acc:100*(1-cut/pairs),hit:k-Math.min(n-k,k,Math.floor(Math.sqrt(errors))),avg:(k+1)/2+Math.min(cut,errors)/k}
}
function luck(n,t,v,seed){
 let x=seed>>>0, count=Array(t+1).fill(0);
 function next(){x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296}
 for(let i=0;i<n;i++){let c=0;for(let j=0;j<t;j++)if(next()<0.5)c++;count[c]++}
 const scale=count.map((_,i)=>(1+v/100)**i*(1-v/100)**(t-i));
 let prob=2**(-t),loss=0,avg=0,median=0,rich=0,cum=0,measured=0,theory=[];
 for(let i=0;i<=t;i++){
  theory.push(prob);
  if(scale[i]<1-1e-12){loss+=prob;measured+=count[i]}
  if(count[i])rich=scale[i];
  cum+=count[i];if(cum>=n/2&&!median)median=scale[i];
  avg+=scale[i]*count[i]/n;prob*=(t-i)/(i+1)
 }
 return {count,scale,theory,loss,avg,median,rich,measured}
}
function info(a,b,c,d,p){
 const x=p/100, A=a*x+c*(1-x),B=b*x+d*(1-x),before=Math.max(A,B),after=x*Math.max(a,b)+(1-x)*Math.max(c,d);
 return {before,after,gain:after-before}
}
if(typeof module!=='undefined')module.exports={portfolio,weak,orderCases,ranks,luck,info};
