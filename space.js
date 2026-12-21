(()=>{
const portal=document.body.dataset.portal==='crew'
const dash=document.querySelector('#dashboard'),endpoint='/api/crew'

let data,token=0,busy=false
function el(root,tag,text,cls){
 const node=document.createElement(tag)
 if(cls)node.className=cls
 if(text!=null)node.textContent=text
 root.append(node);return node
}
function link(root,title,url){const a=el(root,'a',title,'btn');a.href=url;if(url.startsWith('/'))a.target='_top'}
function button(root,title,action){
 const b=el(root,'button',title,'btn');b.type='button';b.onclick=action;return b
}
const reactions=['❤️','😂','😮','🥹','👏']
let closePicker=()=>{}
function picker(trigger,selected,choose){
 const wasOpen=trigger.getAttribute('aria-expanded')==='true'
 closePicker()
 if(wasOpen)return
 const pop=el(document.body,'div',null,'moodPicker')
 pop.setAttribute('role','group');pop.setAttribute('aria-label','감정 선택')
 trigger.setAttribute('aria-expanded','true')
 for(const emoji of reactions){
  const b=button(pop,emoji,()=>{closePicker();choose(emoji)})
  b.setAttribute('aria-pressed',String(selected===emoji))
 }
 const events=new AbortController()
 function listen(target,name,fn){target?.addEventListener(name,fn,{capture:true,signal:events.signal})}
 closePicker=()=>{
  events.abort();pop.remove();trigger.setAttribute('aria-expanded','false');closePicker=()=>{}
 }
 function position(){
  const r=trigger.getBoundingClientRect(),v=window.visualViewport
  const x=v?.offsetLeft||0,y=v?.offsetTop||0,w=v?.width||innerWidth,h=v?.height||innerHeight
  if(!trigger.isConnected||r.bottom<y||r.top>y+h)return closePicker()
  pop.style.maxWidth=Math.max(1,w-16)+'px'
  const box=pop.getBoundingClientRect()
  pop.style.left=Math.max(x+8,Math.min(x+w-box.width-8,r.left+r.width/2-box.width/2))+'px'
  pop.style.top=Math.max(y+8,Math.min(y+h-box.height-8,r.top-y>=box.height+14?r.top-box.height-6:r.bottom+6))+'px'
 }
 function outside(e){if(!pop.contains(e.target)&&!trigger.contains(e.target))closePicker()}
 listen(document,'pointerdown',outside);listen(document,'click',outside);listen(document,'focusin',outside)
 listen(document,'keydown',e=>{if(e.key==='Escape'){closePicker();trigger.focus()}})
 listen(window,'hashchange',closePicker);listen(window,'resize',position)
 listen(window,'scroll',position);listen(window.visualViewport,'resize',position)
 listen(window.visualViewport,'scroll',position)
 position()
 if(trigger.matches(':focus-visible'))pop.firstChild.focus({preventScroll:true})
}
function form(root,title,action){
 const f=el(root,'form')
 f.onsubmit=e=>{e.preventDefault();action(Object.fromEntries(new FormData(f)))}
 const send=el(root,'button',title,'btn');send.type='submit';f.id='space-form';send.setAttribute('form',f.id)
 return f
}
function field(f,label,name,max,type='input'){
 const l=el(f,'label',label),i=el(l,type);i.name=name;i.maxLength=max;i.required=true;return i
}
function date(t){return new Date(t).toLocaleDateString('ko-KR')}
async function request(body){
 if(busy)return
 busy=true
 try{
 const r=await yeounFetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 const v=await r.json()
 if(!r.ok)throw Error(v.error||'다시 시도해 주세요.')
 if(body.action==='write'){
   sessionStorage.removeItem('board:'+data.account.login)
   if(v.id){location.hash='board/'+v.id;return}
 }
 if(body.action==='delete'&&location.hash.startsWith('#board/')){location.replace('#board');return}
 await refresh()
 }catch(e){alert(e.message)}finally{busy=false}
}
async function auth(body){
 const r=await yeounFetch('/api/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
 const v=await r.json().catch(()=>({error:'요청을 처리하지 못했어요. 다시 시도해 주세요.'}))
 if(!r.ok||v.error)throw Error(v.error||'다시 시도해 주세요.')
 return v
}
function loginForm(root,mode='login',notice=''){
 root.replaceChildren()
 if(portal)window.scrollTo(0,0)
 const owner=mode==='owner',signup=mode==='register',reset=mode==='reset',login=mode==='login'
 const heading=owner?'소유자 계정 설정':signup?'크루원 가입 신청':reset?'비밀번호 재설정':'크루원 로그인'
 const box=el(root,'div',null,'authbox')
 el(box,'small','YEOUN  /  CREW ONLY')
 el(box,'h3',heading)
 el(box,'p',owner?'사이트 소유자 전용이에요. 저장하면 기존 소유자 로그인 정보가 변경돼요.':signup?'채티명과 아이디를 운영진이 확인하고 승인하면 활동할 수 있어요. 채티에서 쓰는 비밀번호와 다르게 설정해 주세요.':reset?'운영진에게 본인 확인 후 받은 일회용 코드를 입력해 주세요. 발급 후 15분 동안 유효해요.':'여운 전용 아이디와 비밀번호로 로그인해 주세요.','muted')
 const f=el(box,'form')
 if(signup||owner){
 const select=el(el(f,'label','채티명'),'select');select.name='name';select.required=true
 select.add(new Option('내 채티명 선택',''))
 for(const name of data.names.sort((a,b)=>a.localeCompare(b,'ko')))select.add(new Option(name,name))
 }
 const id=field(f,'아이디','login',24)
 id.autocomplete='username';id.autocapitalize='none';id.spellcheck=false;id.placeholder='영문, 숫자, 밑줄 4~24자'
 if(reset)field(f,'일회용 코드','code',32).autocomplete='one-time-code'
 const password=field(f,reset?'새 비밀번호':'비밀번호','password',128)
 password.type='password';password.autocomplete=login?'current-password':'new-password'
 password.placeholder=login?'비밀번호 입력':'10자 이상 입력해 주세요'
 if(!login){
 const confirm=field(f,'비밀번호 확인','confirm',128)
 confirm.type='password';confirm.autocomplete='new-password'
 }
 const prefs=login?checks(f):null
 if(login){id.value=savedLogin();prefs.id.onchange=()=>{if(!prefs.id.checked)remember('')}}
 const result=el(f,'p',notice,'result');result.setAttribute('role','status')
 const submit=el(f,'button',owner?'소유자 계정 저장':signup?'가입 신청하기':reset?'비밀번호 변경':'로그인','btn')
 submit.type='submit'
 f.onsubmit=async e=>{
 e.preventDefault();submit.disabled=true;result.textContent='확인하고 있어요…'
 const body=Object.fromEntries(new FormData(f))
 try{
 await auth({...body,action:mode,keep:!!prefs?.keep.checked})
 if(login)remember(prefs.id.checked?body.login.trim().toLowerCase():'')
 if(login){await refresh()}
 else if(owner){sessionStorage.setItem('ownerCreated','1');location.hash='crew'}
 else loginForm(root,'login',signup?'신청이 접수됐어요. 승인 후 활동할 수 있어요.':'변경한 비밀번호로 로그인해 주세요.')
 }catch(err){result.textContent=err.message}finally{submit.disabled=false}
 }
 const bar=el(box,'div',null,'actions')
 if(login){
 button(bar,'가입 신청',()=>loginForm(root,'register'))
 button(bar,'비밀번호 재설정',()=>loginForm(root,'reset'))
 }else if(portal&&signup){
  el(bar,'span','이미 가입했나요?')
  button(bar,'로그인',()=>loginForm(root))
 }else if(!owner)button(bar,'로그인으로 돌아가기',()=>loginForm(root))
}
function apply(){
 const f=form(dash,data.owner?'내 활동명 연결':'가입 신청하기',v=>request({action:'apply',name:v.name}))
 const select=el(el(f,'label','내 활동명'),'select');select.name='name';select.required=true
 select.add(new Option('명단에서 선택해 주세요',''))
 for(const n of data.names.sort((a,b)=>a.localeCompare(b,'ko')))select.add(new Option(n,n))
 if(!data.owner)el(f,'p','채티명과 아이디를 운영진이 확인해요.','muted')
}
async function refresh(){
 stopComments()
 const t=++token
 dash.classList.remove('notebook');document.querySelector('#crew')?.classList.remove('profilePage');dash.textContent='불러오는 중…'
 try{
 const r=await yeounFetch(portal?endpoint+'?view=portal':location.hash.startsWith('#crew/admin')?endpoint+'?view=admin':endpoint+'?view=member',{cache:'no-store'});if(!r.ok)throw Error()
 const d=await r.json();if(t!==token)return
 data=d;render();window.updateBell?.()
 }catch{dash.textContent='정보를 불러오지 못했어요. ';button(dash,'다시 시도',refresh)}
}
const photos=new Map()
function portrait(root,id,name){
 const i=el(root,'img',null,'face')
 i.alt='';i.src='yeoun.png'
 if(id){
 if(!photos.has(id))photos.set(id,yeounFetch(endpoint+'?view=avatar&id='+encodeURIComponent(id),{cache:'no-store'}).then(async r=>{if(!r.ok)throw Error();return (await r.json()).src}).catch(()=>{photos.delete(id);return ''}))
 photos.get(id).then(src=>{if(src&&i.isConnected){i.src=src;i.classList.add('custom')}})
 }
 return i
}
function byline(root,id,name,when,profile){
 const row=el(root,'div',null,'byline')
 const who=profile?jump(row,'','#blog/author/'+profile,'crewPerson'):row
 portrait(who,id,name);el(who,'span',name);if(when)el(row,'small',stamp(when))
 return row
}
function photoSettings(p){
 const area=el(p,'div',null,'avatarEdit')
 const f=el(area,'input');f.type='file';f.accept='image/*';f.hidden=true
 const change=button(area,data.avatar?'사진 변경':'사진 올리기',()=>f.click())
 const remove=button(area,'기본 이미지로',async()=>{
 if(!confirm('프로필 사진을 지우고 기본 이미지로 바꿀까요?'))return
 remove.disabled=true
 try{await requestInfo({action:'avatar',src:''});await refresh()}catch(e){alert(e.message)}finally{remove.disabled=false}
 })
 remove.hidden=!data.avatar
 const status=el(p,'output');status.setAttribute('aria-live','polite')
 f.onchange=async()=>{
 const file=f.files[0];if(!file)return
 change.disabled=remove.disabled=true
 status.textContent='사진을 저장하고 있어요.'
 try{
 if(file.size>25000000||!file.type.startsWith('image/')||file.type.includes('svg'))throw Error('25MB 이하의 사진을 선택해 주세요.')
 const bitmap=await createImageBitmap(file).catch(()=>{throw Error('사진을 읽지 못했어요. JPG나 PNG로 다시 선택해 주세요.')})
 const size=Math.min(bitmap.width,bitmap.height)
 const c=document.createElement('canvas');c.width=c.height=320
 const ctx=c.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,320,320)
 ctx.drawImage(bitmap,(bitmap.width-size)/2,(bitmap.height-size)/2,size,size,0,0,320,320)
 bitmap.close()
 await requestInfo({action:'avatar',src:c.toDataURL('image/jpeg',.86)})
 await refresh()
 }catch(e){status.textContent=e.message}finally{change.disabled=remove.disabled=false;f.value=''}
 }
}


let stopComments=()=>{}
window.addEventListener('hashchange',()=>stopComments())
function board(){
 stopComments()
 const [,pid,cid]=location.hash.split('/')
 const key='board:'+data.account.login
 const posts=data.posts.filter(p=>p.category==='자유게시판')
 if(!pid){
 const head=el(dash,'div',null,'boardhead')
 el(head,'strong','전체 글 '+posts.length)
 const tools=el(head,'div',null,'actions')
 button(tools,'새로고침',refresh)
 const write=button(tools,'＋ 글쓰기',()=>{editor.hidden=!editor.hidden;write.textContent=editor.hidden?'＋ 글쓰기':'접기';if(!editor.hidden)title.focus()})
 const editor=el(dash,'div',null,'editor');editor.hidden=true
 byline(editor,data.avatar,data.account.name,null,data.account.id)
 const f=form(editor,'등록하기',v=>request({...v,category:'자유게시판',action:'write'}))
 const title=field(f,'제목','title',80);title.placeholder='제목을 입력해 주세요'
 const body=field(f,'내용','body',5000,'textarea');body.placeholder='크루원들과 나누고 싶은 이야기를 적어주세요.'
 const saved=JSON.parse(sessionStorage.getItem(key)||'{}')
 title.value=saved.title||'';body.value=saved.body||''
 f.oninput=()=>sessionStorage.setItem(key,JSON.stringify({title:title.value,body:body.value}))
 if(!posts.length)el(dash,'p','아직 올라온 글이 없어요. 첫 이야기를 남겨주세요.','empty')
 for(const p of posts){
  const line=el(dash,'article',null,'thread boardLine')
  const link=jump(line,p.title,'#board/'+p.id,'boardTitle')
  el(link,'small','댓글 '+p.replies,'count')
  byline(line,p.avatar,p.author,p.created,p.profile)
 }
 return
 }
 jump(dash,'← 목록','#board','boardBack')
 const p=posts.find(x=>x.id===Number(pid))
 if(!p){el(dash,'p','삭제되었거나 열람할 수 없는 글이에요.');return}
 const box=el(dash,'article',null,'thread boardDetail')
 el(box,'h3',p.title)
 byline(box,p.avatar,p.author,p.created,p.profile)
 const count=el(box,'small','댓글 '+p.replies,'count')
  const inner=el(box,'div',null,'inside')
  const bodyText=el(inner,'div',null,'boardText')
  for(const paragraph of p.body.split(/\n[ \t]*\n+/))el(bodyText,'p',paragraph,'content')
  if(data.staff||p.mine)button(inner,'글 삭제',()=>{if(confirm('이 글과 달린 댓글을 함께 삭제할까요?'))request({action:'delete',id:p.id})})
  const area=el(inner,'div',null,'conversation')
  const list=el(area,'div'),reply=el(area,'form'),input=el(reply,'textarea')
  const who=portrait(reply,data.avatar,data.account.name);reply.prepend(who);who.classList.add('composeFace');reply.classList.add('replyForm')
  input.placeholder='댓글을 남겨주세요';input.setAttribute('aria-label',p.title+' 댓글');input.maxLength=1000;input.required=true
  const bottom=el(reply,'div',null,'boardhead'),meter=el(bottom,'small','0 / 1,000')
  const send=el(bottom,'button','댓글 등록','btn');send.type='submit'
  const status=el(reply,'output');status.setAttribute('aria-live','polite')
  input.oninput=()=>{meter.textContent=input.value.length+' / 1,000'}
  let seq=0,parent=0,last='',pending=false,first=true
  const draft=key+':'+p.id
  const target=el(reply,'div',null,'actions');reply.prepend(target);target.classList.add('replyTarget')
  function choose(m,focus=true){
   parent=m?.id||0;sessionStorage.setItem(draft+':reply',String(parent));target.replaceChildren()
   if(m){el(target,'small',m.author+'님에게 답글');button(target,'취소',()=>choose())}
   send.textContent=parent?'답글 등록':'댓글 등록'
   if(focus)input.focus()
  }
  input.value=sessionStorage.getItem(draft)||'';input.oninput()
  input.addEventListener('input',()=>sessionStorage.setItem(draft,input.value))
  async function load(focusId=0,quiet=false){
   const n=++seq
   pending=true
   try{
    const r=await yeounFetch(endpoint+'?view=comments&post='+p.id,{cache:'no-store'})
    if(!r.ok)throw Error('댓글을 불러오지 못했어요. 다시 로그인해 주세요.')
    const {items,moods}=await r.json()
    if(n!==seq||!box.isConnected)return
    const signature=JSON.stringify([items,moods])
    if(quiet&&(last===signature||document.querySelector('.moodPicker')))return
    const wanted=focusId||(first?Number(cid):0)
    last=signature;first=false
    closePicker();list.replaceChildren()
    count.textContent='댓글 '+items.filter(m=>m.body).length
    function react(root,cid){
     const bar=el(root,'div',null,'moods')
     if(cid!==null){
      const selected=moods.find(x=>x.cid===cid&&x.mine)?.emoji
      const trigger=button(bar,'☺ 감정',()=>picker(trigger,selected,emoji=>change('react',p.id,{cid,emoji})))
      trigger.setAttribute('aria-expanded','false')
     }
     for(const emoji of reactions){
      const v=moods.find(x=>x.cid===cid&&x.emoji===emoji)
      if(cid!==null&&!v?.total)continue
      const btn=button(bar,emoji+(v?' '+v.total:''),()=>change('react',p.id,{cid,emoji}))
      btn.setAttribute('aria-pressed',String(!!v?.mine))
     }
     return bar
    }
    const restored=items.find(m=>m.body&&m.id==sessionStorage.getItem(draft+':reply'))
    if(restored&&!parent&&input.value)choose(restored,false)
    react(list,null)
    let anchor
    function draw(m){
     const item=el(list,'div',null,'comment'+(m.parent?' nested':'')),meta=el(item,'div',null,'boardhead')
     if(!m.body){el(meta,'small','삭제된 댓글입니다.');return}
     if(m.id===wanted)anchor=item
     item.classList.add('talk')
     const person=byline(meta,m.avatar,m.author,null,m.profile)
     item.append(person);meta.remove()
     el(item,'p',m.body)
     const tools=react(item,m.id);tools.classList.add('talkTools')
     tools.prepend(el(tools,'small',stamp(m.created)))
     if(!m.parent)button(tools,'답글',()=>choose(m))
     if(m.mine||data.staff)button(tools,'삭제',()=>{if(confirm('이 댓글을 삭제할까요?'))change('deleteComment',m.id)})
    }
    for(const m of items.filter(m=>!m.parent)){draw(m);items.filter(x=>x.parent===m.id).forEach(draw)}
    if(wanted&&!anchor)status.textContent='댓글을 찾을 수 없어요.'
    if(anchor)requestAnimationFrame(()=>anchor.scrollIntoView({block:'center'}))
   }catch{
    if(!quiet&&n===seq)status.textContent=focusId?'등록됐지만 목록을 불러오지 못했어요. 다시 열어 주세요.':'댓글을 불러오지 못했어요. 다시 열어 주세요.'
   }finally{if(n===seq)pending=false}
  }
  async function change(action,id,extra={}){
   if(send.disabled)return
   send.disabled=true;input.readOnly=true;status.textContent=action==='comment'?'등록 중…':''
   try{
    const r=await yeounFetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,id,parent,...extra,body:input.value})})
    const v=await r.json()
    if(!r.ok||!v.ok)throw Error(v.error||'다시 시도해 주세요.')
    if(action==='comment'){
     input.value='';sessionStorage.removeItem(draft);choose(null,false);input.blur();input.style.height='40px';input.oninput()
     status.textContent='댓글을 등록했어요.'
     setTimeout(()=>{if(status.textContent==='댓글을 등록했어요.')status.textContent=''},2200)
    }
    else if(action==='deleteComment')status.textContent='댓글을 삭제했어요.'
    await load(v.commentId)
   }catch(e){status.textContent=e instanceof TypeError||e instanceof SyntaxError?'연결을 확인한 뒤 다시 시도해 주세요.':e.message}finally{send.disabled=false;input.readOnly=false}
  }
  reply.onsubmit=e=>{
   e.preventDefault()
   if(input.value.trim())change('comment',p.id)
   else{status.textContent='댓글 내용을 입력해 주세요.';input.focus()}
  }
  send.addEventListener('pointerdown',e=>{if(document.activeElement===input)e.preventDefault()})
  window.crewDock(reply,box)
  load()
  const update=()=>{if(!document.hidden&&!pending&&!send.disabled&&box.isConnected)load(0,true)}
  const timer=setInterval(update,15000)
  document.addEventListener('visibilitychange',update)
  stopComments=()=>{clearInterval(timer);document.removeEventListener('visibilitychange',update);stopComments=()=>{}}
}
function stamp(t){return new Date(t).toLocaleString('ko-KR',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})}

