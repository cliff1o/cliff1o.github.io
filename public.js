'use strict';
(()=>{
const $=s=>document.querySelector(s), notice=$('#notice'), login=$('#login')
let data=[],filter=-1
login.onclick=()=>location.assign('https://cliff1o-roadmap.lck97558.workers.dev/login')
function el(p,tag,text='',cls=''){
 const node=document.createElement(tag);node.textContent=text;node.className=cls;p.append(node);return node
}
function btn(p,text,fn,cls=''){const b=el(p,'button',text,cls);b.onclick=fn;return b}
function mark(p,obj,m,next){
 const cls='dot '+(obj.done?'done':next?'next':'')
 const label=obj.done?'✓':''
 el(p,'span',label,cls)
}
function count(arr){return arr.filter(x=>x.done).length}
function children(card,t,m,active){
 const subs=t.subtasks||[],group={parent:t,owner:m,tasks:subs}
 
 if(subs.length){
 const box=el(card,'div');box.style.cssText='width:100%;border-left:2px solid #d1d9e0;min-width:0;overflow-wrap:anywhere;padding:10px 0 0 14px'
 el(box,'small','子任務　'+count(subs)+' / '+subs.length)
 for(const s of subs){
 const line=el(box,'div','','row');line.style.marginTop='10px'
 mark(line,s,group,active&&s===subs.find(v=>!v.done));el(line,'span',s.name,'name');children(line,s,group,active&&s===subs.find(v=>!v.done))
 
 }
 }

 
}
function pathOf(t){return t?[t.name,...pathOf(t.subtasks?.find(s=>!s.done))]:[]}
function render(){
 const tabs=$('#tabs'),projects=$('#projects');tabs.replaceChildren();projects.replaceChildren()
 $('#stats').textContent=data.length+' 個項目'
 ;['全部',...data.map(g=>g.name)].forEach((n,i)=>btn(tabs,n,()=>{filter=i-1;render()},filter===i-1?'active':''))
 data.forEach((g,i)=>{
 if(filter!==-1&&filter!==i)return
 const a=el(projects,'article'),h=el(a,'header','','row'),tasks=g.steps.flatMap(m=>m.tasks),next=g.steps.find(m=>!m.done)
 el(h,'h2',g.name);el(h,'small',count(g.steps)+' / '+g.steps.length+' Milestones')
 const progress=el(h,'progress','','push');progress.max=tasks.length||1;progress.value=count(tasks)
 el(h,'small',count(tasks)+' / '+tasks.length+' Tasks')
 const board=el(a,'div','','board')
 if(!g.steps.length)return el(board,'small','暫未公開里程碑')
 const first=next?.tasks.find(t=>!t.done)
 el(board,'aside',next?'下一步　'+next.name+(first?'　›　'+pathOf(first).join('　›　'):''):'✓ 全部完成')
 g.steps.forEach(m=>{
 const graph=el(board,'div','','graph'),left=el(graph,'section'),row=el(left,'div','','row')
 el(left,'span','Milestone','label');mark(row,m,null,m===next);el(row,'b',m.name,'name')
 el(left,'small',count(m.tasks)+' / '+m.tasks.length+' Tasks')
 const list=el(graph,'div','','list')
 m.tasks.forEach(t=>{
 const card=el(list,'div','','card row');mark(card,t,m,t===first);el(card,'b',t.name,'name')
 if(t===first)el(card,'small','下一步')
 children(card,t,m,t===first)
 })
 if(m.tasks.length)graph.append(document.createElementNS('http://www.w3.org/2000/svg','svg'))
 })
 })
 draw()
}
function draw(){
 document.querySelectorAll('.graph svg').forEach(svg=>{
 const g=svg.parentElement,l=g.querySelector('section'),x=l.offsetWidth,y=l.offsetTop+l.offsetHeight/2
 svg.replaceChildren()
 for(const c of g.querySelectorAll('.card')){
 const a=c.offsetLeft,b=c.offsetTop+c.offsetHeight/2,k=(x+a)/2
 for(const [tag,attrs] of [['path',{d:'M'+x+' '+y+' C'+k+' '+y+' '+k+' '+y+' '+k+' '+((b+y)/2)+' S'+k+' '+b+' '+a+' '+b,stroke:'#c9d3de',fill:'none'}],['circle',{cx:a,cy:b}],['circle',{cx:x,cy:y}]]){
 const e=document.createElementNS(svg.namespaceURI,tag)
 Object.entries({fill:'#59636e',stroke:'white','stroke-width':3,r:6,...attrs}).forEach(([n,v])=>e.setAttribute(n,v));svg.append(e)
 }
 }
 })
}
window.addEventListener('resize',draw)

fetch('roadmap.json?v=nested1',{cache:'no-store'}).then(r=>r.json()).then(v=>{data=v;render();notice.textContent=''}).catch(()=>notice.textContent='載入失敗，請重新整理')
})()
