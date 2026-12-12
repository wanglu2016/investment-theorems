
"use strict";
const $=id=>document.getElementById(id), qa=(s)=>[...document.querySelectorAll(s)],put=(k,x)=>$(k).innerHTML=x;
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const num=(n,d=2)=>Number(n).toLocaleString('zh-CN',{minimumFractionDigits:d,maximumFractionDigits:d});
const integer=n=>num(n,0),sign=(v,d=2)=>(v>0.000000001?'+':'')+num(Math.abs(v)<1e-9?0:v,d),tone=v=>v>0.00000001?'pos':v< -0.00000001?'neg':'';
const groups={R:'再平衡',C:'排名与仓位',W:'复利与路径',L:'胜率与运气',I:'信息的价值'};
const labs={order:'自己出题',pair:'调仓与成本',rank:'排名能保证什么',coin:'相同能力的投资者',info:'预知状态值多少钱'};
const histories={profit:'利润先知',pairs:'调仓的历史效果',peak:'行业创新高',future:'未来信息检验'};
const stateText={yes:'证成',no:'证否',open:'未决',conflict:'前提冲突'},tag=t=>`<span class="badge ${t}">${stateText[t]}</span>`;
const items=DB.book,book=Object.fromEntries(items.map(t=>[t.id,t])),rev=DB.oracle.revision;
const repo='https://github.com/wanglu2016/agu-jiangyu/tree/'+rev;
const stats=(...cells)=>`<div class="stats">${cells.map(([name,val,unit='',color=''])=>`<div class="stat"><span>${name}</span><strong class="${color}">${val}<small>${unit}</small></strong></div>`).join('')}</div>`;
const table=(heads,rows)=>`<div class="scroll"><table><thead><tr>${heads.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const seg=(id,names,i=0)=>`<div class="seg" id="${id}">${names.map((s,j)=>`<button data-i="${j}" class="${j===i?'on':''}" aria-pressed="${j===i}">${s}</button>`).join('')}</div>`;
function bindSeg(id,fn){$(id).onclick=e=>{let b=e.target.closest('button');if(!b)return;qa('#'+id+' button').forEach(x=>{x.classList.toggle('on',x===b);x.setAttribute('aria-pressed',x===b)});fn(+b.dataset.i)}}
function ctl(id,name,v,min,max,unit='%',step=1,cl=''){
 return `<label class="ctl ${cl}"><span class="row">${name}<output id="o${id}">${v}${unit}</output></span><input id="${id}" type="range" min="${min}" max="${max}" value="${v}" step="${step}" data-unit="${unit}" aria-label="${name}"></label>`
}
function connect(ids,fn){
 const update=()=>fn(...ids.map(k=>{const t=$(k);if($('o'+k))$('o'+k).textContent=t.value+t.dataset.unit;return +t.value}));
 ids.forEach(k=>$(k).addEventListener('input',update));update();return update
}
const block=(title,content)=>`<section><h2>${title}</h2>${content}</section>`;
const routeCard=(id,label)=>`<a class="rel" href="#${id}">${book[id]?`<code>${id}</code>`:''}${label||book[id].title}</a>`;
const foot=`<footer>投资定理　·　一个关于投资的形式化命题库　/　<a href="https://github.com/wanglu2016/investment-theorems">GitHub 源码</a><br>模型与历史研究，不构成投资建议。</footer>`;
let filter='all',q='',id='',mode='book';
const initialPage=document.documentElement.outerHTML;
function save(filename,contents,type='text/plain;charset=utf-8'){
 const u=URL.createObjectURL(new Blob([contents],{type}));let a=document.createElement('a');a.href=u;a.download=filename;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),3000)
}
$('savehtml').onclick=()=>save('投资定理.html','<!doctype html>'+initialPage,'text/html;charset=utf-8');
$('savejson').onclick=()=>save('命题库.json',JSON.stringify(items,null,2),'application/json');
$('get').onclick=()=>$('downloads').showModal();$('close').onclick=()=>$('downloads').close();
if(location.protocol==='file:'){$('sourceZip').href='https://wanglu2016.github.io/investment-theorems/investment-theorems.zip';$('offlineNote').textContent='当前使用离线版。下载源码需要联网。'}
function drawer(on){document.body.classList.toggle('drawer',on);if(on)$('side').querySelector('input,a,button')?.focus()}
$('shade').onclick=()=>drawer(false);document.addEventListener('keydown',e=>{if(e.key==='Escape')drawer(false)});
function sidebar(){
 const link=(code,label,num='')=>`<a class="sideLink ${code===id?'on':''}" href="#${code}">${num?`<span class="sid">${num}</span>`:''}<span>${esc(label)}</span></a>`;
 const sideTitle=(s,t='')=>`<div class="row sideTitle"><b>${s}</b><span>${t}</span><button class="menu" onclick="drawer(false)">收起</button></div>`;
 if(mode==='book'){
  put('side',sideTitle('命题目录',items.length+' 条')+`<label class="search"><svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none"><circle cx="10" cy="10" r="7"/><path d="M15 15L22 22"/></svg><input type="search" id="query" placeholder="搜索命题、编号或关键词" aria-label="搜索命题"></label>`+seg('filters',['全部','证成','证否','未决'],['all','yes','no','open'].indexOf(filter))+'<div id="list"></div>');
  function refresh(){
   const subset=items.filter(t=>(filter==='all'||t.expected===filter)&&[t.id,t.title,t.claim,t.fixed,t.math,t.limit,groups[t.id[0]],...t.steps].join(' ').toLowerCase().includes(q.trim().toLowerCase()));
   put('list',Object.entries(groups).map(([c,name])=>{
    let a=subset.filter(t=>t.id[0]===c);if(!a.length)return '';
    return `<details class="group" ${c===id[0]||q||filter!=='all'?'open':''}><summary>${name}<span>${a.length}</span></summary>${a.map(t=>link(t.id,t.title,t.id)).join('')}</details>`
   }).join('')||'<p class="pad note">没有符合条件的命题。<button onclick="q=\'\';filter=\'all\';sidebar()" class="btn">清除筛选</button></p>')
  }
  $('query').value=q;$('query').oninput=e=>{q=e.target.value;refresh()};bindSeg('filters',i=>{filter=['all','yes','no','open'][i];refresh()});refresh();
 }else{
  const list=mode==='lab'?labs:histories;
  put('side',mode==='check'?sideTitle('复核工具')+`<a href="#check" class="sideLink on">验证记录与证明范围</a><button class="btn" onclick="$('get').click()">下载源码与离线版</button>`:sideTitle(mode==='lab'?'推演实验':'历史对照')+Object.entries(list).map(([code,s])=>link(mode+'-'+code,s)).join(''))
 }
 $('side').onclick=e=>{if(e.target.closest('a'))drawer(false)}
}
function articleHeader(k,t,d,status=''){
 return `<div class="crumb"><button class="menu" onclick="drawer(true)">☰ 目录</button>${k}${status}</div><h1>${esc(t)}</h1><p class="lead">${esc(d)}</p>`
}
const expMap={R:'lab-pair',C:'lab-rank',W:'lab-coin',L:'lab-coin',I:'lab-info'};
function claim(t){
 const exp=t.id==='I05'?'hist-peak':t.id==='I06'||t.id==='I04'?'hist-profit':t.id==='C04'||t.id==='C05'?'lab-pair':expMap[t.id[0]];
 const ent=exp.split('-'),expName=ent[0]==='lab'?labs[ent[1]]:histories[ent[1]];
 const orig=t.cases.length-1,partial=t.scope&&t.scope!=='全式';
 let lead=articleHeader(`<code>${t.id}</code>　/　${groups[t.id[0]]}`,t.title,t.claim,tag(t.expected));
 const demo=['R01','R02','R03','R04','R05','R06'].includes(t.id);
 put('main',lead+(demo?'<div id="demo"></div>':'')+
 block('推导与边界',`<div class="formula">${esc(t.math)}</div><ol>${t.steps.map(s=>`<li>${esc(s)}</li>`).join('')}</ol><p class="limit"><b>适用边界</b>${esc(t.limit)}</p>`)+
 block('改变前提，重新判定',`<p class="note">上方推导按原命题书写。这里保留待判公式，取消条件会扩大允许的情形。</p>
 <div class="box"><h3>固定模型</h3><p>${esc(t.fixed)}</p>
 <div class="row"><h3>可选前提</h3>${t.hyp.length?'<button class="light" id="allprem">恢复原题</button>':''}</div>
 ${t.hyp.map(([label],i)=>`<label class="hyp"><input type="checkbox" class="prem" checked value="${i}">${esc(label)}</label>`).join('')||'<p class="note">固定模型已经足够，本题没有额外前提。</p>'}
 <h3 style="margin-top:18px">待判结论</h3><p>${esc(t.target)}</p><div id="verdict" aria-live="polite"></div></div>
 <details class="proof"><summary>形式化公式与 Z3 复核${partial?' · '+t.scope:''}</summary>
 <p>每个前提组合分别检查结论及其否定能否成立。页面读取已验证的结果。${partial?'本题只将'+esc(t.scope)+'交给求解器，计数或交换论证见上文。':''}</p>
 <pre id="smt"></pre><button class="btn" id="downSmt">下载当前问题 .smt2</button></details>`)+
 block('继续推演',t.links.map(k=>routeCard(k)).join('')+routeCard(exp,'实验与实证　·　'+expName)+(t.id[0]==='R'?routeCard('hist-pairs','历史对照　·　调仓的历史效果'):''))+foot);
 function inspect(){
  const mask=qa('.prem').reduce((m,e)=>m|(e.checked?1<<+e.value:0),0),r=t.cases[mask];
  const message={yes:'在当前前提下，结论必然成立。',no:'在当前前提下，结论的否定必然成立。',open:'结论可以成立，也可以不成立。',conflict:'当前条件没有共同可行的情形。'}[r.state];
  const mini=(r.minimal||[]).map(k=>k===0?'仅固定模型':t.hyp.filter((_,i)=>k>>i&1).map(a=>a[0]).join('、')).join(' 或 ');
  put('verdict',`<div class="row">${tag(r.state)}<b>${message}</b></div><p class="note">${mask===orig?'原题':'已更改假设'} · ${partial?'验证范围为'+t.scope:'实数模型'}${mini?' · 极小前提组为'+esc(mini):''}</p>`+r.models.map((model,i)=>model?`<div class="witness"><b>${i?'反例':'成立示例'}</b><code>${esc(prettyModel(model))}</code></div>`:'').join(''));
  const pre=t.smt.split('\n').filter(line=>!t.hyp.some((h,i)=>!(mask>>i&1)&&line.trim()==='(assert '+h[1]+')')).join('\n');
  $('smt').textContent=pre;
  $('downSmt').onclick=()=>save(t.id+'-'+mask+'.smt2',pre);
 }
 qa('.prem').forEach(x=>x.onchange=inspect);if($('allprem'))$('allprem').onclick=()=>{qa('.prem').forEach(x=>x.checked=true);inspect()};inspect();
 if(demo)pairLab(t.id==='R04'?1:t.id==='R02'?2:0,t.id==='R05'?1:0,t.id==='R05'||t.id==='R06')
}
function prettyModel(s){
 if(typeof s!=='string')return JSON.stringify(s);
 return s.replaceAll(/(\d+)\.0\b/g,'$1').replaceAll(/\(\/ (\d+) (\d+)\)/g,'$1/$2').replaceAll(/\(- ([\d/]+)\)/g,'−$1').replaceAll(/\((\w+) ([\d/−]+)\)/g,'$1 = $2  ').replace(/^\((.*)\)$/,'$1')
}


