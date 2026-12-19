(()=>{
const root=document.querySelector('#blog'),main=document.querySelector('main')
const labels={mine:'내가 발행한 포스팅',private:'비공개 포스팅',draft:'임시저장한 글',later:'예약 발행한 글',replies:'내 블로그 댓글',saved:'스크랩한 글',following:'구독 중인 작성자',series:'내 시리즈',manage:'포스팅 관리',feed:'구독 피드'}
const scopes={public:'전체 공개',members:'크루원 공개',private:'비공개'}
const el=(p,t,text,cl)=>{const x=document.createElement(t);if(text!=null)x.textContent=text;if(cl)x.className=cl;p.append(x);return x}
const a=(p,text,href,cl)=>{const x=el(p,'a',text,cl);x.href=href;return x}
function btn(p,text,fn,cl){
 const b=el(p,'button',text,cl);b.type='button'
 b.onclick=async e=>{if(b.disabled)return;b.disabled=true;try{await fn(e)}catch(err){alert(err.message)}finally{b.disabled=false}}
 return b
}
const bar=(p,cl='')=>el(p,'div',null,'br '+cl)
const field=(p,label,value='',type='text')=>{const l=el(p,'label',label),i=el(l,type==='area'?'textarea':'input');if(type!=='area')i.type=type;i.value=value;i.setAttribute('aria-label',label);return i}
function select(p,label,items,value){
 const s=el(p,'select');s.title=label;s.setAttribute('aria-label',label)
 for(const [v,t] of Object.entries(items))s.add(new Option(t,v))
 if(value!==undefined)s.value=value
 return s
}
const day=(t,full=false)=>new Date(t).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit',...full?{hour:'2-digit',minute:'2-digit'}:{}})
const stamp=t=>new Date(t+32400000).toISOString().slice(0,16)
const hash=(mode,id='',cid='')=>'#blog/'+mode+(id?'/'+id:'')+(cid?'/'+cid:'')
const uuid=()=>crypto.randomUUID()
const call=async(op,params={},post=false)=>{
 const data={...params,k:'blog',op}
 const res=await (typeof yeounFetch==='function'?yeounFetch:fetch)('/api/hub?'+(post?'k=blog':new URLSearchParams(data)),post?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{cache:'no-store'}).catch(()=>null)
 const r=await res?.json().catch(()=>null)
 if(!res?.ok||!r)throw Error(r?.error||'연결을 확인한 뒤 다시 시도해 주세요.')
 return r
}
const send=(op,p)=>call(op,p,true)
let ctx,cleanUp,dirty=false,version=0,here='',media=new Map()
const catMap=()=>Object.fromEntries(ctx.settings.cats.map(c=>[c.id,c.name]))
const nav=path=>{if(location.hash===path)show();else location.hash=path}
const refresh=()=>show(true)
function photo(p,file,id,cl,alt='본문 이미지',zoom=true){
 const img=el(p,'img',null,cl);img.alt=alt;img.loading='lazy';img.decoding='async'
 const key=id+'/'+file
 const load=()=>{
 if(!media.has(key))media.set(key,call(id?'image':'avatar',id?{id,file}:{id:file}).then(x=>x.src))
 media.get(key).then(src=>{img.src=src}).catch(()=>{media.delete(key);if(!id)img.src='yeoun.png';else img.alt='사진을 불러오지 못했어요.'})
 }
 if('IntersectionObserver'in window){const io=new IntersectionObserver(entries=>{if(entries.some(x=>x.isIntersecting)){io.disconnect();load()}},{rootMargin:'350px'});io.observe(img)}else load()
 if(zoom)img.onclick=()=>{if(!img.src)return;const d=el(document.body,'dialog',null,'zoom');el(d,'img').src=img.src;d.onclick=()=>d.close();d.onclose=()=>d.remove();d.showModal()}
 return img
}
function author(p,x){
 const l=ctx.member?a(p,'',hash('author',x.author),'bperson'):el(p,'span',null,'bperson')
 if(x.avatar)photo(l,x.avatar,'','bface',x.name,false)
 else el(l,'img',null,'bface fallback').src='yeoun.png'
 el(l,'span',x.name);return l
}
function sub(p,x){
 if(ctx.member&&ctx.who.author!==x.author){
 const b=btn(p,x.following?'구독 중':'구독',async()=>{await send('follow',{id:x.author,on:!x.following});x.following=!x.following;b.textContent=x.following?'구독 중':'구독';if(here==='#blog/following')refresh()},'outline')
 }
}
function actions(p,x,detail=false){
 const row=bar(p,'reactions')
 const link=hash('p',x.id),open=x.scope!=='private'&&!x.hidden&&x.at<=Date.now()
 const heart=()=> (x.liked?'♥ ':'♡ ')+x.likes
 if(ctx.member&&!x.mine&&open){
 const b=btn(row,heart(),async()=>{await send('like',{id:x.id,on:!x.liked});x.likes+=x.liked?-1:1;x.liked=!x.liked;b.textContent=heart()});b.title='공감'
 }else el(row,'span',heart())
 if(detail)el(row,'span','댓글 '+x.comments);else a(row,'댓글 '+x.comments,link+'/comments')
 if(detail||x.mine||here.startsWith('#blog/author/'))el(row,'span','조회 '+x.views)
 if(ctx.member&&open){const b=btn(row,x.saved?'✓ 스크랩':'스크랩',async()=>{await send('save',{id:x.id,on:!x.saved});x.saved=!x.saved;b.textContent=x.saved?'✓ 스크랩':'스크랩';if(!x.saved&&here==='#blog/saved')refresh()},'push')}
 if(detail&&open)btn(row,'공유',async()=>{const url=new URL(link,location.href).href;if(navigator.share){try{await navigator.share({url,title:x.title})}catch(e){if(e.name!=='AbortError')throw e}}else{try{await navigator.clipboard.writeText(url);alert('링크를 복사했어요.')}catch{prompt('링크 복사',url)}}})
 if(detail&&open)btn(row,'링크 복사',async()=>{const u=new URL(link,location.href).href;try{await navigator.clipboard.writeText(u);alert('링크를 복사했어요.')}catch{prompt('링크 복사',u)}})
}
function manage(p,x,admin=false){
 const row=bar(p,'tools')
 if(x.mine&&!admin)a(row,'수정',hash(x.kind==='series'?'collection':'edit',x.id))
 const act=async(op,label)=>{
 if(op==='remove'&&!confirm('삭제할까요?'+(x.kind==='series'?' 포스팅은 유지됩니다.':'')))return
 const reason=admin?prompt(label+' 사유')?.trim():''
 if(admin&&!reason)return
 await send(op,{id:x.id,rev:x.rev,reason})
 nav(hash(admin?'manage':x.kind==='series'?'series':x.kind==='draft'?'draft':'mine'))
 }
 if(admin)btn(row,x.hidden?'복구':'숨김',()=>act(x.hidden?'restore':'hide',x.hidden?'복구':'숨김'))
 btn(row,'삭제',()=>act('remove','삭제'))
}
function item(p,x,mode){
 const r=el(p,'article',null,'bitem')
 if(mode==='following'){const line=bar(r);author(line,x);sub(line,{...x,following:true});return}
 if(mode==='replies'){a(r,x.title,hash('p',x.post,x.id),'bt');el(r,'p',x.body);el(r,'small',day(x.at));return}
 const by=bar(r,'by');author(by,x);el(by,'small',day(x.at,mode==='later'))
 el(by,'small',[catMap()[x.cat],x.hidden?'숨김':x.scope==='members'?'크루원 공개':x.scope==='private'&&x.kind==='post'?'비공개':''].filter(Boolean).join(' · '))
 const l=a(r,'',hash(x.kind==='draft'?'edit':'p',x.id),'extract')
 const text=el(l,'div');el(text,'strong',x.title||'제목 없는 글','bt');if(x.excerpt)el(text,'p',x.excerpt)
 if(x.cover)photo(l,x.cover,x.id,'thumb','대표 사진',false)
 if(x.kind==='post')actions(r,x)
 if(mode==='manage'||x.mine&&['mine','draft','private','later','series'].includes(mode))manage(r,x,mode==='manage')
}
function banner(p){
 const b=el(p,'div',null,'bbanner')
 if(ctx.settings.cover)photo(b,ctx.settings.cover,'setup','backdrop','배너',false)
 el(b,'span','YEOUN BLOG');el(b,'h2',ctx.settings.title)
}
async function listing(p,mode,id){
 const isFeed=['','feed','manage','author','saved','mine','private','later','draft'].includes(mode)
 if(!mode||mode==='feed')banner(p)
 else if(labels[mode])el(p,'h2',labels[mode])
 if(mode==='series')a(p,'＋ 시리즈 만들기','#blog/collection','outline')
 const intro=el(p,'div')
 let cat='',offset=0,seq=0,sort,dayField
 const search=el(p,'form',null,'bsearch');search.hidden=mode!=='manage'
 const q=field(search,'검색어');q.placeholder='제목, 본문, 필진, 해시태그';q.maxLength=100
 const ok=el(search,'button','검색');ok.type='submit'
 let writer
 if(mode==='manage'){writer=field(search,'작성자');dayField=field(search,'날짜','','date')}
 search.onsubmit=e=>{e.preventDefault();load()}
 if(isFeed){
 const tabs=bar(p,'categories')
 for(const [v,t] of Object.entries({'':'전체',...catMap()})){
 const b=btn(tabs,t,()=>{cat=v;tabs.querySelectorAll('button').forEach(n=>n.classList.toggle('on',n===b));return load()},v?'':'on')
 }
 if(ctx.member&&(!mode||mode==='feed'))a(tabs,mode?'전체 피드':'구독 피드',mode?'#blog':'#blog/feed','push')
 sort=select(tabs,'정렬',{new:'최신순',hot:'인기순'});sort.onchange=()=>load()
 }
 const results=el(p,'div'),more=btn(p,'더 불러오기',()=>load(true),'more');more.hidden=true
 async function load(append=false){
 const n=++seq
 if(!append){offset=0;results.textContent='불러오는 중…';more.hidden=true}
 try{
 const data=await call('list',{mode,id,cat,sort:sort?.value||'',day:dayField?.value||'',writer:writer?.value||'',q:q.value.trim(),offset})
 if(n!==seq||!p.isConnected)return
 if(!append)results.replaceChildren()
 if(mode==='mine'||mode==='manage'){intro.textContent='총 '+data.total+'편'}
 if(data.person){
 intro.replaceChildren();intro.className='crewProfile'
 const by=bar(intro,'writer');author(by,data.person);el(by,'small',data.person.role);el(by,'small','포스팅 '+data.total);sub(by,data.person)
 if(data.person.bio)el(intro,'p',data.person.bio)
 }
 for(const x of data.items)item(results,x,mode)
 offset+=data.items.length;more.hidden=!(offset<data.total)
 if(!offset)el(results,'p',q.value||cat?'검색 결과가 없어요.':!mode?'아직 발행된 글이 없어요.':'아직 내역이 없어요.','empty')
 }catch(e){if(!append)results.textContent=e.message;else alert(e.message)}
 }
 if(sessionStorage.getItem('blog-search')&&mode===''){sessionStorage.removeItem('blog-search');search.hidden=false;q.focus()}
 await load()
}
function openSearch(){
 const s=root.querySelector('.bsearch')
 if(!s||!['#blog','#blog/','#blog/manage'].includes(here)){sessionStorage.setItem('blog-search','1');nav('#blog');return}
 s.hidden=!s.hidden;if(!s.hidden)s.querySelector('input').focus()
}
function renderTree(p,nodes,id,editing=false){
 for(const x of nodes){
 if(typeof x==='string'){p.append(document.createTextNode(x));continue}
 if(x.t==='video'||x.t==='figure'){
 const fig=el(p,'figure');fig.contentEditable='false';fig.dataset.kind=x.t;fig.dataset.file=x.id
 fig.style.textAlign=x.s?.textAlign||'center'
 if(x.t==='video'){
 const frame=el(fig,'iframe');frame.src='https://www.youtube-nocookie.com/embed/'+encodeURIComponent(x.id);frame.allowFullscreen=true;frame.loading='lazy';frame.title='YouTube'
 }else{
 photo(fig,x.id,id,'illustration',x.caption||'본문 사진',!editing).style.width=(x.width||100)+'%'
 el(fig,'figcaption',x.caption||'')
 }
 continue
 }
 const node=el(p,x.t);Object.assign(node.style,x.s)
 if(x.t==='a'){node.href=x.url;node.target='_blank';node.rel='noopener noreferrer nofollow'}
 if(x.variant)node.dataset.variant=x.variant
 renderTree(node,x.c||[],id,editing)
 }
}
function bodyView(p,x){
 const head=el(p,'div',null,'bheading')
 el(head,'small',[catMap()[x.cat],scopes[x.scope],x.hidden?'숨김':''].filter(Boolean).join(' · '))
 el(head,'h2',x.title||'제목 없는 글')
 if(x.subtitle)el(head,'p',x.subtitle)
 const row=bar(head,'by');author(row,x);el(row,'small',day(x.at,true))
 if(x.cover&&!JSON.stringify(x.body).includes(x.cover))photo(p,x.cover,x.id,'heroPhoto','대표 사진')
 renderTree(el(p,'div',null,'prose'),x.body,x.id)
 const tags=bar(p,'tags');for(const tag of x.tags.split(/[\s,#]+/).filter(Boolean))el(tags,'span','#'+tag)
}
function thread(p,x,items,target){
 const area=el(p,'div',null,'breplies');el(area,'h3','댓글 '+x.comments)
 function composer(host,parent='',r=null){
 if(!r)area.querySelector('.mainReply')?.remove()

 const f=el(host,'form',null,'respond'),cid=r?.id||uuid()
 if(!r){
 f.classList.add('mainReply','replyForm')
 const to=el(f,'div',null,'replyTarget')
 if(parent){el(to,'span',items.find(v=>v.id===parent).name+'님에게 답글');btn(to,'취소',()=>{const draft=text.value;composer(area).querySelector('textarea').value=draft})}
 author(f,ctx.who).classList.add('composeFace')

 }
 const text=field(f,r?'수정':parent?'답글':'댓글',r?.body||'','area');text.required=true;text.maxLength=4000
 if(!r){text.parentElement.firstChild.remove();text.placeholder='댓글을 남겨주세요';window.crewDock(f,area)}
 const b=el(f,'button',r?'수정 완료':'등록');b.type='submit'
 f.onsubmit=async e=>{e.preventDefault();if(b.disabled)return;b.disabled=true;try{await send(r?'editComment':'comment',{id:x.id,cid,parent,text:text.value});nav(hash('p',x.id,cid))}catch(err){alert(err.message)}finally{b.disabled=false}}
 return f
 }
 if(ctx.member&&x.allow&&!x.hidden&&x.scope!=='private'&&x.at<=Date.now())composer(area)
 else if(!x.allow)el(area,'small','댓글 작성이 닫혀 있어요.')
 let anchor=target==='comments'?area:null
 function draw(r){
 const block=el(area,'div',null,'reply'+(r.parent?' nested':''))
 if(r.id===target)anchor=block
 if(!r.body){el(block,'small','삭제된 댓글입니다.');return}
 block.classList.add('talk');author(block,r)
 el(block,'p',r.body)
 const tools=bar(block,'tools'),box=el(block,'div')
 tools.classList.add('talkTools');el(tools,'small',day(r.at,true))
 const toggle=edit=>{if(!edit){
 const old=area.querySelector('.mainReply textarea')?.value||''
 const input=composer(area,r.id).querySelector('textarea');input.value=old;input.focus();return}
 if(box.childElementCount){box.replaceChildren();return}composer(box,r.id,edit?r:null).querySelector('textarea').focus()}
 if(!r.parent&&ctx.member&&x.allow&&!x.hidden&&x.scope!=='private')btn(tools,'답글',()=>toggle(false))
 if(r.mine)btn(tools,'수정',()=>toggle(true))
 if(r.mine||ctx.staff&&x.scope!=='private')btn(tools,'삭제',async()=>{
 if(!confirm('댓글을 삭제할까요?'))return
 const reason=r.mine?'':prompt('처리 사유')?.trim();if(!r.mine&&!reason)return
 await send('deleteComment',{id:x.id,cid:r.id,reason});refresh()
 })
 }
 for(const r of items.filter(r=>!r.parent)){draw(r);for(const child of items.filter(v=>v.parent===r.id))draw(child)}
 if(anchor)requestAnimationFrame(()=>anchor.scrollIntoView({block:'center'}))
}
async function detail(p,id,target){
 const {p:x,series,replies,more}=await call('detail',{id})
 if(x.kind==='draft'){nav(hash('edit',id));return}
 document.title=x.title+' · yeoun blog.'
 if(x.kind==='post'){
 bodyView(p,x);actions(p,x,true)
 if(x.mine||ctx.staff&&x.scope!=='private'&&x.at<=Date.now())manage(p,x,!x.mine)
 }else if(x.mine)manage(p,x)
 if(series){
 const box=el(p,'div',null,'seriesInfo')
 if(series.cover)photo(box,series.cover,series.id,'seriesCover','시리즈 대표 이미지')
 el(box,'small','SERIES');a(box,series.title,hash('p',series.id),'bt')
 if(series.plain)el(box,'p',series.plain)
 const i=series.parts.findIndex(v=>v.id===id),row=bar(box)
 if(i>0)a(row,'← 이전 편',hash('p',series.parts[i-1].id))
 if(i>=0&&i+1<series.parts.length)a(row,'다음 편 →',hash('p',series.parts[i+1].id),'push')
 const list=el(box,'details');el(list,'summary','시리즈 전체 보기');list.open=x.kind==='series'
 for(const v of series.parts)a(list,v.title,hash('p',v.id),'bline')
 }
 if(x.kind==='post'){
 thread(p,x,replies,target)
 if(more.length){const other=el(p,'h3');if(ctx.member)a(other,x.name,hash('author',x.author));else other.textContent=x.name;other.append('의 다른 글');for(const v of more)a(p,v.title,hash('p',v.id),'bline')}
 }
}
async function upload(file){
 if(!file.type.startsWith('image/')||file.type.includes('svg')||file.size>25000000)throw Error('25MB 이하의 사진을 선택해 주세요.')
 const image=await createImageBitmap(file).catch(()=>{throw Error('JPG 또는 PNG 사진으로 다시 선택해 주세요.')})
 const canvas=document.createElement('canvas'),scale=Math.min(1,1900/Math.max(image.width,image.height))
 canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale)
 const c=canvas.getContext('2d');c.fillStyle='white';c.fillRect(0,0,canvas.width,canvas.height);c.drawImage(image,0,0,canvas.width,canvas.height);image.close()
 let src
 for(const quality of [.88,.76,.62,.48,.33]){src=canvas.toDataURL('image/jpeg',quality);if(src.length<=1250000)break}
 const {file:id}=await send('upload',{src})
 return {src,id}
}
function picker(p,label,on,multiple=false){
 const input=el(p,'input');input.type='file';input.accept='image/*';input.hidden=true;input.multiple=multiple
 const b=btn(p,label,()=>input.click())
 input.onchange=async()=>{if(!input.files.length)return;b.disabled=true;b.dataset.pending='1';b.textContent='올리는 중…'
 try{for(const file of input.files)await on(await upload(file))}
 catch(e){alert(e.message)}finally{input.value='';delete b.dataset.pending;b.disabled=false;b.textContent=label}}
 return b
}
function coverBox(p,obj,changed){
 const r=bar(p,'coverBox')
 const draw=()=>{
 r.replaceChildren()
 if(obj.cover)photo(r,obj.cover,obj.id,'thumb','대표 사진')
 picker(r,obj.cover?'사진 변경':obj.id==='setup'?'배너 이미지':'대표 이미지',({id,src})=>{media.set(obj.id+'/'+id,Promise.resolve(src));obj.cover=id;draw();changed()})
 if(obj.cover)btn(r,'제거',()=>{obj.cover='';draw();changed()})
 };draw();return draw
}
async function setup(p){
 const conf=structuredClone(ctx.settings);conf.id='setup';conf.moves={}
 const cats=conf.cats
 el(p,'h2','블로그 설정')
 const title=field(p,'배너 문구',conf.title);coverBox(p,conf,()=>{})
 el(p,'h3','카테고리')
 const list=el(p,'div')
 function draw(){
 list.replaceChildren()
 cats.forEach((x,i)=>{
 const r=bar(list,'catEdit'),name=field(r,'이름',x.name)
 name.oninput=()=>x.name=name.value
 for(const [d,t] of [[-1,'↑'],[1,'↓']])if(cats[i+d])btn(r,t,()=>{cats.splice(i,1);cats.splice(i+d,0,x);draw()})
 if(cats.length>1)btn(r,'삭제',()=>{if(confirm('카테고리를 삭제하고 글을 옮길까요?')){cats.splice(i,1);draw()}})
 })
 for(const x of ctx.settings.cats.filter(v=>!cats.some(c=>c.id===v.id))){
 const r=bar(list);el(r,'span',x.name+'의 글 이동 →')
 const s=select(r,'옮길 곳',Object.fromEntries(cats.map(c=>[c.id,c.name||'새 카테고리'])))
 if(cats.some(c=>c.id===conf.moves[x.id]))s.value=conf.moves[x.id]
 s.onchange=()=>conf.moves[x.id]=s.value;s.onchange()
 }
 }
 draw();btn(p,'＋ 카테고리',()=>{cats.push({name:'',id:uuid()});draw()})
 btn(p,'저장',async()=>{conf.title=title.value;await send('setup',conf);nav('#blog')},'solid')
}
async function collection(p,id){
 const current=id?await call('detail',{id}):null;const x=current?current.p:{id:uuid(),rev:0}
 if(id&&(!x.mine||x.kind!=='series'))throw Error('본인 시리즈만 편집할 수 있어요.')
 el(p,'h2','시리즈 편집')
 const title=field(p,'시리즈 제목',x.title),intro=field(p,'소개',x.excerpt,'area')
 if(id)intro.value=current.series?.plain||''
 coverBox(p,x,()=>{})
 btn(p,'저장',async()=>{await send('write',{kind:'series',title:title.value,intro:intro.value,id:x.id,rev:x.rev,cover:x.cover,body:[]});nav('#blog/series')},'solid')
}
const allowed='p div span font b strong i em u s strike br h2 h3 ul ol li blockquote hr table tbody thead tr td th a'.split(' ')
function serialize(root){
 return [...root.childNodes].flatMap(n=>{
 if(n.nodeType===3)return [n.data]
 if(n.nodeType!==1)return []
 const t=n.localName
 if(t==='figure')return [{t:n.dataset.kind,id:n.dataset.file,caption:n.querySelector('figcaption')?.textContent||'',width:parseInt(n.querySelector('img')?.style.width)||100,s:{textAlign:n.style.textAlign},c:[]}]
 if(!allowed.includes(t))return serialize(n)
 const x={t,c:serialize(n),s:{}}
 for(const k of ['textAlign','fontFamily','fontSize','fontWeight','fontStyle','lineHeight','color','backgroundColor','marginLeft','textDecoration'])if(n.style[k])x.s[k]=n.style[k]
 if(t==='font'){
 if(n.face)x.s.fontFamily=n.face
 if(n.color)x.s.color=n.color
 if(n.size)x.s.fontSize=([0,12,14,16,18,24,32,48][n.size]||16)+'px'
 }
 if(n.align)x.s.textAlign=n.align
 if(t==='blockquote')x.variant=n.dataset.variant
 if(t==='a')x.url=n.href
 return [x]
 })
}
function toolbar(tools,ed,obj,cover,changed){
 let saved,selected
 const save=()=>{const s=getSelection();if(s.rangeCount&&ed.contains(s.anchorNode)&&ed.contains(s.focusNode))saved=s.getRangeAt(0).cloneRange()}
 const restore=()=>{ed.focus();const s=getSelection();if(saved&&ed.contains(saved.startContainer)){s.removeAllRanges();s.addRange(saved)}}
 document.addEventListener('selectionchange',save)
 tools.onmousedown=e=>{if(e.target.closest('button'))e.preventDefault()}
 const cmd=(key,arg)=>{restore();document.execCommand(key,false,arg);save();changed()}
 const block=()=>{restore();let node=getSelection().anchorNode;node=(node?.nodeType===1?node:node?.parentElement)?.closest('div,p,li,h2,h3,blockquote');if(!node||node===ed||!ed.contains(node)){cmd('formatBlock','p');node=getSelection().anchorNode?.parentElement?.closest('p')||ed.querySelector('p')}return node}
 const option=(name,options,fn)=>{
 const s=select(tools,name,{'':name,...options});s.value=''
 s.onchange=()=>{if(s.value)fn(s.value);s.value='';changed()}
 }
 option('글꼴',{YeounKR:'여운',serif:'명조','sans-serif':'고딕',Georgia:'Georgia',monospace:'고정폭'},v=>cmd('fontName',v))
 option('크기',Object.fromEntries([12,14,16,18,20,24,28,32,40,48].map(n=>[n,n+'px'])),v=>{
 cmd('fontSize','7');for(const n of ed.querySelectorAll('font[size="7"]')){n.removeAttribute('size');n.style.fontSize=v+'px'}
 })
 option('문단',{p:'본문',h2:'제목',h3:'소제목'},v=>cmd('formatBlock',v))
 for(const [name,key,col] of [['글자색','foreColor','#242731'],['강조색','hiliteColor','#ffe9a5']]){
 const c=field(tools,name,col,'color');c.onchange=()=>cmd(key,c.value)
 }
 for(const [label,key,title] of [['𝐁','bold','굵게'],['𝑰','italic','기울임'],['U̲','underline','밑줄'],['S̶','strikeThrough','취소선'],['1.','insertOrderedList','번호 목록'],['•','insertUnorderedList','글머리 기호'],['↶','undo','실행 취소'],['↷','redo','다시 실행']]){
 const b=btn(tools,label,()=>cmd(key));b.title=title;b.setAttribute('aria-label',title)
 }
 option('정렬',{Left:'왼쪽',Center:'가운데',Right:'오른쪽'},v=>cmd('justify'+v))
 option('줄 간격',{'1.2':'1.2','1.5':'1.5','1.8':'1.8','2.1':'2.1','2.5':'2.5'},v=>{const b=block();if(b)b.style.lineHeight=v})
 option('들여쓰기',{'0em':'없음','1em':'1칸','2em':'2칸','3em':'3칸'},v=>{const b=block();if(b)b.style.marginLeft=v})
 option('인용구',{line:'세로선',soft:'음영',center:'중앙'},v=>{cmd('formatBlock','blockquote');const b=getSelection().anchorNode?.parentElement?.closest('blockquote')||ed.querySelector('blockquote:last-of-type');if(b)b.dataset.variant=v})
 btn(tools,'구분선',()=>cmd('insertHorizontalRule'))
 btn(tools,'표',()=>{const rows=Number(prompt('행 수','3')),cols=Number(prompt('열 수','2'));if(Number.isInteger(rows)&&Number.isInteger(cols)&&rows>=1&&cols>=1&&rows<=40&&cols<=12)cmd('insertHTML','<table><tbody>'+('<tr>'+'<td><br></td>'.repeat(cols)+'</tr>').repeat(rows)+'</tbody></table><p><br></p>')})
 btn(tools,'링크',()=>{const url=prompt('연결할 주소','https://');if(!url)return;const u=new URL(url);if(!/^https?:$/.test(u.protocol)||u.username||u.password)throw Error('http 또는 https 주소만 가능해요.');restore();if(getSelection().isCollapsed){const n=document.createElement('a');n.href=u.href;n.textContent=u.href;cmd('insertHTML',n.outerHTML)}else cmd('createLink',u.href)})
 function insert(x){
 restore()
 const holder=document.createElement('div');renderTree(holder,[x],obj.id,true)
 const fig=holder.firstChild,sel=getSelection()
 if(sel.rangeCount&&ed.contains(sel.anchorNode)){
 const range=sel.getRangeAt(0);range.deleteContents();range.insertNode(fig)
 }else ed.append(fig)
 const after=document.createElement('p');after.append(document.createElement('br'));fig.after(after)
 const rng=document.createRange();rng.setStart(after,0);rng.collapse(true);sel.removeAllRanges();sel.addRange(rng);save();changed()
 }
 picker(tools,'사진',({id,src})=>{media.set(obj.id+'/'+id,Promise.resolve(src));insert({t:'figure',id})},true)
 btn(tools,'영상',()=>{
 const raw=prompt('유튜브 영상 링크');if(!raw)return
 const u=new URL(raw),id=u.hostname==='youtu.be'?u.pathname.slice(1):/^(www\.|m\.)?youtube\.com$/.test(u.hostname)?u.searchParams.get('v')||u.pathname.split('/')[2]:''
 if(!/^[\w-]{11}$/.test(id))throw Error('유튜브 영상 주소를 확인해 주세요.')
 insert({t:'video',id})
 })
 const opts=bar(tools,'mediaOpts');opts.hidden=true
 ed.onclick=e=>{
 const f=e.target.closest('figure')
 selected?.classList.remove('selected');opts.replaceChildren();opts.hidden=!f
 if(!f)return
 selected=f;f.classList.add('selected')
 const img=f.querySelector('img')
 const act=(t,fn)=>btn(opts,t,()=>{fn();changed()})
 if(img){
 const size=field(opts,'너비 %',parseInt(img.style.width)||100,'range');size.min=10;size.max=100;size.oninput=()=>{img.style.width=size.value+'%';changed()}
 for(const [t,v] of [['좌','left'],['중','center'],['우','right']])act(t,()=>f.style.textAlign=v)
 act('사진 설명',()=>{const c=f.querySelector('figcaption');c.textContent=prompt('사진 설명',c.textContent)??c.textContent})
 act('대표 지정',()=>{obj.cover=f.dataset.file;cover()})
 picker(opts,'교체',({id,src})=>{if(obj.cover===f.dataset.file)obj.cover=id;f.dataset.file=id;media.set(obj.id+'/'+id,Promise.resolve(src));img.src=src;cover();changed()})
 }
 for(const [t,d] of [['앞으로',-1],['뒤로',1]])act(t,()=>{
 const figs=[...ed.querySelectorAll('figure')],other=figs[figs.indexOf(f)+d]
 if(other){if(d<0)other.before(f);else other.after(f)}
 })
 act('삭제',()=>{if(confirm('본문에서 삭제할까요?')){f.remove();opts.hidden=true}})
 }
 ed.onpaste=e=>{e.preventDefault();cmd('insertText',e.clipboardData.getData('text/plain'))}
 ed.ondrop=e=>e.preventDefault()
 return ()=>document.removeEventListener('selectionchange',save)
}
async function editor(p,id){
 let x=id?(await call('detail',{id,edit:1})).p:{id:uuid(),rev:0,scope:'public',allow:true,body:[]}
 if(id&&(!x.mine||!['draft','post'].includes(x.kind)))throw Error('본인 글만 수정할 수 있어요.')
 const initial=x.id,fromDraft=x.kind==='draft',source=fromDraft?x.id.slice(2):x.id
 const rev=fromDraft?x.sourceRev:x.rev
 let dr=fromDraft?x.rev:0
 if(!fromDraft&&id){
 const pending=await call('detail',{id:'d-'+id,edit:1}).catch(()=>null)
 if(pending){if(confirm('저장한 초안으로 이어 쓸까요?')){nav(hash('edit','d-'+id));return}dr=pending.p.rev}
 }
 const options=await call('options')
 if(!p.isConnected)return
 const form=el(p,'div',null,'write'),preview=el(p,'div');preview.hidden=true
 const head=bar(form,'editBar'),status=el(head,'small',''),controls=bar(head,'push')
 let timer,writing,change=0,alive=true
 const changed=()=>{if(!alive)return;dirty=true;change++;count.textContent=ed.innerText.trim().length.toLocaleString()+'자';status.textContent='저장 전';clearTimeout(timer);timer=setTimeout(()=>save().catch(e=>status.textContent=e.message),2300)}
 const title=field(form,'제목',x.title),subtitle=field(form,'부제목 (선택)',x.subtitle);title.maxLength=200;title.placeholder='제목을 입력하세요';title.className='bigTitle'
 const tools=bar(form,'editorTools'),ed=el(form,'div',null,'prose editing')
 ed.contentEditable='true';ed.setAttribute('role','textbox');ed.setAttribute('aria-label','본문');ed.setAttribute('aria-multiline','true')
 renderTree(ed,x.body,initial,true);if(!ed.childNodes.length)ed.innerHTML='<p><br></p>'
 const count=el(form,'small',ed.innerText.trim().length.toLocaleString()+'자')
 const cover=coverBox(form,x,changed)
 const dispose=toolbar(tools,ed,x,cover,changed)
 const tags=field(form,'해시태그',x.tags);tags.placeholder='#여운 #독서'
 const row=bar(form,'publish')
 const cat=select(row,'카테고리',catMap(),catMap()[x.cat]?x.cat:ctx.settings.cats[0].id)
 const scope=select(row,'공개 범위',scopes,x.scope)
 const allow=field(row,'댓글 허용','','checkbox');allow.checked=x.allow
 const seq=bar(form,'publish')
 const series=select(seq,'시리즈',{'':'시리즈 없음',...Object.fromEntries(options.series.map(o=>[o.id,o.title]))},x.series||'')
 const pos=field(seq,'회차',x.pos||1,'number');pos.min=1
 a(seq,'시리즈 관리','#blog/series')
 const time=x.schedule||(!fromDraft&&x.at>Date.now()?x.at:0)
 const schedule=field(form,'예약 발행 (한국 시간)',time?stamp(time):'','datetime-local')
 const bottom=bar(form,'publish');form.addEventListener('input',changed);form.addEventListener('change',changed)
 function collect(){
 return {title:title.value,subtitle:subtitle.value,tags:tags.value,cover:x.cover||'',body:serialize(ed),cat:cat.value,scope:scope.value,allow:allow.checked,series:series.value,pos:Number(pos.value),schedule:schedule.value?Date.parse(schedule.value+':00+09:00'):0,sourceRev:rev}
 }
 async function save(){
 if(writing)await writing
 if(!alive||!dirty&&dr)return
 const v=change;status.textContent='저장 중…'
 writing=send('write',{...collect(),kind:'draft',id:'d-'+source,rev:dr}).then(r=>{dr=r.rev;if(v===change&&alive){dirty=false;status.textContent='임시저장 완료'}})
 try{await writing}finally{writing=null}
 }
 btn(controls,'임시저장',save)
 btn(controls,'미리보기',()=>{
 const post=collect()
 form.hidden=true;preview.hidden=false;preview.replaceChildren()
 const y=main.scrollTop
 btn(preview,'← 편집으로 돌아가기',()=>{form.hidden=false;preview.hidden=true;main.scrollTop=y},'outline')
 bodyView(preview,{...post,...ctx.who,id:initial,at:post.schedule||Date.now()});main.scrollTop=0
 })
 async function publish(later){
 if(later&&!schedule.value)throw Error('예약할 시간을 선택해 주세요.')
 if(form.querySelector('[data-pending]'))throw Error('사진 업로드를 기다려 주세요.')
 const v=collect();if(!later)v.schedule=0
 clearTimeout(timer);form.inert=true
 try{
 if(writing)await writing
 if(later&&(!dr||dirty))await save()
 await send('write',{...v,kind:'post',id:source,rev,draftRev:dr})
 dirty=false;alive=false;nav(later?'#blog/later':hash('p',source))
 }catch(e){status.textContent=e.message;throw e}finally{form.inert=false}
 }
 btn(bottom,'예약 발행',()=>publish(true),'outline')
 btn(bottom,x.kind==='post'&&x.at<=Date.now()?'수정 발행':'즉시 발행',()=>publish(false),'solid')
 cleanUp=()=>{alive=false;clearTimeout(timer);dispose()}
}
window.blogLeave=()=>{
 if(location.hash===here)return true
 if(dirty&&!confirm('아직 저장되지 않은 변경 사항이 있어요. 나갈까요?')){history.replaceState(null,'',here);return false}
 cleanUp?.();cleanUp=null;dirty=false;version++;media=new Map();root.replaceChildren();return true
}
addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}})
async function show(keep=false){
 const n=++version,y=main.scrollTop
 here=location.hash;root.replaceChildren();media=new Map()
 const [,mode='',id='',target='']=here.split('/')
 document.title='yeoun blog.'
 const top=bar(root,'btop')
 a(top,'yeoun blog.','#blog','wordmark');a(top,'여운 홈 ↗','#home','bhome')
 const right=bar(top,'push')
 btn(right,'검색',openSearch)
 const p=el(root,'div',null,'bpage')
 try{
 const config=await call('init')
 if(n!==version)return
 ctx=config
 if(ctx.member){
 const inbox=a(right,'알림함','#inbox')
 window.yeounMember.api('meta').then(m=>{if(m.unread)inbox.textContent+=' '+m.unread}).catch(()=>{})
 a(right,'글쓰기','#blog/edit','solid')
 const links=bar(root,'bmenu');root.insertBefore(links,p)
 for(const [t,url] of [['전체 글','#blog'],['내 활동','#crew/activity/blog'],['스크랩','#blog/saved'],['구독','#blog/following'],['임시저장','#blog/draft'],['시리즈','#blog/series']])a(links,t,url)
 if(ctx.staff)a(links,'관리','#blog/manage','push')
 }else a(right,'로그인','#crew')
 if(ctx.staff&&['manage','setup'].includes(mode)){
 const l=bar(p,'tools');a(l,'포스팅 관리','#blog/manage');a(l,'배너 · 카테고리','#blog/setup');a(l,'관리자 페이지','#crew/admin')
 }
 if(mode==='p')await detail(p,id,target)
 else if(mode==='edit'&&ctx.member)await editor(p,id)
 else if(mode==='collection'&&ctx.member)await collection(p,id)
 else if(mode==='setup'&&ctx.staff)await setup(p)
 else if(!mode||mode==='author'&&ctx.member||Object.hasOwn(labels,mode)&&ctx.member)await listing(p,mode,id)
 else throw Error('접근 권한을 확인해 주세요.')
 if(keep&&n===version)main.scrollTop=y
 }catch(e){el(p,'p',e.message,'empty');a(p,'블로그로 돌아가기','#blog')}
}
root.addEventListener('show',()=>show())
})()
