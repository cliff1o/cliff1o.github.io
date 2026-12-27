'use strict';
(()=>{
const $=s=>document.querySelector(s), dialog=$('dialog'), notice=$('#notice'), login=$('#login')
let data=[],token='',sha='',filter=-1,busy=false
const root='https://api.github.com',repo='/repos/cliff1o/cliff1o.github.io',file=repo+'/contents/roadmap.json'
async function api(path,key,body){
 const r=await fetch(root+path,{redirect:'error',cache:'no-store',credentials:'omit',headers:{Authorization:'Bearer '+key},...(body?{method:'PUT',body:JSON.stringify(body)}:{})})
 if(!r.ok)throw Error([409,422].includes(r.status)?'版本有變，請重新整理再登入。':'GitHub '+r.status+'，請檢查權杖、有效期同 Contents 權限。')
 return r.json()
}
const encode=value=>btoa(Array.from(new TextEncoder().encode(JSON.stringify(value,null,2)+'\n'),n=>String.fromCharCode(n)).join(''))
login.onclick=()=>{if(token){token='';sha='';render();notice.textContent='已登出'}else dialog.showModal()}
$('form button').onclick=()=>dialog.close()
dialog.onclose=()=>{$('input').value='';$('#msg').textContent=''}
$('form').onsubmit=async e=>{
 e.preventDefault()
 const key=$('input').value.trim()
 if(!key.startsWith('github_pat_'))return $('#msg').textContent='請使用 Fine-grained token'
 $('input').value=''
 const submit=$('form .primary');submit.disabled=true
 try{
 if((await api('/user',key)).login!=='cliff1o')throw Error('只限 cliff1o')
 const current=await api(file+'?ref=main',key)
 if(!dialog.open)return
 data=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(current.content),c=>c.charCodeAt(0))))
 sha=current.sha;token=key;dialog.close();render();notice.textContent='管理模式 · 每次修改即時公開儲存'
 }catch(err){$('#msg').textContent=err.message}finally{submit.disabled=false}
}
async function change(fn){
 if(!token||busy)return
 const old=structuredClone(data)
 if(fn()===false)return
 busy=true;login.disabled=true;$('#projects').inert=true;$('#tabs').inert=true;notice.textContent='正在儲存…'
 try{
 const result=await api(file,token,{message:'Update public roadmap',branch:'main',sha,content:encode(data)})
 sha=result.content.sha;notice.textContent='已儲存到 GitHub · 公開頁會喺部署後更新'
 }catch(err){data=old;notice.textContent='未確認儲存，請重新整理檢查。'+err.message}
 finally{busy=false;login.disabled=false;$('#projects').inert=false;$('#tabs').inert=false;render()}
}
function el(p,tag,text='',cls=''){
 const node=document.createElement(tag);node.textContent=text;node.className=cls;p.append(node);return node
}
function btn(p,text,fn,cls=''){const b=el(p,'button',text,cls);b.onclick=fn;return b}
function edit(p,title,fn,cls=''){if(token)btn(p,title,()=>change(fn),cls)}
function ask(type,name=''){return prompt(type+' 名稱（公開）',name)?.trim().slice(0,200)}
function sync(m){m.done=m.tasks.length>0&&m.tasks.every(t=>t.done)}
function controls(p,obj,list,m){
 const type=m?'Task':'Milestone'
 edit(p,'修改',()=>{const name=ask(type,obj.name);if(!name||name===obj.name)return false;obj.name=name},'mini')
 edit(p,'刪除',()=>{if(!confirm('刪除「'+obj.name+'」'+(m?'':'同旗下所有 Task')+'？'))return false;list.splice(list.indexOf(obj),1);if(m)sync(m)},'danger mini')
}
function mark(p,obj,m,next){
 const cls='dot '+(obj.done?'done':next?'next':'')
 const label=obj.done?'✓':''
 if(!token)return el(p,'span',label,cls)
 const b=btn(p,label,()=>change(()=>{
 if(!m&&obj.tasks.length&&!confirm('將旗下 '+obj.tasks.length+' 個 Task 全部標記為'+(obj.done?'未完成':'完成')+'？'))return false
 obj.done=!obj.done
 if(m)sync(m);else obj.tasks.forEach(t=>t.done=obj.done)
 }),cls)
 b.setAttribute('aria-label',(obj.done?'重新開啟 ':'完成 ')+obj.name);b.setAttribute('aria-pressed',obj.done)
}
function count(arr){return arr.filter(x=>x.done).length}
function render(){
 login.textContent=token?'cliff1o · 登出':'GitHub 管理員登入'
 const tabs=$('#tabs'),projects=$('#projects');tabs.replaceChildren();projects.replaceChildren()
 $('#stats').textContent=data.length+' 個項目'
 ;['全部',...data.map(g=>g.name)].forEach((n,i)=>btn(tabs,n,()=>{filter=i-1;render()},filter===i-1?'active':''))
 data.forEach((g,i)=>{
 if(filter!==-1&&filter!==i)return
 const a=el(projects,'article'),h=el(a,'header','','row'),tasks=g.steps.flatMap(m=>m.tasks),next=g.steps.find(m=>!m.done)
 el(h,'h2',g.name);el(h,'small',count(g.steps)+' / '+g.steps.length+' Milestones')
 const progress=el(h,'progress','','push');progress.max=tasks.length||1;progress.value=count(tasks)
 el(h,'small',count(tasks)+' / '+tasks.length+' Tasks')
 edit(h,'＋ Milestone',()=>{const name=ask('Milestone');if(!name)return false;g.steps.push({name,done:false,tasks:[]})},'primary')
 const board=el(a,'div','','board')
 if(!g.steps.length)return el(board,'small',token?'按「＋ Milestone」開始規劃':'暫未公開里程碑')
 const first=next?.tasks.find(t=>!t.done)
 el(board,'aside',next?'下一步　'+next.name+(first?'　›　'+first.name:''):'✓ 全部完成')
 g.steps.forEach(m=>{
 const graph=el(board,'div','','graph'),left=el(graph,'section'),row=el(left,'div','','row')
 el(left,'span','Milestone','label');mark(row,m,null,m===next);el(row,'b',m.name,'name')
 el(left,'small',count(m.tasks)+' / '+m.tasks.length+' Tasks')
 if(token){
 const actions=el(left,'div','','row actions')
 edit(actions,'＋ Task',()=>{const name=ask('Task');if(!name)return false;m.tasks.push({name,done:false});sync(m)})
 controls(actions,m,g.steps)
 }
 const list=el(graph,'div','','list')
 m.tasks.forEach(t=>{
 const card=el(list,'div','','card row');mark(card,t,m,t===first);el(card,'b',t.name,'name')
 if(t===first)el(card,'small','下一步')
 controls(card,t,m.tasks,m)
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
login.disabled=true
fetch('roadmap.json',{cache:'no-store'}).then(r=>r.json()).then(v=>{data=v;render();notice.textContent=''}).catch(()=>notice.textContent='載入失敗，請重新整理').finally(()=>login.disabled=false)
})()