function curve(a,b,c,d){
 const pa=[100,100+a,(100+a)*(100+c)/100],pb=[100,100+b,(100+b)*(100+d)/100];
 const cap=Math.max(150,Math.ceil((Math.max(...pa,...pb)+10)/40)*40),x=[42,222,401], y=v=>222-196*v/cap;
 let s=`<svg viewBox="0 0 458 262" role="img" aria-label="每份初值一百，A 路径 ${pa.map(v=>num(v,1))}，B 路径 ${pb.map(v=>num(v,1))}" font-size="14" fill="#516a68">`;
 for(let i=0;i<=4;i++){
 let p=cap*i/4;
 s+=`<path d="M39 ${y(p)} H410" stroke="#dce6e3" stroke-dasharray="3 4"/><text x="30" y="${y(p)+5}" text-anchor="end">${p}</text>`
 }
 s+=`<path d="M222 16 V222" stroke="#bdcdc8" stroke-dasharray="5 5"/>`;
 for(const [j,ps] of [pb,pa].entries()){
 const color=j?'#007c67':'#5368b2';
 s+=`<polyline points="${ps.map((v,i)=>x[i]+','+y(v)).join(' ')}" fill="none" stroke="${color}" stroke-width="3.2" stroke-linejoin="round"/>`;
 for(let i=1;i<=2;i++){
 const dy=(pa[i]>=pb[i])===!!j?-12:21;
 s+=`<circle cx="${x[i]}" cy="${y(ps[i])}" r="5" fill="${color}" stroke="white" stroke-width="2"/><text text-anchor="middle" font-size="15" fill="${color}" font-weight="600" x="${x[i]}" y="${Math.max(13,Math.min(231,y(ps[i])+dy))}">${+ps[i].toFixed(2)}</text>`
 }}
 return s+`<circle cx="42" cy="${y(100)}" r="4.8" fill="#30484b"/><text x="42" y="${y(100)-13}">100</text>`+['起点','第一期末','第二期末'].map((s,i)=>`<text x="${x[i]}" y="254" text-anchor="middle">${s}</text>`).join('')+'</svg>'
}
function pairLab(preset=0,fee=0,more=false){
 const options=[[60,-20,-20,70],[60,-20,70,-20],[50,10,10,40]];
 const ids=['aa','bb','cc','dd','weight','fee'];
 put('demo',`<div class="panel"><div class="row ph"><h3>两只股票，两个持有期</h3>${seg('preset',['强弱反转','强者恒强','两股同涨'],preset)}</div>
 <div class="plot"><div class="chart"><div class="legend"><span class="a">股票 A</span><span class="b">股票 B</span>各自起点为 100</div><div id="curve"></div></div>
 <div class="control">${['A · 第一期','B · 第一期','A · 第二期','B · 第二期'].map((s,i)=>ctl(ids[i],s,options[preset][i],-90,120,'%',5,i%2?'b':'a')).join('')}</div></div>
 <details class="extra" ${more?'open':''}><summary id="whead">仓位与成本</summary><div class="ctls">${ctl('weight','初始及目标 A 仓位',50,0,100)}${ctl('fee','总损耗占初始本金',fee,0,6,'%',0.1)}</div><p class="note pad">这里的损耗是折算到期末的总金额占初始本金的比例，可包含摩擦与费用。若没有交易，请将损耗设为零。</p></details>
 <div id="pairStats"></div><div class="foot" id="story"></div></div>`);
 const update=connect(ids,(a,b,c,d,w,f)=>{
  put('curve',curve(a,b,c,d));
  let r=portfolio(a,b,c,d,w,f);
  put('whead',`目标仓位 ${w} ∶ ${100-w}　·　总损耗 ${f}%　　调整参数`);
  put('pairStats',stats(['持有不动',num(r.H),'元'],['恢复原仓位',num(r.R),'元'],['调仓差额',sign(r.D),'元',tone(r.D)]));
  let reverse=(a-b)*(c-d);
  put('story',`本金 100 元。${w===0||w===100?'只有一只持仓':reverse===0?'其中一期两股打平':reverse<0?'两期领涨者互换':'两期领涨者相同'}，调仓毛差额为 ${sign(r.D+f)} 元。${f?'此处已扣除自设损耗，原题的条件仍按下文判定。':'图示用于试算。下文按勾选的前提单独判定。'}`)
 });
 bindSeg('preset',i=>{options[i].forEach((v,j)=>$(ids[j]).value=v);update()});
 ids.slice(0,4).forEach(k=>$(k).addEventListener('input',()=>qa('#preset button').forEach(b=>{b.classList.remove('on');b.setAttribute('aria-pressed','false')})))
}
function orderLab(){
 const select=(k,label,labels,def)=>`<label class="pick">${label}<select id="${k}">${labels.map(([v,s])=>`<option value="${v}" ${v===def?'selected':''}>${s}</option>`).join('')}</select></label>`;
 const way=[[9,'不限制'],[1,'上涨'],[0,'持平'],[-1,'下跌']],leaders=[[9,'不限制'],[1,'A 领先'],[-1,'B 领先'],[0,'两股打平']];
 put('demo',`<div class="panel"><div class="ph row"><h3>给两期行情设条件</h3>${seg('orderPreset',['两股同涨','强弱反转','矛盾条件'])}</div>
 <div class="ctls three">${[0,1].map(i=>select('a'+i,(i?'第二':'第一')+'期 · A',way,1)+select('b'+i,(i?'第二':'第一')+'期 · B',way,1)+select('c'+i,'相对表现',leaders,9)).join('')}</div>
 <div class="pad">${select('goal','要判定的命题',[[1,'恢复等权严格胜出'],[0,'两种策略终值相同'],[-1,'持有不动严格胜出']],1)}</div><div id="answer" class="pad"></div></div>
 ${block('为什么枚举有限种情形就够了？','<p>对每一期，只需要给 A 收益、B 收益和零排次序，允许打平。一共有 13 种弱序，两期共有 169 种。任何实际收益可替换成相同次序的代表值。依据 R01，初始等权且无摩擦时，替换不改变两种策略的胜负。</p><p class="note">数的是顺序类型，不是发生概率。这个方法无法推断损益金额，也没有假设现实行情只能取几个离散值。</p>')}`);
 let ids=['a0','b0','c0','a1','b1','c1','goal'];
 const update=connect(ids,(...f)=>{
   const ans=orderCases(f.slice(0,6),f[6]),rows=[['成立示例',ans.yes[0]],['反例',ans.no[0]]].filter(x=>x[1]).map(([s,r])=>[s,...r.seq.map(x=>x+'%'),sign(r.D)]);
   put('answer',`<div class="row">${tag(ans.state)}<span>${ans.yes.length} 种满足，${ans.no.length} 种不满足</span></div>`+(rows.length?table(['情形','A 第一期','B 第一期','A 第二期','B 第二期','调仓差额 / 元'],rows)+'<p class="note">本金 100 元。一个反例足以推翻“必然如此”，未决表示两种结果都能构造。</p>':'<p>没有行情能同时满足这些条件。请检查领涨者和涨跌方向。</p>'))
 });
 bindSeg('orderPreset',i=>{[[1,1,9,1,1,9,1],[9,9,1,9,9,-1,1],[1,-1,-1,9,9,9,1]][i].forEach((v,j)=>$(ids[j]).value=v);update()});
 ids.forEach(k=>$(k).oninput=()=>qa('#orderPreset button').forEach(b=>{b.classList.remove('on');b.setAttribute('aria-pressed','false')}))
}
function rankLab(){
 put('demo',`<div class="panel"><div class="ctls">${ctl('n','股票数量',5000,100,5500,' 只',100)}${ctl('k','买入排名前几只',5,1,50,' 只')}${ctl('e','允许排错的股票对数',25,0,2500,' 对')}</div><div id="rankout"></div></div>
 ${block('只要挪动两个相邻的区块','<p>设你挑出的前 k 名里漏掉了 m 只真正的前 k 名。每个落选者都被 m 个原本排在后面的入选者超过了，所以至少错了 m² 对。把前 k 名的末 m 只与紧随其后的 m 只整体互换，恰好达到这个界。</p><p>如果要把实际最差的 k 只全推到最前，保持两个区块内部顺序，只需错 k(n−k) 对。这个数与“前 k 全部落选”需要的 k² 不同。</p>')}`);
 connect(['n','k','e'],(n,k,e)=>{
 const r=ranks(n,k,e);let m=k-r.hit;
 put('rankout',stats(['全局准确率至少',num(100*(1-e/r.pairs),5),'%'],['真正前 '+k+' 至少入选',integer(r.hit),'只'],['前 '+k+' 全落选至少错',integer(k*k),'对'])+
 `<div class="pad"><h3>刚好达到下界的排法</h3><p>${m?'把真实排名 '+(k-m+1)+' 至 '+k+' 名与第 '+(k+1)+' 至 '+(k+m)+' 名整组交换，恰好排错 '+m*m+' 对。':'当前不允许错过任何真实前 '+k+' 名。'}</p>
 <div class="formula">全市场共 ${integer(r.pairs)} 对，错 ${integer(r.cut)} 对就能把最差的 ${k} 只排在最前。</div>
 <p>即使这样，两两排序的准确率仍有 ${num(r.acc,5)}%。这个数字只衡量排名，无法直接推算投资回报。</p></div>`)
 })
}
function infoLab(){
 put('demo',`<div class="panel"><div class="ph row"><h3>一次选择，两种可能</h3>${seg('infoPreset',['各有所长','同一项占优'])}</div><div class="ctls">${['状态一 · 选 A','状态一 · 选 B','状态二 · 选 A','状态二 · 选 B','状态一概率','信息的固定价格'].map((v,i)=>ctl('i'+i,v,[30,5,-10,20,50,3][i],i>=4?0:-50,i===5?50:100,i===4?'%':' 元')).join('')}</div><div id="infoout"></div></div>`);
 let ids=Array.from({length:6},(_,i)=>'i'+i);
 const update=connect(ids,(a,b,c,d,p,cost)=>{
 let {before,after,gain}=info(a,b,c,d,p);
 put('infoout',stats(['固定选更优者',num(before),'元'],['预知后再选',num(after),'元'],['信息净价值',sign(gain-cost),'元',tone(gain-cost)])+`<div class="foot">数字为各行动的净损益。按期望金额评价，免费预知使最佳方案改善 ${num(gain)} 元，最多值得付 ${num(gain)} 元。${cost>gain+1e-8?'当前价格高于这个上限。':''}</div>`)
 });
 bindSeg('infoPreset',j=>{(j?[30,5,25,20]:[30,5,-10,20]).forEach((v,i)=>$(ids[i]).value=v);update()});
 ids.slice(0,4).forEach(k=>$(k).oninput=()=>qa('#infoPreset button').forEach(x=>{x.classList.remove('on');x.setAttribute('aria-pressed','false')}))
}
function coinLab(){
 put('demo',`<div class="panel"><div class="ph row"><h3>相同本金，相同概率</h3><button id="reseed" class="btn">换一批人</button></div><div class="ctls">${ctl('players','人数',10000,1000,30000,' 人',1000)}${ctl('rounds','投资期数',20,2,60,' 期',2)}${ctl('swing','每次等幅涨跌',20,5,50,'%',5)}${ctl('seed','随机种子',36,1,9999,'')}</div><div id="coinout"></div></div>`+
 block('冠军的能力可以从这次成绩中推出吗？','<p>所有人都用一元本金，每期用全部财富进行一次独立的等概率涨跌。每期的期望财富倍数为 1，t 期后总体期望依然是一元。若涨跌幅为 v、正好赢 j 次，财富等于 (1+v)ʲ × (1−v)ᵗ⁻ʲ。</p><p>这组模拟里没有能力差异。有限样本也可能出现惊人的冠军。真实市场存在共同波动，不能把这里的概率当作现实基金经理的运气比例。</p>'));
 const update=connect(['players','rounds','swing','seed'],(n,t,v,seed)=>{
 let a=luck(n,t,v,seed),mx=Math.max(...a.count,...a.theory.map(z=>z*n)),w=544/(t+1);
 let bars=a.count.map((c,i)=>`<rect x="${24+i*w}" y="${180-155*c/mx}" width="${w*.82}" height="${155*c/mx}" fill="${a.scale[i]<1?'#ae6446':'#087d69'}"><title>赢 ${i} 次，${c} 人，终值 ${num(a.scale[i],4)}</title></rect>`).join('');
 let line=a.theory.map((p,i)=>`${24+(i+.41)*w},${180-155*p*n/mx}`).join(' ');
 put('coinout',stats(['模拟人均财富',num(a.avg,3),'元'],['中位数（下中位）',num(a.median,3),'元'],['冠军财富',num(a.rich),'元'])+
 `<div class="pad"><p>本金亏损的有 <b>${integer(a.measured)} 人</b>，占 ${num(100*a.measured/n)}%。二项分布给出的精确亏损概率为 ${num(100*a.loss)}%。</p>
 <svg viewBox="0 0 590 220" width="100%" role="img" aria-label="按盈利次数统计人数，折线表示理论期望人数"><path d="M24 180H568" stroke="#ddd"/>${bars}<polyline points="${line}" fill="none" stroke="#213657" stroke-width="2" stroke-dasharray="4 3"/><g font-size="15" fill="#465c62"><text x="24" y="206">0 胜</text><text x="293" text-anchor="middle" y="206">${t/2} 胜</text><text x="566" text-anchor="end" y="206">${t} 胜</text></g></svg>
 <p class="note">棕色为终值低于本金，绿色为其余。虚线为理论期望人数。相同种子和参数可复现同一结果。</p></div>`)
 });$('reseed').onclick=()=>{$('seed').value=(+$('seed').value+2827)%9999+1;update()}
}


