'use strict';
(()=>{
const $=s=>document.querySelector(s), notice=$('#notice'), login=$('#login')
let data=[],filter=-1
login.onclick=()=>location.assign('https://cliff1o-roadmap.lck97558.workers.dev/login')
function el(p,tag,text='',cls=''){
 const node=document.createElement(tag);node.textContent=text;node.className=cls;p.append(node);return node
}
function btn(p,text,fn,cls=''){const b=el(p,'button',text,cls);b.onclick=fn;return b}
const states={pending:'Pending',dev:'In Development',review:'In Review',blocked:'Blocked',completed:'Completed'}
function kids(o){return o.tasks||o.subtasks||[]}
function autoDev(o){const a=kids(o);return !o.done&&a.some(c=>c.done||stateOf(c)==='dev')}
function normalize(o){
 const a=kids(o)
 if(!a.length)return
 a.forEach(normalize)
 const was=o.done
 o.done=a.every(c=>c.done)
 if(was||o.done)delete o.state
}
function refreshTree(){data.forEach(g=>g.steps.forEach(normalize))}
function stateOf(o){return o.done?'completed':autoDev(o)?'dev':Object.hasOwn(states,o.state)&&o.state!=='completed'?o.state:'pending'}

function pick(items=[]){return ['dev','review','pending','blocked'].map(k=>items.find(o=>stateOf(o)===k)).find(Boolean)}
function badge(p,o,m){
 const k=stateOf(o)
 el(p,'span',states[k],'state '+k)
}

function mark(p,obj,m,next){
 const cls='dot '+(obj.done?'done':next?'next':'')
 const label=obj.done?'✓':''
 el(p,'span',label,cls)
}
function count(arr){return arr.filter(x=>x.done).length}
function pathOf(t){return t?[t.name,...pathOf(pick(t.subtasks))]:[]}
function render(){
 refreshTree()
 const tabs=$('#tabs'),projects=$('#projects');tabs.replaceChildren();projects.replaceChildren()
 $('#stats').textContent=data.length+' 個項目'
 ;['全部',...data.map(g=>g.name)].forEach((n,i)=>btn(tabs,n,()=>{filter=i-1;render()},filter===i-1?'active':''))
 data.forEach((g,i)=>{
 if(filter!==-1&&filter!==i)return
 const a=el(projects,'article'),h=el(a,'header','','row'),tasks=g.steps.flatMap(m=>m.tasks),next=pick(g.steps)
 el(h,'h2',g.name);el(h,'small',count(g.steps)+' / '+g.steps.length+' Milestones')
 const progress=el(h,'progress','','push');progress.max=tasks.length||1;progress.value=count(tasks)
 el(h,'small',count(tasks)+' / '+tasks.length+' Tasks')
 const board=el(a,'div','','board')
 if(!g.steps.length)return el(board,'small','暫未公開里程碑')
 const first=pick(next?.tasks)
 el(board,'aside',next?'下一步　'+next.name+(first?'　›　'+pathOf(first).join('　›　'):''):'✓ 全部完成')
 g.steps.forEach(m=>{
 const graph=viewport(board,m),left=el(graph,'section'),row=el(left,'div','','row')
 el(left,'span','Milestone','label');mark(row,m,null,m===next);el(row,'b',m.name,'name');if(m.brief){const p=el(left,'p',m.brief);p.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px;margin:10px 0 0;line-height:1.6'}badge(left,m,null)
 el(left,'small',count(m.tasks)+' / '+m.tasks.length+' Tasks')
 if(m.tasks.length){const list=el(graph,'div','','fork');m.tasks.forEach(t=>branch(list,t,m,t===first))}
 if(m.tasks.length)graph.append(document.createElementNS('http://www.w3.org/2000/svg','svg'))
 })
 })
 draw()
}
const collapsed=new Set(),storageKey='roadmap.fold.v1'
try{for(const id of JSON.parse(localStorage.getItem(storageKey)||'[]'))collapsed.add(id)}catch{}
function remember(t,closed){
 if(closed)collapsed.add(t.id);else collapsed.delete(t.id)
 try{localStorage.setItem(storageKey,JSON.stringify([...collapsed]))}catch{}
}
function branch(list,t,m,active){

 const tree=el(list,'div','','tree'),card=el(tree,'div','','node'),title=el(card,'div','','row')
 mark(title,t,m,active);el(title,'b',t.name,'name')
 const subs=t.subtasks||[],group={parent:t,owner:m,tasks:subs}
 if(t.brief){const desc=el(card,'p',t.brief);desc.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;font-size:14px;margin:10px 0 0;line-height:1.6'}
 const meta=el(card,'div','','row')
 if(active)el(meta,'small','下一步','focus')
 if(subs.length)el(meta,'small',count(subs)+' / '+subs.length+' 子任務')
 badge(meta,t,m)
 
 if(subs.length){
 const toggle=btn(title,'',()=>{
 const before=toggle.getBoundingClientRect(),board=tree.closest('.viewport')
 remember(t,!collapsed.has(t.id))
 display()
 draw()
 const after=toggle.getBoundingClientRect()
 board.scrollLeft+=after.left-before.left
 board.scrollTop+=after.top-before.top
 },'mini')
 toggle.style.cssText='color:#0969da;background:#f6f8fa;white-space:nowrap;font-size:12px;padding:3px 7px'
 function display(){
 const closed=collapsed.has(t.id)
 toggle.textContent=closed?'▸ 展開':'▾ 收起'
 toggle.setAttribute('aria-expanded',String(!closed))
 toggle.setAttribute('aria-label',(closed?'展開':'收起')+t.name+'嘅子任務')
 if(closed){if(tree.lastElementChild!==card)tree.lastElementChild.remove();return}
 const fork=el(tree,'div','','fork')
 for(const child of subs)branch(fork,child,group,active&&child===pick(subs))
 }
 display()
 }
}
const views=new Map()
function viewport(board,m){
 const bar=el(board,'div','','tools row')
 const view=el(board,'div','','viewport'),stage=el(view,'div','','canvas'),graph=el(stage,'div','','graph')
 view.tabIndex=0;view.setAttribute('aria-label',m.name+' 任務圖')
 const storage='roadmap.camera.v1.'+m.id
 let previous
 try{const o=JSON.parse(localStorage.getItem(storage));if(o&&o.z>=.05&&o.z<=2.5&&[o.z,o.x,o.y].every(Number.isFinite))previous=o}catch{}
 const state=views.get(m.id)||previous||{z:1,x:0,y:0}
 function persist(){if(view.isConnected)try{localStorage.setItem(storage,JSON.stringify(state))}catch{}}
 views.set(m.id,state)
 let pad=0,drag=null
 function move(x,y=0){
 view.scrollLeft=Math.max(0,Math.min(view.scrollWidth-view.clientWidth,pad+x))
 view.scrollTop=Math.max(0,y)
 state.x=view.scrollLeft-pad;state.y=view.scrollTop;persist();persist()
 }
 function layout(){
 pad=Math.round(view.clientWidth*.55)
 const w=graph.offsetWidth*state.z,h=graph.offsetHeight*state.z
 stage.style.width=Math.ceil(Math.max(view.clientWidth,w)+2*pad)+'px'
 stage.style.height=Math.ceil(h)+'px'
 graph.style.left=pad+'px';graph.style.transform='scale('+state.z+')'
 readout.textContent=Math.round(state.z*100)+'%'
 move(state.x,state.y)
 }
 function zoom(z,x=view.clientWidth/2,y=view.clientHeight/2){
 z=Math.max(.25,Math.min(2.5,z))
 const ratio=z/state.z
 state.x=(view.scrollLeft-pad+x)*ratio-x;state.y=(view.scrollTop+y)*ratio-y
 state.z=z;layout()
 }
 function tool(label,desc,fn){
 const b=btn(bar,label,fn);b.title=desc;b.setAttribute('aria-label',desc);return b
 }
 tool('←','向左移',()=>move(state.x-view.clientWidth*.45,state.y))
 tool('→','向右移',()=>move(state.x+view.clientWidth*.45,state.y))
 tool('−','縮細',()=>zoom(state.z/1.2))
 const readout=el(bar,'b','100%')
 tool('＋','放大',()=>zoom(state.z*1.2))
 tool('全圖','顯示全圖',()=>{state.z=Math.max(.05,Math.min(1,(view.clientWidth-4)/graph.offsetWidth,(innerHeight*.68)/graph.offsetHeight));state.x=state.y=0;layout()})
 tool('重設','重設',()=>{state.z=1;state.x=state.y=0;layout()})
 el(bar,'small','按住拖移 · 滾輪縮放')
 view.onscroll=()=>{state.x=view.scrollLeft-pad;state.y=view.scrollTop;persist();persist()}
 const control=e=>e.target.closest('button,select,input,textarea,a,option')
 view.addEventListener('wheel',e=>{
 if(control(e)||!e.deltaY||e.ctrlKey||e.metaKey||e.shiftKey)return
 e.preventDefault()
 const r=view.getBoundingClientRect()
 zoom(state.z*Math.exp(-Math.sign(e.deltaY)*Math.min(.24,Math.abs(e.deltaY)*(e.deltaMode?.06:.002))),e.clientX-r.left,e.clientY-r.top)
 },{passive:false})
 view.onpointerdown=e=>{
 if(e.button!==0||control(e)||e.pointerType==='touch')return
 const r=view.getBoundingClientRect()
 if(e.clientX-r.left>=view.clientWidth||e.clientY-r.top>=view.clientHeight)return
 drag={id:e.pointerId,x:e.clientX+view.scrollLeft-pad,y:e.clientY+view.scrollTop}
 view.setPointerCapture(e.pointerId);view.classList.add('moving');e.preventDefault()
 }
 view.onpointermove=e=>{if(drag?.id===e.pointerId)move(drag.x-e.clientX,drag.y-e.clientY)}
 view.onlostpointercapture=view.onpointercancel=view.onpointerup=()=>{drag=null;view.classList.remove('moving')}
 view.layout=layout
 return graph
}

function draw(){
 for(const view of document.querySelectorAll('.viewport'))view.layout()

 for(const svg of document.querySelectorAll('.graph svg')){
 const g=svg.parentElement,base=g.getBoundingClientRect()
 svg.setAttribute('viewBox','0 0 '+base.width+' '+base.height);svg.replaceChildren()
 function shape(tag,props){
 const e=document.createElementNS(svg.namespaceURI,tag)
 for(const [k,v] of Object.entries(props))e.setAttribute(k,v)
 svg.append(e)
 }
 for(const fork of g.querySelectorAll('.fork')){
 const from=fork.previousElementSibling.getBoundingClientRect(),x=from.right-base.left,y=from.top-base.top+from.height/2
 for(const child of fork.children){
 const to=child.firstElementChild.getBoundingClientRect(),a=to.left-base.left,b=to.top-base.top+to.height/2,k=(x+a)/2
 shape('path',{d:'M'+x+' '+y+' C'+k+' '+y+' '+k+' '+y+' '+k+' '+(y+b)/2+' S'+k+' '+b+' '+a+' '+b,stroke:'#becbda','stroke-width':2.5,fill:'none'})
 }
 }
 for(const n of g.querySelectorAll('.node,section')){
 const r=n.getBoundingClientRect()
 for(const cx of [n.matches('.node')?r.left:null,n.nextElementSibling?.matches('.fork')?r.right:null]){
 if(cx!==null)shape('circle',{cx:cx-base.left,cy:r.top-base.top+r.height/2,r:5.5,fill:'#59636e',stroke:'white','stroke-width':2})
 }
 }
 }
}
window.addEventListener('resize',draw)

fetch('roadmap.json?v=nested1',{cache:'no-store'}).then(r=>r.json()).then(v=>{data=v;render();notice.textContent=''}).catch(()=>notice.textContent='載入失敗，請重新整理')
})()