function render(){
 dash.replaceChildren()
 if(portal){
  document.querySelector('#crew').classList.toggle('active',!!data.member)
  if(data.login){loginForm(dash,'register');return}
 }
 if(data.login){loginForm(dash,'login',sessionStorage.getItem('ownerCreated')?'소유자 계정을 저장했어요. 여운 아이디로 로그인해 주세요.':'');sessionStorage.removeItem('ownerCreated');return}
 const a=data.account
 const base=location.hash.split('/')[0]
 if(data.member&&!portal){
 const page=document.querySelector('#crew');page.classList.add('profilePage')
 if(base==='#board'){
 const links=el(dash,'div',null,'adminNav');jump(links,'← 마이페이지','#crew');el(links,'strong','자유게시판')
 board();return
 }
 notebook().catch(e=>{el(dash,'p',e.message||'내용을 불러오지 못했어요.')})
 return
 }
 const line=el(dash,'div',null,'actions')
 el(line,'strong',(a?.name||'여운')+'　·　'+(data.leader?'크루장 겸 운영장':data.owner?'사이트 소유자':data.staff?'운영진':data.member?'크루원':'가입 안내'))
 button(line,'로그아웃',logout)
 if(!data.member){
  if(a?.state==='pending'){el(dash,'h3','가입 승인을 기다리고 있어요.');button(dash,'승인 상태 확인',refresh);return}
  if(a)el(dash,'p',a.state==='rejected'?'신청이 반려됐어요. 활동명을 확인해 주세요.':'크루원 권한이 해제됐어요.')
  apply();return
 }
 if(portal){
  el(dash,'h3','크루원 게시판','boardtitle')
  board();return
 }
}
function savedLogin(){try{return localStorage.getItem('yeoun:remember-id')||''}catch{return ''}}
function remember(value){try{if(value)localStorage.setItem('yeoun:remember-id',value);else localStorage.removeItem('yeoun:remember-id')}catch{if(value)alert('브라우저에서 아이디 저장을 허용해 주세요.')}}
function checks(root,keep=false){
 const line=el(root,'div',null,'loginChoices')
 function check(label,yes){
 const l=el(line,'label'),i=el(l,'input');i.type='checkbox';i.checked=yes;el(l,'span',label);return i
 }
 return {id:check('아이디 기억하기',!!savedLogin()),keep:check('로그인 상태 유지',keep)}
}
async function logout(){
 try{await auth({action:'logout'});for(const key of Object.keys(sessionStorage))if(key.startsWith('yeoun:')||key.startsWith('board:'))sessionStorage.removeItem(key);location.reload()}catch(e){alert(e.message)}
}
function jump(p,text,href,cls='shelfLink'){
 const l=el(p,'a',text,cls);l.href=href;return l
}
function iconLink(p,title,url,kind){
 const a=jump(p,'',url,'miniIcon');a.setAttribute('aria-label',title);a.title=title
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
 svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('aria-hidden','true')
 const path=document.createElementNS(svg.namespaceURI,'path')
 path.setAttribute('d',kind==='bell'?'M10 21q2 2 4 0M4 18h16c-5-6 1-14-8-15-9 1-3 9-8 15Z':'M3 7h4m5 0h9M3 17h9m5 0h4M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M17 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0')
 svg.append(path);a.append(svg);return a
}
function settings(root,a){
 const group=label=>{const d=el(root,'details');el(d,'summary',label);return d}
 function edit(d,label,handler){
 const f=el(d,'form'),out=el(f,'output'),save=el(f,'button',label,'btn')
 save.type='submit'
 f.onsubmit=async e=>{e.preventDefault();if(save.disabled)return;save.disabled=true;out.textContent=''
 try{await handler(Object.fromEntries(new FormData(f)));out.textContent='저장했어요.';for(const i of f.querySelectorAll('[type=password]'))i.value=''}
 catch(err){out.textContent=err.message}finally{save.disabled=false}}
 return f
 }
 function row(f,label,name,type='text',value=''){
 const i=field(f,label,name,type==='password'?128:24);i.type=type;i.value=value
 if(type==='password')i.autocomplete=name==='current'?'current-password':'new-password'
 else i.autocomplete='username'
 f.insertBefore(i.parentElement,f.querySelector('output'))
 }
 const info=group('회원 정보 수정')
 photoSettings(info)
 const nick=edit(info,'닉네임 저장',async v=>{
   const result=await requestInfo({action:'nickname',nickname:v.nickname})
   a.name=result.name;ni.value=a.name;current.textContent='현재 닉네임 · '+a.name
   dash.querySelector('.myIdentity strong').textContent=a.name
   dash.querySelector('.myIdentity img').alt=a.name+' 프로필'
 })
 const current=el(nick,'small','현재 닉네임 · '+a.name)
 const ni=field(nick,'새 닉네임','nickname',24)
 const check=button(nick,'중복 확인',async()=>{
   const v=ni.value;check.disabled=true
   try{await requestInfo({action:'checkNickname',nickname:v});if(ni.value===v)note.textContent='사용할 수 있어요.'}
   catch(e){if(ni.value===v)note.textContent=e.message}finally{check.disabled=false}
 })
 ni.autocomplete='nickname';const note=nick.querySelector('output');note.setAttribute('aria-live','polite')
 nick.prepend(current,ni.parentElement,check);ni.oninput=()=>note.textContent=''
 const bio=edit(info,'소개 저장',async v=>{
   const result=await requestInfo({action:'bio',bio:v.bio,share:true})
   bi.value=a.bio=result.bio
   const line=dash.querySelector('.selfBio');line.textContent=a.bio;line.hidden=!a.bio
 })
 const bi=field(bio,'한 줄 소개 · 저장하면 크루원에게 공개돼요 (100자)','bio',100);bi.value=a.bio;bi.required=false;bio.prepend(bi.parentElement)
 const account=edit(info,'아이디 변경',async v=>{const result=await auth({...v,action:'account'});if(savedLogin()===a.login)remember(result.login);a.login=result.login;account.elements.login.value=a.login})
 row(account,'로그인 아이디','login','text',a.login);row(account,'현재 비밀번호','current','password')
 const pw=edit(group('비밀번호 변경'),'비밀번호 변경',v=>auth({...v,action:'password'}))
 row(pw,'현재 비밀번호','current','password');row(pw,'새 비밀번호 · 10자 이상','password','password');row(pw,'새 비밀번호 확인','confirm','password')
 const prefs=edit(group('로그인 설정'),'저장',async()=>{await auth({action:'preferences',keep:opts.keep.checked});a.keep=opts.keep.checked;remember(opts.id.checked?a.login:'')})
 const opts=checks(prefs,a.keep);prefs.prepend(opts.id.closest('.loginChoices'))
 const topics={blog:'블로그 새 글',board:'자유게시판 새 글',feedback:'익명 합평 요청',dear:'DEAR YEOUN 새 고민',magazine:'매거진 발행',calendar:'새 일정'}
 const alerts=group('알림 설정')
 const news=edit(alerts,'알림 설정 저장',async values=>{
 const muted=Object.keys(topics).filter(k=>!values[k])
 await requestInfo({action:'news',muted});data.muted=muted
 })
 const choices=el(news,'div',null,'loginChoices')
 news.prepend(choices)
 Object.assign(choices.style,{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(155px,1fr))',gap:'16px'})
 for(const [key,title] of Object.entries(topics)){
 const label=el(choices,'label'),check=el(label,'input');check.type='checkbox';check.name=key;check.checked=!data.muted?.includes(key)
 label.append(title)
 }
 const required=el(news,'small','공식 공지는 항상 받아요.')
 news.insertBefore(required,news.querySelector('output'))
 if(window.crewPush)window.crewPush(group('휴대폰 푸시 알림'),a.keep)
 button(root,'로그아웃',logout).className='signOut'
}
async function requestInfo(payload){
 const r=await yeounFetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
 const v=await r.json();if(!r.ok)throw Error(v.error||'다시 시도해 주세요.')
 return v
}
function myActivity(root,active){
 const list=[['posts','내가 작성한 게시글'],['comments','내가 남긴 댓글'],['requests','내가 요청한 합평'],['reviews','내가 작성한 합평'],['answers','내가 남긴 창작 상담 답변'],['letters','내게 온 레터']]
 const areas={}
 const blog=el(root,'details');el(blog,'summary','블로그');blog.open=active==='blog'
 const links=el(blog,'div',null,'activityList')
 for(const [key,title] of Object.entries({mine:'내가 발행한 포스팅',private:'비공개 포스팅',draft:'임시저장한 글',later:'예약 발행한 글',replies:'내 블로그 댓글',saved:'스크랩한 글',following:'구독 중인 작성자',series:'내 시리즈'}))jump(links,title,'#blog/'+key)
 for(const [key,title] of list){
 const d=el(root,'details');el(d,'summary',title);d.open=key===active
 areas[key]=el(d,'div',null,'activityList')
 }
 for(const p of data.posts.filter(x=>x.mine))jump(areas.posts,p.title,'#board/'+p.id)
 for(const x of data.letters){const row=el(areas.letters,'div');el(row,'small',x.nickname+' · '+date(x.created));el(row,'p',x.body)}
 return window.yeounMember.api('mine').then(v=>{
 for(const [key,items,route] of [['comments',v.comments,'board'],['requests',v.posts,'feedback'],['reviews',v.replies,'feedback'],['answers',v.answers,'dear']]){
 for(const x of items){const l=jump(areas[key],x.title,'#'+route+'/'+x.id+(x.response?'/'+x.response:''));if(x.body)el(l,'small',x.body)}
 }
 for(const p of Object.values(areas))if(!p.childElementCount)el(p,'small','아직 내역이 없어요.')
 })
}
async function notebook(){
 const [base,section,part]=location.hash.slice(1).split('/')
 const mode=base==='calendar'?'schedule':section||'home'
 const {account:a,staff}=data
 const hub=window.yeounMember
 if(mode==='admin'){
 if(!staff){el(dash,'p','운영진만 접근할 수 있어요.');jump(dash,'마이페이지로','#crew');return}
 const menu=el(dash,'div',null,'adminNav')
 jump(menu,'← 마이페이지','#crew');jump(menu,'회원 관리','#crew/admin');jump(menu,'일정 카테고리','#crew/admin/categories')
 jump(menu,'JOIN 관리','#crew/admin/join')
 if(part==='join'){await hub.joinAdmin(dash);return}
 if(part==='categories'){
 const p=el(dash,'div',null,'hub')
 await hub.calendarAdmin({p,staff,key:(await hub.api('meta')).key});return
 }
 for(const [name,url] of [['BLOG 관리','#blog/manage'],['시그널','#signal'],['공지','#notice'],['매거진','#magazine'],['연혁','#info'],['아카이브','#archive'],['상담소','#dear']])jump(menu,name,url)
 manage();return
 }
 dash.classList.add('notebook')
 const mast=el(dash,'div',null,'myMast')
 el(mast,'small','YEOUN / MY PAGE')
 const bell=iconLink(mast,'알림함','#inbox','bell');iconLink(mast,'설정','#crew/settings','settings')
 const hero=el(dash,'div',null,'myIdentity')
 const preview=jump(hero,'','#blog/author/'+a.id,'heroLink')
 const avatar=portrait(preview,data.avatar,a.name);avatar.alt=a.name+' 프로필'
 el(preview,'strong',a.name);el(hero,'small','YEOUN MEMBER')
 const bioLine=el(hero,'div',a.bio,'selfBio');bioLine.hidden=!a.bio
 jump(hero,'내 프로필 보기','#blog/author/'+a.id,'viewSelf')
 el(hero,'em','Leave an afterglow.')
 const tabs=el(dash,'div',null,'myTabs')
 for(const [id,title,url] of [['home','홈','#crew'],['activity','내 활동','#crew/activity'],['schedule','일정','#calendar'],['settings','설정','#crew/settings']]){
 const l=jump(tabs,title,url,'myTab');if(mode===id)l.setAttribute('aria-current','page')
 }
 const body=el(dash,'div',null,'myPanel')
 if(staff)jump(dash,'관리자 페이지 ↗','#crew/admin','staffLink')
 const meta=hub.api('meta').then(m=>{if(m.unread)el(bell,'small',m.unread);return m}).catch(()=>null)
 if(mode==='settings')settings(body,a)
 else if(mode==='activity')await myActivity(body,part)
 else if(mode==='schedule'){
 body.classList.add('hub');const m=await meta;if(!m?.member)throw Error('다시 로그인해 주세요.')
 await hub.calendar({...m,p:body},section,part)
 }else{
 const title=el(body,'div',null,'upcomingTitle');el(title,'strong','다가오는 일정');jump(title,'전체 보기 ↗','#calendar','moreDates')
 const upcoming=el(body,'div',null,'myUpcoming')
 const village=jump(body,'여우닝 마을','https://yeoun-studio.g7mk4qk5rh.chatgpt.site/?village=1#crew')
 village.rel='noopener noreferrer';village.target='_blank'
 for(const [text,url] of [['내가 작성한 글','#crew/activity/posts'],['내가 남긴 댓글','#crew/activity/comments'],['나의 합평 내역','#mine']])jump(body,text,url)
 const [events,types]=await Promise.all([hub.api('calendar'),hub.api('caltype')])
 for(const item of hub.upcoming(events)){
 const l=jump(upcoming,'','#calendar/'+item.id+'/'+item.when,'upcomingItem')
 hub.dot(l,types.find(t=>t.id===item.type));el(l,'small',item.when.slice(5).replace('-','.'));el(l,'span',item.title);el(l,'small',item.allDay?'종일':item.time)
 }
 if(!upcoming.childElementCount)el(upcoming,'small','예정된 일정이 없어요.')
 }

}


function manage(){
 el(dash,'p','밴드에서 채티명과 가입 아이디를 대조한 뒤 승인해 주세요. 운영진은 가입 신청 정보와 비공개 시그널, 연락처를 볼 수 있어요.')
 button(dash,'새로고침',refresh)
 if(data.history?.length){
 const log=el(dash,'details');el(log,'summary','닉네임 변경 이력')
 for(const h of data.history)el(log,'p',h.name+' · '+h.previous+' → '+h.next+' · '+stamp(h.changed))
 }
 if(!data.applications.length)el(dash,'p','신청 내역이 없어요.')
 for(const person of data.applications){
 const item=el(dash,'div',null,'entry')
 el(item,'strong',person.name+(person.nickname?' ('+person.nickname+')':'')+' · '+({pending:'승인 대기',approved:'크루원',staff:'운영진'})[person.state])
 el(item,'p',person.login+' · '+date(person.created))
 const bar=el(item,'div',null,'actions')
 function change(label,action){button(bar,label,()=>{if(confirm(person.name+' · '+label+' 처리할까요?'))request({action,id:person.id})})}
 if(person.state==='approved'||person.state==='staff'&&data.owner)button(bar,'재설정 코드',async()=>{
 if(!confirm(person.name+'님의 본인을 확인하셨나요? 기존 재설정 코드는 만료돼요.'))return
 try{const v=await auth({action:'issue',id:person.id});el(item,'p','15분 이내에 본인에게만 전달해 주세요.');el(item,'code',v.code)}catch(e){alert(e.message)}
 })
 if(person.state==='pending'){change('승인','approve');change('반려','reject')}
 if(person.state==='approved'){change('권한 회수','revoke');if(data.owner)change('운영진 지정','promote')}
 if(person.state==='staff'&&data.owner)change('운영진 해제','demote')
 }
}
function navTop(){document.querySelector('main').scrollTop=0}
function article(root,p){
 const card=el(root,'div',null,'entry')
 el(card,'small',p.author+' · '+date(p.created));el(card,'h3',p.title);el(card,'p',p.body);return card
}
if(portal){window.addEventListener('hashchange',refresh);refresh()}
else document.querySelector('#crew').addEventListener('show',()=>{refresh()})
})()
