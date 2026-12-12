'use strict';
const {portfolio, weak, orderCases, ranks, luck, info}=require('../web/math.js')
const assert=require('node:assert/strict')
const close=(v,x)=>assert.ok(Math.abs(v-x)<1e-9, v+' != '+x)
assert.equal(weak.length,13)
for(const goal of [-1,0,1]){
  const {yes,no}=orderCases(Array(6).fill(9),goal)
  assert.equal(yes.length+no.length,169)
  for(const [xs,ok] of [[yes,true],[no,false]])for(const z of xs){
    assert.equal((Math.abs(z.D)<1e-9?0:Math.sign(z.D))===goal,ok)
  }
}
for(const [x,val] of [[[1,1,9,1,1,9],'open'],[[9,9,1,9,9,-1],'yes'],[[9,9,1,9,9,1],'no'],[[1,-1,-1,9,9,9],'conflict']])assert.equal(orderCases(x,1).state,val)
const start=portfolio(60,-20,-20,70,50)
close(start.H,132);close(start.R,150);close(start.D,18)
for(let w=0;w<=100;w++){
  close(portfolio(60,-20,70,-20,w,2).D,-.72*w*(1-w/100)-2)
}
const r=ranks(5000,5,25)
assert.equal(r.cut,24975);assert.ok(r.acc>99.8)
assert.equal(r.hit,0);assert.equal(ranks(5000,5,8).hit,3)
const l=luck(10000,20,20,36)
assert.deepEqual(l,luck(10000,20,20,36))
assert.equal(l.count.reduce((p,c)=>p+c),10000)
close(l.theory.reduce((p,c)=>p+c),1)
close(l.scale.reduce((p,c,i)=>p+c*l.theory[i],0),1)
close(luck(2000,2,20,1).loss,.75)
for(let i=0;i<=100;i++){
  close(info(30,5,-10,20,i).gain,Math.min(.25*i,.30*(100-i)))
  close(info(30,5,25,20,i).gain,0)
}
console.log('5 项交互实验计算通过，涵盖全部 169 种次序和三种待判结论。')