const avg=arr=>arr.reduce((p,v)=>p+v,0)/arr.length;
const barrows=(arr,max,mirror=true)=>arr.map(([label,x])=>{
 let width=Math.abs(x)/max*(mirror?50:100),l=(mirror?50:0)-(x<0?width:0);
 return `<div class="bar"><span>${label}</span><div class="${mirror?'':'whole'}"><i class="${x<0?'minus':''}" style="left:${l}%;width:${width}%"></i></div><b>${mirror?sign(x):num(x)}</b></div>`
}).join('');
function historyPage(k){
 let D=DB.history, rows=DB.oracle.rows;
 const title=(t,d)=>articleHeader('A 股实证　/　'+histories[k],t,d,'<span class="badge open">历史统计</span>');
 const source='<p class="note">按<a href="'+repo+'">《A股疆域图》数据快照</a>复算。源码包的 research 目录提供复算程序。历史比较未扣税费，不保证可成交或未来表现。</p>';
 if(k==='profit'){
 const mean=k=>avg(rows.map(x=>x[k])),count=k=>rows.reduce((s,x)=>s+x[k],0);
 put('main',title('如果提前知道明年的利润会不会增加？','假设每年末都提前知道每家公司下一年的归母净利润是否上升。等权买入所有利润上升的公司，持有一年，与有完整利润记录的全体公司等权组合比较。')+
 `<div class="panel">${stats(['利润上升组',num(mean('oracle'))+'%'],['同样本全部',num(mean('base'))+'%'],['平均收益差',sign(mean('diff')),'个百分点','pos'])}<div class="pad"><h3>每年都跑赢对照，仍有 ${rows.filter(r=>r.oracle<0).length} 年亏钱</h3><p class="note">横轴为所选组的收益率（%）或两组收益率之差（百分点）。左侧年份为买入年末。</p>${seg('oraclePick',['利润上升组','同样本全部','收益差 · 百分点'])}<div id="orBars"></div></div></div>`+
 block('没有财报的公司会改变结论吗？',`<p>一共 ${integer(count('eligible'))} 个公司年，其中 ${integer(count('n'))} 个能比较两年利润，${integer(count('up'))} 个利润上升。把缺失的 ${integer(count('missing'))} 个标签全部放回，允许每个独立判断为上升或未上升。</p><p>固定已观察到的收益，对每年所有补法取上下界。相对含未知标签的全体股票，年度收益差的等权平均被约束在 <b>${sign(mean('low'))} 至 ${sign(mean('high'))} 个百分点</b>。即使逐年挑最不利的补法，本样本中相对差仍为正。</p>
 ${table(['买入年末','可比较','利润上升','缺失','上升组 %','对照 %','差值','补齐下界','补齐上界'],rows.map(x=>[x.year,x.n,x.up,x.missing,num(x.oracle),num(x.base),sign(x.diff),sign(x.low),sign(x.high)]))}
 <p class="note">各年等权，差值按未取整的收益计算。最后两列改用包含缺失标签的全池为基准，单位是百分点。排序未知者收益后，依次取收益最低或最高的 k 只加入，比较所有 k 即可。</p>`)+
 `<p class="limit"><b>回顾性实验</b>比较次年和当年财报，亏损收窄也算上升。年末通常连当年全年财报也未披露。退市沿用最后价格，利润编码相同时视为未上升。补法不强制跨年报表一致。这项结果只衡量指定规则，不能直接当作可执行策略、公允信息价格或因果效应。</p>`+routeCard('I04')+routeCard('I06')+source+foot);
 const paint=i=>put('orBars',barrows(rows.map(r=>[r.year,r[['oracle','base','diff'][i]]]),i===2?25:100));bindSeg('oraclePick',paint);paint(0)
 }else if(k==='pairs'){
 put('main',title('两年间，调仓一次值多少？','从 2013 至 2023 年每个年末出发，各持有两年。将同一个股票池里所有两股组合等权买入，期中调回等权一次，对照组始终持有不动。')+
 `<div class="panel"><div class="ph row">${seg('pool',['两时点合格','仅起点合格','终点仍在图'])}</div><div id="pairRows"></div></div>`+
 `<p class="limit"><b>别把组合数当作独立样本</b>不同配对共享同一家公司，11 个窗口也大量重叠。主口径在建仓时不知道下一年谁能交易。以含分红年末复权价计算，按库内精度比较，平局计入分母。五股均差按 R07 精确换算。</p>`+
 routeCard('R07')+routeCard('R08')+source+foot);
 function populate(i){
 let r=D.windows[i],pairs=r.reduce((s,x)=>s+x.pairs,0),wins=r.reduce((s,x)=>s+x.win,0);
 put('pairRows',`<div class="pad">${['建仓和调仓两个年末都在参照名单，最后一年离开地图时取最后价格。','只要求建仓时合格，期中已退出者沿用最后价格，假定能按此估值调仓。','在前后两次均合格的基础上，再要求第二年末仍在图，刻意测试存续偏差。'][i]}</div>`+
 stats(['两股严格胜出',num(100*wins/pairs)+'%'],['两股平均差',sign(avg(r.map(x=>x.d2)),3),'百分点'],['五股平均差',sign(avg(r.map(x=>x.d5)),3),'百分点'])+`<div class="pad"><p class="note">总计 ${integer(pairs)} 个配对窗口，胜 ${integer(wins)} 次。胜率按配对数加权，差额为各窗口等权的两年累计收益差。下图为两股平均差。</p>${barrows(r.map(x=>[x.year+' 起',x.d2]),3)}
 ${table(['年末区间','股票数','组合数','两股胜率','两股均差','五股均差'],r.map(x=>[x.year+'–'+(x.year+2),integer(x.n),integer(x.pairs),num(x.win/x.pairs*100)+'%',sign(x.d2,3),sign(x.d5,3)]))}</div>`)
 } bindSeg('pool',populate);populate(0)
 }else if(k==='peak'){
 let p=D.peak;
 put('main',title('创新高的时候，能知道它已经见顶吗？','从 2002 年 1 月起追踪 30 个行业。要求当月份额达到 3%，且此后还有 24 个月的完整记录。将观察月的份额设为 100。')+
 `<div class="panel">${stats([p.n+' 个事后最高点',num(p.mean)],['每次新高等权',num(p.average)],['各行业先平均再等权',num(p.equal)])}<div class="pad"><p>从 2002 年 2 月起，${p.sectorCount} 个行业出现 ${p.eventCount} 次严格新高。两年后仍然扩大的有 ${p.up} 次，份额相对起点的中位数为 ${num(p.median)}。</p><h3>白酒的 14 次新高</h3><p class="note">各次创新高后的两年相对份额变化，单位为 %。左缩右扩。</p>${barrows(['2018-05','2018-06','2019-03','2019-04','2019-06','2019-08','2020-05','2020-06','2020-07','2020-08','2020-10','2020-12','2021-01','2021-05'].map((n,i)=>[n,p.liquor[i]-100]),80)}</div></div>`+
 `<p>事后选最高点，两年后的份额按定义不会更大。若站在当天，能观察到的是创下截至当时的新高。后者没有使用未来月份来选时点，但仍沿用今天整理的历史分类与股本。</p><p class="limit">样本成分和权重同时改变，事件窗口重叠。行业市值份额还受新增上市、退市、股本和行业归属变化影响，不能当作行业投资回报。</p>`+routeCard('I05')+source+foot)
 }else{
 let s=D.sea;
 put('main',title('未来的数据能改变过去的决定吗？','保持 2021 年 7 月已经知道的行情和分位不变，只改变当时尚未公布的全年 GDP。检查《看数》一月 A1 规则会不会改变。')+
 `<div class="panel"><div class="pad">${ctl('gdpShift','假设全年 GDP 相对仓库值变化',0.2,-2,2,'%',0.05)}</div><div id="gdpOut"></div></div>
 <p>库中计算分母是上年 GDP 的 5/12 加当年全年 GDP 的 7/12。当前月市值为 ${num(s.cap,1)} 亿元，水位先保留一位小数，再用 80% 作为阈值。</p><p>一个只使用当时信息的确定性策略，在两段当时可知信息完全相同的历史上，应该给出相同决定。这里的对照构成一条反例。更严谨的复测需要以实际公布日为界，保存各期可取得的历史版本。</p>
 <p class="limit">本例刻意选择了接近阈值的月份。改动是构造情景，不代表实际 GDP 修订，也不能判断前视偏差对收益的方向或大小。</p>
 <p><a href="https://www.stats.gov.cn/sj/zxfb/202302/t20230203_1901345.html">国家统计局 · 2021 年全年 GDP 初步核算</a></p>`+source+foot);
 connect(['gdpShift'],z=>{
 const level=s.cap*1200/(5*s.g0+7*s.g1*(1+z/100)),w=+level.toFixed(1),diff=w<80?s.buy+s.hold:0;
 put('gdpOut',stats(['原水位',num(s.before,1)+'%'],['假设水位',num(w,1)+'%'],['信号改变',integer(diff),'家'])+`<div class="pad"><p>未取整时水位为 ${num(level,5)}%，${w<80?'低于':'达到或超过'} 80%。下表为原策略的规则输出。</p>`+table(['四项分位平均分','公司数','原信号','假设信号'],[['≤ 45',s.buy,'不动',w<80?'买入':'不动'],['＞ 45 且 ≤ 65',s.hold,'卖出',w<80?'不动':'卖出'],['＞ 65',s.sell,'卖出','卖出']])+'<p class="note">按上市满一年、当日有交易等条件取参照股。换手、市值、波动和近三月涨幅等权，缺值补 50。</p></div>')
 })
 }
}
function verification(){
 const total=items.reduce((s,t)=>s+t.cases.length,0);
 put('main',articleHeader('方法与复算','验证记录','逐条查看命题的形式化范围、前提组合和原始判定。解压源码包可独立执行全部检查。')+
 `<div class="panel">${stats(...['yes','no','open'].map(k=>[stateText[k],items.filter(t=>t.expected===k).length,'条']))}<div class="pad"><p>${items.length} 条命题，共 ${total} 组前提。每组分别检查结论及其否定，共 ${2*total} 次可满足性判定，另取成立例与反例。</p></div></div>`+
 block('怎么读结果','<p>证成表示反面不可能，证否表示正面不可能，未决表示两边都能举例。若两边都不可能，就报告前提冲突。极小前提组只相对于固定模型与本条可选前提，去掉其中任一项就不能维持原判定。</p><p>求解器核对实数公式。自然语言和公式是否相符，还需读者审查。部分题把计数或交换论证放在正文中，只将关键代数步骤交给 Z3。历史统计和随机模拟均单列。</p>')+
 `<div class="actions"><button class="green" onclick="$('get').click()">下载复核材料</button><button class="btn" onclick="window.print()">打印记录</button></div>`+
 table(['编号','待审命题','原判定','组合数','机验范围'],items.map(t=>[t.id,`<a href="#${t.id}">${esc(t.title)}</a>`,tag(t.expected),t.cases.length,t.scope]))+
 block('复核次序','<pre>python3 proof/verify.py\npython3 tests/check.py\nnode tests/math.cjs\npython3 tools/build.py</pre><p class="note">需要 Python 3.10+、Z3 或 libz3 和 Node.js。A 股复算另需 <a href="'+repo+'">固定版本的数据仓库</a>，原始行情和报表没有随包分发。网页使用离线验证快照。</p>')+foot)
}
function render(){
 const path=location.hash.slice(1);
 id=book[path]?.id||((Object.keys(labs).map(x=>'lab-'+x).concat(Object.keys(histories).map(x=>'hist-'+x),['check'])).includes(path)?path:'R01');
 mode=book[id]?'book':id.split('-')[0];let k=id.split('-')[1];
 qa('nav a').forEach(a=>a.classList.toggle('on',a.dataset.tab===mode));
 drawer(false);sidebar();
 if(mode==='book')claim(book[id]);
 if(mode==='hist')historyPage(k);
 if(mode==='check')verification();
 if(mode==='lab'){
 const texts={order:'只限定两只股票的涨跌方向或相对强弱，看看能推出哪些结论。期初各持一半，中途只恢复等权一次，不计成本。',pair:'改变涨跌幅、目标仓位和交易损耗。两条线表示各自的价格路径，终值比较从同一笔钱开始的两种策略。',rank:'给定股票数量、入选名额与排错的股票对数，寻找最坏情况下还可以保住的真实前列名额。',coin:'让每人独立参加多轮公平试验，比较冠军、中位数与理论期望。',info:'在两种状态下分别写出两个行动的收益。比较不看信号时的最优选择，和提前看清状态之后的最优选择。'};
 const refs={order:['R01','R04'],pair:['R01','R05'],rank:['C01','C02','C03'],coin:['L02','L03','L04'],info:['I01','I02','I03']};
 put('main',articleHeader('推演实验',labs[k],texts[k],`<span class="badge">${k==='coin'?'随机模拟':k==='order'?'弱序枚举':'模型计算'}</span>`)+`<div id="demo"></div>`+block('相关命题',refs[k].map(c=>routeCard(c)).join(''))+foot);
 ({order:orderLab,pair:()=>pairLab(0,0,true),rank:rankLab,coin:coinLab,info:infoLab})[k]();
 }
 document.title=$('main').querySelector('h1').textContent+' · 投资定理';
 window.scrollTo(0,0)
}
window.addEventListener('hashchange',render);render();

