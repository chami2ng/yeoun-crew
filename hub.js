(()=>{
const $=s=>document.querySelector(s), titles={magazine:'Magazine',notice:'Notice',archive:'Archive',feedback:'Feedback',dear:'Dear Yeoun',calendar:'Calendar',mine:'My Feedback',inbox:'Notifications'}
const route=()=>location.hash.slice(1).split('/'), num=v=>String(v).padStart(2,'0')
const day=t=>new Date(t+32400000).toISOString().slice(0,10), stamp=t=>day(t).replaceAll('-','.'), now=()=>day(Date.now())
function el(p,tag,t,cls){const x=document.createElement(tag);if(t!=null)x.textContent=t;if(cls)x.className=cls;p.append(x);return x}
const bar=p=>el(p,'div',null,'strip')
function a(p,t,url='',cls=''){const x=el(p,'a',t,cls);if(url.startsWith('#'))x.href=url;else if(/^https?:\/\//i.test(url)){x.href=url;x.target='_blank';x.rel='noopener noreferrer'}return x}
function btn(p,t,fn,cls='btn'){
 const x=el(p,'button',t,cls);x.type='button'
 x.onclick=async e=>{e.preventDefault();if(x.disabled)return;x.disabled=true;try{await fn(x)}catch(e){alert(e.message)}finally{x.disabled=false}}
 return x
}
function top(){document.querySelector('main').scrollTop=0}
function go(path){if(location.hash===path)routeShow();else location.hash=path}
function routeShow(){window.dispatchEvent(new Event('hashchange'))}
async function api(k,id='',data){
 let res
 try{res=await yeounFetch('/api/hub?'+new URLSearchParams({k,id}),data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,id,k})}:{cache:'no-store'})}catch{throw Error('연결을 확인한 뒤 다시 시도해 주세요.')}
 const v=await res.json().catch(()=>null)
 if(!res.ok||!v)throw Error(v?.error||'처리하지 못했어요. 잠시 후 다시 시도해 주세요.')
 return v
}
function field(p,label,obj,key,type='text',options=[]){
 const l=el(p,'label',label),i=el(l,type==='area'?'textarea':type==='select'?'select':'input')
 if(type==='select'){for(const [v,t] of options)el(i,'option',t).value=v}
 else if(type!=='area')i.type=type
 if(type==='checkbox')i.checked=!!obj[key]
 else i.value=obj[key]??''
 i.oninput=()=>{obj[key]=type==='checkbox'?i.checked:i.value}
 return i
}
function img(p,id){
 const x=el(p,'img',null,'photo')
 x.alt='첨부 이미지';x.loading='lazy';x.decoding='async';loadPhoto(x,id)
 x.tabIndex=0;x.onclick=()=>{const d=el(document.body,'dialog',null,'zoom');el(d,'img').src=x.src;d.onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal()}
 x.onkeydown=e=>{if(e.key==='Enter')x.click()}
}
async function resize(file,maxBytes=1430000){
 const bitmap=await createImageBitmap(file),canvas=document.createElement('canvas')
 let scale=Math.min(1,1920/Math.max(bitmap.width,bitmap.height))
 for(let i=0;i<8;i++){
 canvas.width=Math.max(1,bitmap.width*scale);canvas.height=Math.max(1,bitmap.height*scale)
 canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
 const data=canvas.toDataURL('image/webp',.86)
 if(data.length<maxBytes){bitmap.close();return data}
 scale*=.78
 }
 bitmap.close();throw Error('이미지를 줄여서 다시 올려 주세요.')
}
const drafts=new Map()
function draft(key,obj){
 const name='yeoun:'+key
 if(!drafts.has(name)){try{const raw=sessionStorage.getItem(name);if(raw)drafts.set(name,JSON.parse(raw))}catch{}}
 const v=drafts.get(name)||structuredClone(obj)
 const save=()=>{drafts.set(name,v);try{sessionStorage.setItem(name,JSON.stringify(v))}catch{sessionStorage.removeItem(name);if(!v.warn){v.warn=true;alert('브라우저 저장 공간이 부족해요. 새로고침 전에 임시저장해 주세요.')}}}
 return [v,save,()=>{drafts.delete(name);sessionStorage.removeItem(name)}]
}
const states={draft:'임시저장',private:'비공개',public:'공개'}
function display(p,k,v,cats=[]){
 const art=el(p,'article',null,'reading')
 const meta=[cats.find(x=>x.id===v.parent)?.title,v.topic,k==='notice'&&stamp(v.published||Date.now()),k==='archive'&&v.date].filter(Boolean)
 el(art,'small',meta.join('　·　'))
 el(art,'h3',v.title)
 for(const item of v.images||[])img(art,item)
 if(v.body)el(art,'p',v.body)
 if(v.result)el(art,'p',v.result)
 if(v.url)a(art,v.id==='nine'?'아홉 번째 항해 · 티저 감상하기 ↗':'관련 링크 ↗',v.url,'textlink')
 for(const w of v.works||[]){if(!w.title&&!w.author&&!w.url)continue;const row=el(art,'div',null,'row');a(row,w.title,w.url);el(row,'small',w.author);if(w.url)a(row,'채티 ↗',w.url)}
}
const back={caltype:'crew/admin/categories',history:'info',amount:'info',category:'magazine',group:'archive'}
const labels={caltype:'카테고리',amount:'누적 크루 운영 금액',history:'연혁',category:'카테고리',group:'목차',archive:'활동 기록',magazine:'매거진',notice:'공지',calendar:'일정'}
function admin(ctx,p,k,v={},opts=[]){
 if(!ctx.staff)return
 btn(p,v.id?'수정':labels[k]+' 추가',()=>editor(ctx,k,v,opts),'quiet')
 if(v.id&&k!=='amount')btn(p,'삭제',async()=>{if(confirm(k==='caltype'?'카테고리를 삭제할까요? 해당 일정은 미분류로 남아요.':'이 기록을 삭제할까요?')){await api(k,v.id,{action:'delete',updated:v.updated});go('#'+(back[k]||k))}},'quiet')
}
function editor(ctx,k,orig,opts){
 const [v,save,clear]=draft(ctx.key+k+(orig.id||orig.parent||'new')+(orig.updated||''),{images:[],works:[],...orig})
 const p=ctx.p;p.replaceChildren();top();if(orig.scope===undefined&&k==='notice'&&!v.scope)v.scope='all'
 const issue=['magazine','notice'].includes(k)
 const f=el(p,'form',null,'compose');f.onsubmit=e=>e.preventDefault();f.oninput=save
 el(f,'h3',labels[k]+(v.id?' 수정':' 추가'))
 const input=(...args)=>field(f,args[0],args[1]||v,...args.slice(2))
 const pick=(label,key,items,empty)=>input(label,v,key,'select',[['',empty],...items.map(x=>[x.id,x.title])])
 if(k==='history'){input('날짜',v,'date','date');pick('아카이브 연결','ref',opts,'없음')}
 if(k==='group')pick('상위 목차','parent',opts.filter(g=>!g.parent&&g.id!==v.id),'대목차')
 if(['archive','magazine'].includes(k))pick(k==='archive'?'목차':'카테고리','parent',opts,'선택')
 input(k==='amount'?'금액 (원)':k==='history'?'활동 내용':'제목',v,'title',k==='amount'?'number':'text')
 if(k==='notice'){
 input('공지 유형',v,'topic');input('공개 범위',v,'scope','select',[['all','전체 공개'],['members','크루원 전용']]);input('상단 고정 ',v,'pin','checkbox')
 }
 if(k==='archive')input('활동 기간 또는 관련 날짜',v,'date')
 if(k==='caltype'){v.color=v.color||'#596f94';input('표시 색상',v,'color','color')}
 const prepare=k==='calendar'?calendarInputs(f,v,opts,save):null
 if(issue||k==='archive'||k==='calendar'){
 input(k==='notice'?'본문':k==='calendar'?'상세 안내':'소개',v,'body','area')
 if(k==='archive')input('활동 내용 및 결과',v,'result','area')
 if(k!=='magazine')input('관련 링크',v,'url','url')
 }
 let loading=false
 if(issue||k==='archive'){
 const file=el(el(f,'label',k==='magazine'?'대표 이미지 1장':'관련 이미지'),'input');file.type='file';file.accept='image/*';file.multiple=k!=='magazine'
 const list=bar(f)
 function photos(){list.replaceChildren();v.images.forEach((src,i)=>{const b=el(list,'div');img(b,src);btn(b,'제거',()=>{if(confirm('이미지를 뺄까요?')){v.images.splice(i,1);save();photos()}},'quiet')})}
 photos()
 file.onchange=async()=>{loading=true;file.disabled=true;try{for(const fileItem of file.files){const src=await resize(fileItem);if(k==='magazine')v.images=[];v.images.push(src);save();photos()}}catch{alert('이미지를 불러오지 못했어요. 다른 파일을 선택해 주세요.')}finally{file.value='';file.disabled=false;loading=false}}
 }
 if(k==='magazine'){
 el(f,'h4','작품 목록')
 const list=el(f,'div')
 function works(){list.replaceChildren();v.works.forEach((w,i)=>{const r=el(list,'div',null,'works');field(r,'작품 제목',w,'title');field(r,'작가명',w,'author');field(r,'채티 작품 링크',w,'url','url');btn(r,'제거',()=>{if(confirm('이 작품을 목록에서 뺄까요?')){v.works.splice(i,1);save();works()}},'quiet')})}
 works();btn(f,'＋ 작품 추가',()=>{v.works.push({});works();save()},'quiet')
 }
 const line=bar(f),preview=el(p,'div')
 let busy=false
 async function commit(state){
 if(loading)throw Error('이미지 처리 중이에요.')
 if(busy)return
 busy=true
 try{prepare?.();const r=await api(k,v.id,{...v,state,action:'save'});clear();go('#'+(back[k]||k)+(['magazine','notice','archive','calendar'].includes(k)?'/'+r.id:''))}finally{busy=false}
 }
 if(issue){
 btn(line,'미리보기',()=>{if(loading)throw Error('이미지 처리 중이에요.');f.hidden=true;preview.replaceChildren();btn(preview,'편집으로 돌아가기',()=>{preview.replaceChildren();f.hidden=false;top()});display(preview,k,v,opts);top()})
 for(const state of ['draft','private','public'])btn(line,states[state],()=>commit(state))
 }else btn(line,'저장',()=>commit('public'))
 btn(line,'닫기',routeShow,'quiet')
 btn(line,'작성 취소',()=>{if(confirm('작성 중인 내용을 지울까요?')){clear();routeShow()}},'quiet')
}
function copy(p){btn(p,'링크 복사',async x=>{try{await navigator.clipboard.writeText(location.href);x.textContent='복사 완료'}catch{prompt('링크 복사',location.href)}},'quiet')}
function noticeLine(p,x,staff){
 const link=a(p,x.title||'제목 없음','#notice/'+x.id,'entryLink')
 const info=[x.pin?'고정':'',x.topic||'공지',stamp(x.published||x.created),x.scope==='members'?'크루원':'',staff?states[x.state]:''].filter(Boolean)
 el(link,'small',info.join(' · '))
 if(x.published&&Date.now()-x.published<259200000)el(link,'small','NEW','fresh')
}
async function issues(ctx,k,id){
 const {p,staff}=ctx,cats=k==='magazine'?await api('category'):[]
 const list=await api(k,id)
 if(id){
 const x=list[0],tools=bar(p);a(tools,'← 목록','#'+k);copy(tools);admin(ctx,tools,k,x,cats)
 display(p,k,x,cats);return
 }
 if(staff){
 admin(ctx,bar(p),k,{},cats)
 if(k==='magazine'){
 const d=el(p,'details');el(d,'summary','카테고리 관리');admin(ctx,bar(d),'category')
 for(const c of cats){const row=bar(d);el(row,'span',c.title);admin(ctx,row,'category',c)}
 }}
 if(!list.length)el(p,'p',k==='magazine'?'아직 발행된 매거진이 없어요.':'등록된 공지가 없어요.','muted')
 if(k==='notice'){list.sort((a,b)=>Number(!!b.pin)-Number(!!a.pin)).forEach(x=>noticeLine(p,x,staff));return}
 for(const x of list){
 const row=a(p,'','#magazine/'+x.id,'entryLink')
 if(x.images?.length){const pic=el(row,'img');pic.alt='';pic.loading='lazy';loadPhoto(pic,x.images[0])}
 const title=el(row,'span',x.title||'제목 없음');el(title,'small',[cats.find(c=>c.id===x.parent)?.title,staff?states[x.state]:''].filter(Boolean).join(' · '))
 }
}
async function info(ctx){
 const {p}=ctx
 const [[total],events,records]=await Promise.all([api('amount'),api('history'),api('archive')])
 $('#total').textContent=Number(total.title).toLocaleString('ko-KR')+'원';admin(ctx,$('#total'),'amount',total)
 const line=bar(p);el(line,'h3','여운 연혁');admin(ctx,line,'history',{},records)
 const years={}
 for(const x of events.sort((a,b)=>b.date.localeCompare(a.date))){
 const y=x.date.slice(0,4)
 if(!years[y]){const d=years[y]=el(p,'details');el(d,'summary',y+'년')}
 const r=bar(years[y]);el(r,'small',x.date.slice(5).replace('-','.'))
 if(records.some(t=>t.id===x.ref))a(r,x.title+' ↗','#archive/'+x.ref)
 else el(r,'span',x.title)
 admin(ctx,r,'history',x,records)
 }
}
const expanded=new Set(JSON.parse(sessionStorage.getItem('yeounOpen')||'[]'))
async function archive(ctx,id){
 const {p}=ctx
 const [groups,list]=await Promise.all([api('group'),api('archive',id)])
 groups.reverse();list.reverse()
 if(id){
 const x=list[0],line=bar(p);a(line,'← 목차','#archive');copy(line);admin(ctx,line,'archive',x,groups)
 if(id==='nine'){const cover=a(p,'','#join','cover');el(cover,'small','MISSION 09');el(cover,'h3','여운크루 '+x.title);el(cover,'span','모집 안내 보기 →','textlink')}
 display(p,'archive',x);return
 }
 if(ctx.staff){const line=bar(p);admin(ctx,line,'group',{},groups);admin(ctx,line,'archive',{},groups)}
 function draw(root,g,i){
 const d=el(root,'details',null,g.parent?'season':'chapter'),s=el(d,'summary')
 if(!g.parent)el(s,'small',num(i+1))
 el(s,'span',g.title)
 const records=list.filter(x=>x.parent===g.id)
 if(g.parent)el(s,'sup',num(records.length))
 d.open=expanded.has(g.id)
 d.ontoggle=()=>{if(!d.isConnected)return;if(d.open)expanded.add(g.id);else expanded.delete(g.id);sessionStorage.setItem('yeounOpen',JSON.stringify([...expanded]))}
 const inner=el(d,'div',null,'chapterbody')
 if(ctx.staff){const tools=bar(inner);admin(ctx,tools,'group',g,groups);admin(ctx,tools,'archive',{parent:g.id},groups)}
 groups.filter(x=>x.parent===g.id).forEach((x,j)=>draw(inner,x,j))
 for(const x of records)a(inner,x.title+' ↗','#archive/'+x.id,'entryLink')
 }
 groups.filter(g=>!g.parent).forEach((x,i)=>draw(p,x,i))
}
let selected=now(),filterType='*'
const plus=(d,n)=>day(Date.parse(d)+n*86400000)
const diff=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/86400000)
function occurrence(x,when){
 if(x.date>when)return null
 let start=x.date
 const duration=diff(x.end,x.date)
 if(x.repeat==='month'||x.repeat==='year'){
  const [y,m]=when.split('-').map(Number),[,mo,da]=x.date.split('-').map(Number)
  const compute=(offset)=>{
   const month=x.repeat==='month'?m-offset:mo,year=x.repeat==='year'?y-offset:y
   return day(Date.UTC(year,month-1,Math.min(da,new Date(Date.UTC(year,month,0)).getUTCDate())))
  }
  start=compute(0)
  if(start>when)start=compute(1)
 }
 const end=plus(start,duration)
 return start>=x.date&&end>=when?{...x,start,finish:end}:null
}
function upcoming(events,count=3){
 const found=[],seen=new Set(),today=now()
 for(let i=0;i<=366&&found.length<count;i++){
 const when=plus(today,i)
 for(const x of events){
 if(seen.has(x.id))continue
 const match=occurrence(x,when)
 if(match){found.push({...match,when});seen.add(x.id)}
 }}
 for(const x of events)if(!seen.has(x.id)&&x.date>today)found.push({...x,when:x.date})
 return found.sort((x,y)=>x.when.localeCompare(y.when)||x.time.localeCompare(y.time)).slice(0,count)
}
function dot(p,t){
 const i=el(p,'i',null,'categoryDot');i.style.backgroundColor=t?.color||'#8b9199';i.title=t?.title||'미분류';return i
}
function calendarInputs(f,v,types,save){
 const cat=field(f,'카테고리',v,'type','select',[['','미분류'],...types.map(x=>[x.id,x.title])])
 const dates=el(f,'div',null,'datePair'),start=field(dates,'시작일',v,'date','date'),end=field(dates,'종료일',v,'end','date')
 const birthday=el(f,'div',null,'datePair')
 const parts=key=>Array.from({length:key},(_,i)=>[num(i+1),String(i+1)])
 const month=field(birthday,'생일 월',{month:v.birthMonth||v.date.slice(5,7)},'month','select',parts(12))
 const dd=field(birthday,'일',{dd:v.birthDay||v.date.slice(8)},'dd','select',parts(31))
 month.addEventListener('input',()=>v.birthMonth=month.value)
 dd.addEventListener('input',()=>v.birthDay=dd.value)
 const repeat=field(f,'반복',v,'repeat','select',[['none','반복 없음'],['month','매월 반복'],['year','매년 반복']])
 const whole=field(f,'종일 ',v,'allDay','checkbox'),time=field(f,'진행 시간',v,'time')
 const isBirth=()=>v.type==='cal-birthday'||types.find(t=>t.id===v.type)?.title==='생일'
 function sync(){
  dates.hidden=isBirth()&&v.repeat==='year';birthday.hidden=!dates.hidden
  time.parentElement.hidden=whole.checked
 }
 let previous=start.value
 start.addEventListener('input',()=>{if(v.end===previous||v.end<v.date)end.value=v.end=v.date;previous=v.date})
 cat.onchange=()=>{if(isBirth()){v.repeat=repeat.value='year';v.allDay=whole.checked=true}sync();save()}
 whole.onchange=repeat.onchange=()=>{sync();save()}
 sync()
 return ()=>{
  if(!birthday.hidden){
   const md=month.value+'-'+dd.value
   let yr=Number(now().slice(0,4));if(md==='02-29')while(new Date(Date.UTC(yr,2,0)).getUTCDate()!==29)yr--
   const date=yr+'-'+md
   if(isNaN(Date.parse(date))||day(Date.parse(date))!==date)throw Error('해당 월에 있는 날짜를 선택해 주세요.')
   v.date=v.end=date
  }
 }
}
async function calendar(ctx,id,when){
 const {p,staff}=ctx,[events,types]=await Promise.all([api('calendar'),api('caltype')])
 types.reverse()
 const getType=x=>types.find(t=>t.id===x.type)
 const focus=events.find(x=>x.id===id)
 if(id&&!focus)el(p,'p','삭제된 일정이에요.')
 if(focus){filterType='*';selected=when&&/^\d{4}-\d\d-\d\d$/.test(when)&&!isNaN(Date.parse(when))&&occurrence(focus,when)?when:upcoming([focus],1)[0]?.when||focus.date}
 if(!types.some(t=>t.id===filterType)&&filterType!=='')filterType='*'
 const host=el(p,'div',null,'agenda')
 function draw(){
 host.replaceChildren()
 const [y,m]=selected.split('-').map(Number)
 const move=n=>{selected=day(Date.UTC(y,m-1+n,1));draw()}
 const line=bar(host);line.classList.add('monthHead')
 btn(line,'‹',()=>move(-1),'quiet').setAttribute('aria-label','이전 달');el(line,'strong',y+'. '+num(m));btn(line,'›',()=>move(1),'quiet').setAttribute('aria-label','다음 달')
 btn(line,'오늘',()=>{selected=now();draw()},'quiet')
 btn(line,'＋ 일정 추가',()=>editor(ctx,'calendar',{date:selected,end:selected,type:filterType==='*'?'':filterType,repeat:filterType==='cal-birthday'?'year':'none',allDay:filterType==='cal-birthday'},types),'quiet')
 const opts=bar(host);opts.classList.add('filters')
 for(const t of [{id:'*',title:'전체'},...types,...events.some(x=>!getType(x))?[{id:'',title:'미분류'}]:[]]){
 const button=btn(opts,t.title,()=>{filterType=t.id;draw()},'quiet')
 if(t.id!=='*')button.prepend(dot(button,t))
 button.setAttribute('aria-pressed',String(t.id===filterType))
 }
 const filtered=events.filter(x=>filterType==='*'||(getType(x)?.id||'')===filterType)
 const on=d=>filtered.map(x=>occurrence(x,d)).filter(Boolean)
 const grid=el(host,'div',null,'month')
 for(const t of '일월화수목금토')el(grid,'small',t)
 for(let i=0;i<new Date(y,m-1,1).getDay();i++)el(grid,'span')
 for(let i=1;i<=new Date(y,m,0).getDate();i++){
 const d=selected.slice(0,8)+num(i),items=on(d)
 const b=btn(grid,i,()=>{selected=d;draw()},'day')
 b.setAttribute('aria-pressed',String(d===selected));b.setAttribute('aria-label',d+' 일정 '+items.length+'개')
 const dots=el(b,'span',null,'dots')
 for(const t of new Set(items.map(getType)))dot(dots,t)
 }
 el(host,'h4',selected.replaceAll('-','.'))
 const active=on(selected)
 if(!active.length)el(host,'small','등록된 일정이 없어요.')
 for(const x of active.sort((a,b)=>Number(b.id===id)-Number(a.id===id))){
 const d=el(host,'details');d.open=x.id===id||active.length===1
 const sum=el(d,'summary');dot(sum,getType(x));el(sum,'span',x.title)
 const desc=[getType(x)?.title||'미분류',x.start+(x.finish!==x.start?' ~ '+x.finish:''),x.allDay?'종일':x.time,{month:'매월 반복',year:'매년 반복'}[x.repeat]]
 el(d,'small',desc.filter(Boolean).join(' · '));if(x.body)el(d,'p',x.body)
 if(x.url)a(d,'관련 링크 ↗',x.url,'textlink')
 const row=bar(d)
 if(staff)btn(row,'수정',()=>editor(ctx,'calendar',x,types),'quiet')
 if(staff||x.mine)btn(row,'삭제',async()=>{if(confirm(['month','year'].includes(x.repeat)?'반복되는 일정을 모두 삭제할까요?':'일정을 삭제할까요?')){await api('calendar',x.id,{action:'delete',updated:x.updated});go('#calendar')}},'quiet')
 }
 }
 draw()
}
async function calendarAdmin(ctx){
 if(!ctx.staff)return
 const types=await api('caltype'),root=ctx.p
 admin(ctx,bar(root),'caltype')
 for(const t of types.reverse()){
 const row=bar(root);dot(row,t);el(row,'span',t.title);admin(ctx,row,'caltype',t)
 }
}
function showJoin(page,v){
 page.replaceChildren()
 const head=el(page,'div',null,'top')
 el(head,'h2','Join');el(head,'span',v.label)
 el(page,'p',v.title,'lead')
 if(v.image)img(page,v.image)
 const text=el(page,'p',null,'copy')
 el(text,'span',{'모집 중':'현재 모집 중입니다.','모집 예정':'모집 예정입니다.','모집 종료':'모집이 종료되었습니다.'}[v.status])
 if(v.start||v.end)el(text,'span',[v.start||'시작일 미정',v.end||'종료일 미정'].join(' ~ '))
 if(v.guide)el(text,'span',v.guide)
 if(v.body)el(page,'p',v.body,'copy joinBody')
 if(v.url)a(page,v.button?v.caption||'모집 안내':v.url,v.url,v.button?'btn joinLink':'textlink joinLink')
}
async function joinAdmin(host){
 const area=el(host,'div',null,'hub')
 const state=await api('join','edit')
 const v=state.draft||state.live
 const f=el(area,'fieldset',null,'compose joinEdit')
 el(f,'h3','JOIN 관리')
 if(state.draft)el(f,'small','임시저장한 내용을 불러왔어요.')
 field(f,'모집 상태',v,'status','select',['모집 중','모집 예정','모집 종료'].map(x=>[x,x]))
 field(f,'모집명',v,'label')
 field(f,'제목',v,'title','area')
 field(f,'모집 안내 문구',v,'guide','area')
 field(f,'본문',v,'body','area')
 field(f,'모집 시작일',v,'start','date')
 field(f,'모집 종료일',v,'end','date')
 const holder=el(f,'div')
 function thumbnail(){
  holder.replaceChildren()
  if(v.image){
   img(holder,v.image)
   btn(holder,'이미지 삭제',()=>{if(confirm('이미지를 삭제할까요?')){v.image='';thumbnail()}},'quiet')
  }
  const pick=el(el(holder,'label',v.image?'이미지 교체':'이미지 등록'),'input')
  pick.type='file';pick.accept='image/jpeg,image/png,image/webp'
  pick.onchange=async()=>{
   const file=pick.files[0];if(!file)return
   f.disabled=true
   try{
    if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error()
    const image=await resize(file,800000)
    if(!image.startsWith('data:image/webp;'))throw Error()
    v.image=image;thumbnail()
   }catch{alert('이미지를 불러오지 못했어요. JPG, PNG, WebP 사진을 다시 선택해 주세요.')}
   finally{pick.value='';f.disabled=false}
  }
 }
 thumbnail()
 const url=field(f,'외부 링크',v,'url','url')
 const check=field(f,'버튼 표시',v,'button','checkbox')
 const caption=field(f,'버튼 문구',v,'caption')
 check.onchange=()=>caption.parentElement.hidden=!check.checked
 check.onchange()
 const actions=bar(f),out=el(f,'output')
 async function save(action){
  if(f.disabled)return
  f.disabled=true;out.textContent='저장 중…'
  try{
   const result=await api('join','',{action,rev:state.rev,value:v})
   state.rev=result.rev
   out.textContent=action==='draft'?'임시저장했어요.':'공개 페이지에 반영했어요.'
   if(action==='publish')f.querySelector('small')?.remove()
  }finally{f.disabled=false;if(out.textContent==='저장 중…')out.textContent='저장하지 못했어요.'}
 }
 btn(actions,'임시저장',()=>save('draft'))
 btn(actions,'미리보기',()=>{
  if(v.url&&(!url.validity.valid||!/^https?:\/\//i.test(v.url)))throw Error('외부 링크를 확인해 주세요.')
  const page=$('#join'),crew=$('#crew'),main=$('main'),pos=main.scrollTop
  showJoin(page,v);crew.hidden=true;page.hidden=false;top()
  const back=btn(page,'편집으로 돌아가기',()=>{
   removeEventListener('hashchange',clear,true);clear();crew.hidden=false;main.scrollTop=pos
  },'btn joinBack')
  function clear(){page.replaceChildren();page.hidden=true}
  addEventListener('hashchange',clear,{once:true,capture:true})
  back.focus({preventScroll:true})
 })
 btn(actions,'저장 및 공개',()=>save('publish'))
}
window.yeounMember={joinAdmin,api,calendar,calendarAdmin,upcoming,dot}

const anonymousName=(n=1,dear=false)=>'여우닝 '+num(Number(n)+Number(dear))
function messageForm(ctx,root,k,post,reply,parent='',editing=false){
 const dear=k==='dear',id=post?.id||'',rid=reply?.id,full=!post||editing&&!reply
 const [v,save,clear]=draft(ctx.key+k+id+(rid||parent)+(editing?'edit':'new'),editing?{title:post.title,body:(reply||post).body,url:post.url}:{})
 const f=el(root,'form',null,'compose');f.oninput=save;f.onsubmit=e=>e.preventDefault()
 if(full&&dear){
 const types=['소재·아이디어','캐릭터','세계관·설정','스토리·전개','문체·표현','기타 창작 고민']
 field(f,'고민 유형',v,'topic','select',[['','선택'],...types.map(t=>[t,t])])
 }
 if(full)field(f,'제목',v,'title')
 const input=field(f,full?(dear?'창작 고민':'작품에 대한 고민'):dear?'여운의 답장':parent?'대댓글':'익명 합평',v,'body','area')
 if(full)field(f,'작품 링크 (선택)',v,'url','url')
 if(full&&dear)el(f,'p','모든 고민은 익명으로 접수되며, 등록 즉시 공개됩니다. 여운 크루원들이 자율적으로 답변하는 공간으로, 모든 고민에 대한 답변을 보장하지는 않습니다.\n미공개 작품의 핵심 설정이나 개인정보 등 공개를 원하지 않는 내용은 적지 말아 주세요.','note')
 const row=bar(f)
 btn(row,editing?'수정 저장':full?(dear?'여운에게 편지 보내기':'합평 요청하기'):dear?'답장 등록':parent?'답글 등록':'합평 등록',async()=>{
 const out=await api(k,id,{title:v.title,topic:v.topic,body:v.body,url:v.url,parent,rid,action:editing?'edit':full?'create':'reply'})
 clear();go('#'+k+'/'+out.id)
 })
 if(!full&&!editing){
 f.classList.add('replyForm')
 const to=el(f,'div',null,'replyTarget')
 if(parent){
 const person=post.replies.find(v=>v.id===parent)
 el(to,'span',anonymousName(person.num,dear)+'님에게 답글')
 btn(to,'취소',()=>{f.remove();messageForm(ctx,root,k,post)},'quiet')
 }
 const face=el(f,'span',null,'anonFace composeFace')
 f.prepend(to,face);input.placeholder=dear?'답장을 남겨주세요':'익명으로 합평을 남겨주세요'
 input.parentElement.firstChild.remove();input.setAttribute('aria-label',input.placeholder)
 window.crewDock(f,root)
 }
 if(editing||full)btn(row,'닫기',()=>f.remove(),'quiet')
 if(parent||editing)input.focus()
}
async function discussions(ctx,k,id,target){
 const {p,member,staff}=ctx,dear=k==='dear'
 if(!dear&&!member){
 p.replaceChildren();el(p,'small','MEMBERS ONLY');el(p,'h2','익명 합평실');el(p,'p','여운 크루원만 확인할 수 있는 페이지입니다.');el(p,'p','서로의 이야기가 조금 더 좋은 이야기가 될 수 있도록.','note')
 if(!ctx.logged)a(bar(p),'로그인','#crew','btn');return
 }
 if(!id){
 if(dear){el(p,'p','쓰다가 막힌 당신에게.','lead');el(p,'p','혼자서는 풀리지 않는 이야기가 있다면 여운에게 들려주세요.')}
 else el(p,'p','합평받고 싶은 글이나 창작 고민을 남겨 주세요. 작품 링크는 선택 사항이에요. 모든 합평은 익명으로 진행됩니다.\n작품 링크를 열면 외부 플랫폼의 작가명이 보일 수 있어요.','note')
 const controls=bar(p),area=el(p,'div')
 btn(controls,dear?'고민 남기기':'합평 요청',()=>{if(area.firstChild)area.replaceChildren();else messageForm(ctx,area,k)})
 for(const t of await api(k)){
 const line=a(p,(t.hidden?'[숨김] ':'')+t.title,'#'+k+'/'+t.id,'entryLink')
 el(line,'small',(t.topic||anonymousName())+' · '+stamp(t.created)+' · '+(dear?'답장 ':'합평 ')+t.n)
 }
 return
 }
 const t=await api(k,id),path='#'+k+'/'+id
 a(bar(p),'← 목록','#'+k)
 const root=el(p,'div',null,'reading'),composeArea=el(p,'div')
 function actions(root,r){
 const obj=r||t,buttons=bar(root),area=el(root,'div')
 const open=(editing,parent)=>{area.replaceChildren();messageForm(ctx,area,k,t,editing?r:null,parent,editing)}
 if(r){buttons.classList.add('talkTools');el(buttons,'small',new Date(r.created).toLocaleString('ko-KR',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}))}
 if(!dear&&r&&!r.parent)btn(buttons,'답글',()=>{composeArea.replaceChildren();messageForm(ctx,composeArea,k,t,null,r.id)},'quiet')
 if(obj.mine)btn(buttons,'수정',()=>open(true,''),'quiet')
 if(staff&&dear)btn(buttons,obj.hidden?'다시 공개':'숨김',async()=>{await api(k,id,{action:'hide',rid:r?.id});routeShow()},'quiet')
 if(staff||obj.mine)btn(buttons,'삭제',async()=>{if(confirm('삭제할까요?')){await api(k,id,{action:'delete',rid:r?.id});go(r?path:'#'+k)}},'quiet')
 }
 el(root,'small',(t.hidden?'숨김 · ':'')+(dear?t.topic+' · ':'')+anonymousName()+' · '+stamp(t.created))
 el(root,'h3',t.title);el(root,'p',t.body);if(t.url)a(root,'작품 보기 ↗',t.url,'textlink')
 actions(root)
 let anchor
 function draw(r){
 const item=el(p,'div',null,'answer'+(r.parent?' nested':''))
 if(!r.body){el(item,'small','삭제된 합평입니다.');return}
 if(r.id===target)anchor=item
 item.classList.add('talk');el(item,'span',null,'anonFace');el(item,'strong',(r.hidden?'숨김 · ':'')+anonymousName(r.num,dear))
 el(item,'p',r.body);actions(item,r)
 }
 for(const r of t.replies.filter(x=>!x.parent)){draw(r);t.replies.filter(x=>x.parent===r.id).forEach(draw)}
 p.append(composeArea);if(member&&!t.hidden)messageForm(ctx,composeArea,k,t)
 if(target){if(anchor)anchor.scrollIntoView({block:'center'});else el(p,'p','삭제된 댓글이에요.')}
}
async function personal(ctx,k){
 const {p}=ctx
 a(bar(p),'← 마이페이지','#crew')
 const list=await api(k)
 if(k==='mine'){
 el(p,'h3','요청한 합평');for(const x of list.posts)a(p,x.title,'#feedback/'+x.id,'entryLink')
 el(p,'h3','작성한 합평');for(const x of list.replies)a(p,x.title+' · '+x.body,'#feedback/'+x.id+'/'+x.response,'entryLink')
 return
 }
 if(!list.length)el(p,'p','받은 알림이 없어요.')
 if(list.some(x=>!x.seen))btn(bar(p),'전체 읽음',async()=>{await api(k,'',{action:'read'});routeShow()},'quiet')
 for(const x of list){
 const row=el(p,'div',null,'entryLink'+(x.seen?' seen':''))
 const read=()=>api(k,String(x.id),{action:'read'})
 btn(row,x.label,async()=>{await read();go(x.path)},'quiet')
 el(row,'small',new Date(x.created).toLocaleString('ko-KR',{timeZone:'Asia/Seoul'}))
 if(!x.seen)btn(row,'읽음',async()=>{await read();routeShow()},'quiet')
 }
}
async function updateBell(){
 const meta=await api('meta'),bell=$('#bell')
 bell.hidden=!meta.member;bell.querySelector('small').textContent=meta.unread||''
 return meta
}
window.updateBell=()=>updateBell().catch(()=>{})
setInterval(()=>{if(!document.hidden)window.updateBell()},60000)
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
let generation=0
for(const page of document.querySelectorAll('section')){
 page.addEventListener('show',async()=>{
 const token=++generation,k=page.id,[,id,target]=route()
 if(k==='join'){
  page.replaceChildren()
  try{const v=await api('join');if(token===generation)showJoin(page,v)}
  catch(e){if(token===generation)btn(page,'다시 불러오기',routeShow)}
  window.updateBell();return
 }
 if(k==='crew'||k==='owner')return
 if(!titles[k]&&k!=='info'&&k!=='home'){window.updateBell();return}
 const host=k==='info'?$('#history'):k==='home'?$('#latest'):page
 host.replaceChildren()
 const p=el(host,'div',null,'hubBody')
 if(titles[k]){el(el(p,'div',null,'top'),'h2',titles[k]);document.title='YEOUN — '+titles[k]}
 try{
 const ctx={...await updateBell(),p}
 if(token!==generation)return
 if(k==='home'){const [x]=await api('latest');if(x)noticeLine(p,x,false)}
 if(k==='info')await info(ctx)
 if(k==='archive')await archive(ctx,id)
 if(['notice','magazine'].includes(k))await issues(ctx,k,id)
 if(['feedback','dear'].includes(k))await discussions(ctx,k,id,target)
 if(['mine','inbox'].includes(k))await personal(ctx,k)

 }catch(e){if(k!=='home'){el(p,'p',e.message);if(id)a(p,'← 목록','#'+k)}}
 })
}
})()

