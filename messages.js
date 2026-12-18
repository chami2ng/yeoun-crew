for(const kind of ['letter','signal']){
 const panel=document.getElementById(kind), form=panel.querySelector('form'), signal=kind==='signal'
 form.insertAdjacentHTML('beforeend',`
 <label>보내는 이름 <small>선택</small><input name="nickname" maxlength="30" placeholder="비워두면 익명으로 표시돼요"></label>
 ${signal?'<label>답변 받을 연락처 <small>선택 · 운영진에게만 표시</small><input name="contact" maxlength="150" placeholder="이메일 또는 연락 가능한 주소"></label>':''}
 <label>${signal?'크루에 전하고 싶은 말':'작가에게 전하고 싶은 말'}<textarea required name="body" placeholder="${signal?'응원, 제안, 궁금한 점을 남겨주세요.':'마음에 남은 장면이나 작가에게 건네고 싶은 말을 적어주세요.'}"></textarea></label>
 <div class="counter">0 / 500</div>
 ${signal?'<label class="check"><input type="checkbox" name="restricted" checked> 운영진만 열람</label>':''}
 <p class="note"></p><button class="btn" type="submit"></button><output aria-live="polite"></output>`)
 panel.insertAdjacentHTML('beforeend','<div class="feedbar"><h3></h3><button class="btn switch" hidden></button></div><div class="feed"></div><button class="btn more" hidden>더 보기</button>')
 const $=x=>panel.querySelector(x), field=$('textarea'),checkbox=$('.check input'),send=$('button'),status=$('output'),feed=$('.feed'),toggle=$('.switch'),more=$('.more')
 let inbox=false,seq=0,before=0
 function visibility(){
  $('.note').textContent=!signal?'편지는 누구나 읽을 수 있어요. 답장 기능은 없어요.':checkbox.checked?'이 메시지는 운영진만 읽을 수 있어요.':'내용과 작성자명이 공개돼요. 본문에 연락처를 적지 마세요.'
  send.textContent=!signal?'공개 편지 남기기':checkbox.checked?'운영진에게 보내기':'공개 시그널 남기기'
 }
 if(checkbox)checkbox.onchange=visibility
 visibility()
 field.oninput=()=>{const chars=Array.from(field.value);if(chars.length>500)field.value=chars.slice(0,500).join('');$('.counter').textContent=Math.min(chars.length,500)+' / 500'}
 const draftKey='yeoun:message:'+kind
 try{
 const saved=JSON.parse(sessionStorage.getItem(draftKey)||'{}')
 for(const i of form.elements)if(i.name&&i.name in saved){if(i.type==='checkbox')i.checked=saved[i.name];else i.value=saved[i.name]}
 field.oninput();visibility()
 }catch{}
 form.oninput=()=>{try{sessionStorage.setItem(draftKey,JSON.stringify({...Object.fromEntries(new FormData(form)),restricted:!!checkbox?.checked}))}catch{}}
 function line(parent,tag,content){const el=document.createElement(tag);el.textContent=content;parent.append(el)}
 async function load(append=false){
  const token=++seq
  if(!append){feed.replaceChildren();before=0}
  more.hidden=true
  $('.feedbar h3').textContent=inbox?'운영진 수신함':signal?'공개 시그널':'공개 편지'
  toggle.textContent=inbox?'공개 글 보기':'운영진 수신함'
  try{
   const res=await yeounFetch('/api/messages?kind='+kind+'&inbox='+Number(inbox)+'&before='+before,{cache:'no-store'})
   if(!res.ok)throw Error()
   const data=await res.json()
   if(token!==seq)return
   toggle.hidden=!signal||!data.team
   if(!data.items.length&&!append)line(feed,'small',inbox?'아직 받은 메시지가 없어요.':'아직 공개된 글이 없어요.')
   for(const m of data.items){
    const item=document.createElement('div')
    line(item,'small',(signal?(inbox?(m.restricted?'비공개 · ':'공개 · '):''):'To. '+m.recipient+'　')+m.nickname+'　·　'+new Date(m.created).toLocaleDateString('ko-KR'))
    line(item,'p',m.body)
    if(inbox&&m.contact)line(item,'small','연락처　'+m.contact)
    feed.append(item);before=m.id
   }
   more.hidden=!data.more
  }catch{if(token===seq)line(feed,'small','글을 불러오지 못했어요. 페이지를 다시 열어주세요.')}
 }
 more.onclick=()=>load(true)
 toggle.onclick=()=>{inbox=!inbox;load()}
 panel.addEventListener('show',()=>{inbox=false;load()})
 form.onsubmit=async e=>{
  e.preventDefault()
  if(!field.value.trim()){field.focus();return}
  const payload={...Object.fromEntries(new FormData(form)),kind,restricted:!!checkbox?.checked}
  send.disabled=true;status.textContent='저장 중…'
  try{
   const res=await yeounFetch('/api/messages',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
   if(!res.ok||!(await res.json()).ok)throw Error()
   status.textContent=payload.restricted?'운영진에게만 보냈어요.':'공개로 등록했어요.'
   sessionStorage.removeItem(draftKey);form.reset();visibility();field.oninput();load()
  }catch{status.textContent='등록하지 못했어요. 다시 시도해 주세요.'}
  finally{send.disabled=false}
 }
}
