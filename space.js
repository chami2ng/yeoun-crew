(()=>{
const portal=document.body.dataset.portal==='crew'
const dash=document.querySelector('#dashboard'),endpoint='/api/crew'
const cats=['자유게시판']
let tab='내 정보',data,token=0,busy=false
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
 if(body.action==='write')sessionStorage.removeItem('board:'+data.account.login)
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
 const result=el(f,'p',notice,'result');result.setAttribute('role','status')
 const submit=el(f,'button',owner?'소유자 계정 저장':signup?'가입 신청하기':reset?'비밀번호 변경':'로그인','btn')
 submit.type='submit'
 f.onsubmit=async e=>{
 e.preventDefault();submit.disabled=true;result.textContent='확인하고 있어요…'
 const body=Object.fromEntries(new FormData(f))
 try{
 await auth({...body,action:mode})
 if(login){tab=location.hash.split('/')[0]==='#board'?'자유게시판':'내 정보';await refresh()}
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
 const t=++token
 dash.textContent='불러오는 중…'
 try{
 const r=await yeounFetch(portal?endpoint+'?view=portal':endpoint,{cache:'no-store'});if(!r.ok)throw Error()
 const d=await r.json();if(t!==token)return
 data=d;render();window.updateBell?.()
 }catch{dash.textContent='정보를 불러오지 못했어요. ';button(dash,'다시 시도',refresh)}
}
function board(){
 const posts=data.posts.filter(p=>p.category==='자유게시판')
 const head=el(dash,'div',null,'boardhead')
 el(head,'strong','전체 글 '+posts.length)
 const tools=el(head,'div',null,'actions')
 button(tools,'새로고침',refresh)
 const write=button(tools,'＋ 글쓰기',()=>{editor.hidden=!editor.hidden;write.textContent=editor.hidden?'＋ 글쓰기':'접기';if(!editor.hidden)title.focus()})
 const editor=el(dash,'div',null,'editor');editor.hidden=true
 const f=form(editor,'등록하기',v=>request({...v,category:'자유게시판',action:'write'}))
 const title=field(f,'제목','title',80);title.placeholder='제목을 입력해 주세요'
 const body=field(f,'내용','body',5000,'textarea');body.placeholder='크루원들과 나누고 싶은 이야기를 적어주세요.'
 const key='board:'+data.account.login
 const saved=JSON.parse(sessionStorage.getItem(key)||'{}')
 title.value=saved.title||'';body.value=saved.body||''
 f.oninput=()=>sessionStorage.setItem(key,JSON.stringify({title:title.value,body:body.value}))
 const [,pid,cid]=location.hash.split('/')
 if(pid&&!posts.some(p=>p.id==pid))el(dash,'p','삭제되었거나 열람할 수 없는 글이에요.')
 if(!posts.length)el(dash,'p','아직 올라온 글이 없어요. 첫 이야기를 남겨주세요.','empty')
 for(const p of posts){
  const box=el(dash,'details',null,'thread'),row=el(box,'summary')
  const left=el(row,'div')
  el(left,'strong',p.title);el(left,'small',p.author+'　·　'+stamp(p.created))
  const count=el(row,'span','댓글 '+p.replies,'count')
  const inner=el(box,'div',null,'inside')
  el(inner,'p',p.body,'content')
  if(data.staff||p.mine)button(inner,'글 삭제',()=>{if(confirm('이 글과 달린 댓글을 함께 삭제할까요?'))request({action:'delete',id:p.id})})
  const area=el(inner,'div',null,'conversation')
  const list=el(area,'div'),reply=el(area,'form'),input=el(reply,'textarea')
  input.placeholder='댓글을 남겨주세요';input.setAttribute('aria-label',p.title+' 댓글');input.maxLength=1000;input.required=true
  const bottom=el(reply,'div',null,'boardhead'),meter=el(bottom,'small','0 / 1,000')
  const send=el(bottom,'button','댓글 등록','btn');send.type='submit'
  const status=el(area,'output');status.setAttribute('aria-live','polite')
  input.oninput=()=>{meter.textContent=input.value.length+' / 1,000'}
  let seq=0,parent=0,jump=pid==p.id
  const draft=key+':'+p.id
  const target=el(reply,'div',null,'actions');reply.prepend(target)
  function choose(m){
   parent=m?.id||0;sessionStorage.setItem(draft+':reply',String(parent));target.replaceChildren()
   if(m){el(target,'small',m.author+'님에게 답글');button(target,'취소',()=>choose())}
   send.textContent=parent?'답글 등록':'댓글 등록'
   input.focus()
  }
  input.value=sessionStorage.getItem(draft)||'';input.oninput()
  input.addEventListener('input',()=>sessionStorage.setItem(draft,input.value))
  async function load(){
   const n=++seq
   try{
    const r=await yeounFetch(endpoint+'?view=comments&post='+p.id,{cache:'no-store'})
    if(!r.ok)throw Error()
    const {items,moods}=await r.json()
    if(n!==seq)return
    list.replaceChildren()
    count.textContent='댓글 '+items.filter(m=>m.body).length
    function react(root,cid){
     const bar=el(root,'div',null,'moods')
     for(const emoji of ['❤️','😂','😮','🥹','👏']){
      const v=moods.find(x=>x.cid===cid&&x.emoji===emoji)
      const btn=button(bar,emoji+(v?' '+v.total:''),()=>change('react',p.id,{cid,emoji}))
      btn.setAttribute('aria-pressed',String(!!v?.mine))
     }
     return bar
    }
    const restored=items.find(m=>m.body&&m.id==sessionStorage.getItem(draft+':reply'))
    if(restored&&!parent&&input.value)choose(restored)
    react(list,null)
    let anchor
    function draw(m){
     const item=el(list,'div',null,'comment'+(m.parent?' nested':'')),meta=el(item,'div',null,'boardhead')
     if(!m.body){el(meta,'small','삭제된 댓글입니다.');return}
     if(m.id==cid)anchor=item
     el(meta,'small',m.author+'　·　'+stamp(m.created))
     if(m.mine||data.staff)button(meta,'삭제',()=>{if(confirm('이 댓글을 삭제할까요?'))change('deleteComment',m.id)})
     el(item,'p',m.body)
     const bar=react(item,m.id)
     if(!m.parent)button(bar,'답글',()=>choose(m))
    }
    for(const m of items.filter(m=>!m.parent)){draw(m);items.filter(x=>x.parent===m.id).forEach(draw)}
    if(jump){jump=false;if(cid&&!anchor)status.textContent='삭제된 댓글이에요.';(anchor||box).scrollIntoView({block:'center'})}
   }catch{status.textContent='댓글을 불러오지 못했어요. 다시 로그인해 주세요.'}
  }
  async function change(action,id,extra={}){
   if(send.disabled)return
   send.disabled=true;input.readOnly=true;status.textContent=''
   try{
    const r=await yeounFetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,id,parent,...extra,body:input.value})})
    const v=await r.json()
    if(!r.ok||!v.ok)throw Error(v.error||'다시 시도해 주세요.')
    if(action==='comment'){input.value='';sessionStorage.removeItem(draft);choose();input.oninput();status.textContent='댓글을 등록했어요.'}
    else if(action==='deleteComment')status.textContent='댓글을 삭제했어요.'
    await load()
   }catch(e){status.textContent=e.message}finally{send.disabled=false;input.readOnly=false}
  }
  reply.onsubmit=e=>{e.preventDefault();if(input.value.trim())change('comment',p.id);else input.focus()}
  if(jump)box.open=true
  box.ontoggle=()=>{if(box.open)load()}
 }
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
 const line=el(dash,'div',null,'actions')
 el(line,'strong',(a?.name||'여운')+'　·　'+(data.leader?'크루장 겸 운영장':data.owner?'사이트 소유자':data.staff?'운영진':data.member?'크루원':'가입 안내'))
 button(line,'로그아웃',async()=>{try{await auth({action:'logout'});for(const key of Object.keys(sessionStorage))if(key.startsWith('yeoun:')||key.startsWith('board:'))sessionStorage.removeItem(key);location.reload()}catch(e){alert(e.message)}})
 if(!data.member){
  if(a?.state==='pending'){el(dash,'h3','가입 승인을 기다리고 있어요.');button(dash,'승인 상태 확인',refresh);return}
  if(a)el(dash,'p',a.state==='rejected'?'신청이 반려됐어요. 활동명을 확인해 주세요.':'크루원 권한이 해제됐어요.')
  apply();return
 }
 if(portal){
  el(dash,'h3','크루원 게시판','boardtitle')
  board();return
 }
 const nav=el(dash,'div',null,'switches'),tabs=['내 정보','내 레터',...cats]
 if(data.staff)tabs.push('회원 관리')
 if(!tabs.includes(tab))tab=tabs[0]
 for(const name of tabs){
 const b=button(nav,name,()=>{if(location.hash.split('/')[0]==='#board'&&name!=='자유게시판'){history.replaceState(null,'','#crew');document.querySelector('#crew h2').textContent='My Space';document.querySelector('#crew .top span').textContent='여운 크루 전용'}tab=name;render();navTop()})
 b.setAttribute('aria-pressed',String(name===tab))
 }
 if(tab==='자유게시판'){board();return}
 if(tab==='내 정보'){const tools=el(dash,'div',null,'actions');link(tools,'활동 캘린더','#calendar');link(tools,'내 합평','#mine')
 if(!a){el(dash,'p','내 활동명을 연결하면 나에게 온 편지를 모아볼 수 있어요.');apply()}
 else{
 el(dash,'h3',a.name+' · '+a.login)
 const f=form(dash,'소개 저장',v=>request({...v,action:'bio'})),i=field(f,'나만 보는 한 줄 소개 · 100자','bio',100);i.required=false;i.value=a.bio
 }
 if(data.staff){const links=el(dash,'div',null,'actions');link(links,'시그널 보기 ↗','#signal');button(links,'승인 대기 '+data.applications.filter(x=>x.state==='pending').length+'건',()=>{tab='회원 관리';render()})}
 el(dash,'h3','내가 쓴 글')
 const mine=data.posts.filter(p=>p.mine)
 if(!mine.length)el(dash,'p','아직 작성한 글이 없어요.')
 mine.forEach(p=>button(el(dash,'div',null,'actions'),p.category+' · '+p.title,()=>{tab=p.category;render()}))
 }else if(tab==='내 레터'){
 el(dash,'h3','내게 온 공개 편지')
 if(!data.letters.length)el(dash,'p',a?'아직 도착한 편지가 없어요.':'내 정보에서 활동명을 먼저 연결해 주세요.')
 for(const m of data.letters){const card=el(dash,'div',null,'entry');el(card,'small',m.nickname+' · '+date(m.created));el(card,'p',m.body)}
 }else if(tab==='회원 관리'){
 el(dash,'p','밴드에서 채티명과 가입 아이디를 대조한 뒤 승인해 주세요. 운영진은 가입 신청 정보와 비공개 시그널, 연락처를 볼 수 있어요.')
 button(dash,'새로고침',refresh)
 if(!data.applications.length)el(dash,'p','신청 내역이 없어요.')
 for(const person of data.applications){
 const item=el(dash,'div',null,'entry')
 el(item,'strong',person.name+' · '+({pending:'승인 대기',approved:'크루원',staff:'운영진'})[person.state])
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
}
function navTop(){document.querySelector('main').scrollTop=0}
function article(root,p){
 const card=el(root,'div',null,'entry')
 el(card,'small',p.author+' · '+date(p.created));el(card,'h3',p.title);el(card,'p',p.body);return card
}
if(portal)refresh()
else document.querySelector('#crew').addEventListener('show',()=>{tab=location.hash.split('/')[0]==='#board'?'자유게시판':'내 정보';refresh()})
})()
