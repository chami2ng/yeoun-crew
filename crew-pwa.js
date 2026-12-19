(()=>{
const standalone=!!navigator.standalone||matchMedia('(display-mode: standalone)').matches
const ios=/iPhone|iPod|iPad/.test(navigator.userAgent)||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1
const supported='serviceWorker' in navigator&&'Notification' in window&&'PushManager' in window
if(standalone&&!location.hash){
 const splash=document.createElement('img')
 splash.alt='';splash.src='dawn-393-852-3.jpg'
 splash.onload=()=>{
 if(location.hash||document.hidden)return
 splash.style.cssText='position:fixed;inset:0;z-index:9999;width:100%;height:100%;object-fit:cover;pointer-events:none'
 document.body.append(splash)
 setTimeout(()=>{if(!matchMedia('(prefers-reduced-motion: reduce)').matches)splash.animate([{opacity:1},{opacity:0}],{duration:340,fill:'forwards'});setTimeout(()=>splash.remove(),350)},950)
 }
}
let worker
function ready(){
 if(!worker)worker=navigator.serviceWorker.register('./crew-sw.js',{scope:'./'}).then(()=>navigator.serviceWorker.ready).catch(e=>{worker=null;throw e})
 return worker
}
if('serviceWorker'in navigator){
 ready().catch(()=>{})
 const read=id=>{if(Number.isSafeInteger(+id)&&+id>0)window.yeounMember?.api('inbox',String(id),{action:'read'}).catch(()=>{})}
 navigator.serviceWorker.addEventListener('message',e=>{
 if(e.source!==navigator.serviceWorker.controller||!/^#[\w/-]+$/.test(e.data?.path))return
 read(e.data.id);location.hash=e.data.path
 })
 addEventListener('load',()=>{
 const u=new URL(location.href)
 if(u.searchParams.has('alert')){read(u.searchParams.get('alert'));u.searchParams.delete('alert');history.replaceState(null,'',u)}
 })
}
window.crewPush=function(root,keep){
 const add=(p,t,v)=>{const n=document.createElement(t);if(v)n.textContent=v;p.append(n);return n}
 const box=add(root,'div')
 box.style.cssText='font-size:13px;line-height:1.7;padding:14px 0;display:grid;gap:14px'
 if(ios&&!standalone){add(box,'div','Safari에서 공유 → 홈 화면에 추가 → 웹 앱으로 열기를 켜 주세요. 홈 화면의 여운을 열고 로그인한 뒤 여기서 알림을 허용할 수 있어요.');return}
 if(!supported){add(box,'div','이 환경은 웹 푸시를 지원하지 않아요. 아이폰은 iOS 16.4 이상에서 홈 화면에 추가해 주세요.');return}
 const info=add(box,'div','이 기기의 구독 상태를 확인하고 있어요.')
 info.setAttribute('role','status')
 const toggle=add(box,'button','푸시 알림 켜기')
 toggle.type='button';toggle.className='btn';toggle.style.justifySelf='start';toggle.disabled=true
 const choices=add(box,'div')
 choices.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(125px,1fr));gap:12px'
 const note=add(box,'div','기존 알림함에 도착한 소식 중 선택한 항목만 이 기기로 받아요. 로그아웃하거나 로그인이 만료되면 수신이 종료돼요.'+(!keep?' 계속 받으려면 로그인 상태 유지를 켜 주세요.':''))
 note.style.color='#595e69'
 let state,sub,reg
 const api=(action,extras={})=>window.yeounMember.api('push','',{action,endpoint:sub?.endpoint||'',...extras})
 const names={blog:'블로그',board:'자유게시판',notice:'공지사항',comment:'댓글·답글',calendar:'일정',reaction:'공감·감정',feedback:'익명 합평',dear:'창작 상담',magazine:'매거진',other:'기타 소식'}
 function render(){
 const on=state.enabled,denied=Notification.permission==='denied'
 toggle.disabled=denied&&!on
 toggle.textContent=on?'푸시 알림 끄기':'푸시 알림 켜기'
 info.textContent=denied?'기기 설정에서 여운 알림을 허용해 주세요.':on?'이 기기의 푸시 알림이 켜져 있어요.':'이 기기의 푸시 알림이 꺼져 있어요.'
 if(on&&state.status)info.textContent+=' · 최근 발송 '+(state.status>=200&&state.status<300?'접수':'실패')+(state.status>0?' (HTTP '+state.status+')':'')
 choices.replaceChildren()
 if(on)for(const [key,name] of Object.entries(names)){
 const label=add(choices,'label'),input=add(label,'input')
 label.style.cssText='display:flex;align-items:center;gap:7px;font-size:13px'
 input.type='checkbox';input.checked=!state.muted.includes(key);input.style.cssText='width:18px;height:18px;margin:0;accent-color:#444957'
 label.append(name)
 input.onchange=async()=>{
 const muted=input.checked?state.muted.filter(x=>x!==key):[...state.muted,key]
 toggle.disabled=true;choices.querySelectorAll('input').forEach(x=>x.disabled=true)
 try{state=await api('mute',{muted});render();info.textContent='수신 설정을 저장했어요.'}catch(e){render();info.textContent=e.message}
 }
 }
 }
 toggle.onclick=async()=>{
 toggle.disabled=true;choices.querySelectorAll('input').forEach(x=>x.disabled=true)
 try{
 if(state.enabled){await api('off');state.enabled=false;await sub.unsubscribe();sub=null}
 else{
 if(await Notification.requestPermission()!=='granted')return render()
 const key=Uint8Array.from(atob(state.publicKey.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0))
 if(sub)await sub.unsubscribe()
 sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key})
 state=await api('subscribe',{publicKey:state.publicKey,sub:sub.toJSON()})
 }
 render()
 }catch(e){render();info.textContent='변경하지 못했어요. '+e.message}
 }
 ready().then(async r=>{reg=r;sub=await reg.pushManager.getSubscription();state=await api('state');render()}).catch(e=>{info.textContent='푸시 설정을 불러오지 못했어요. '+e.message})
}
})()
