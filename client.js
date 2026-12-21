const pagesSession=(()=>{
 const name='yeoun:pages-session'
 async function access(method,value){
  const db=await new Promise((resolve,reject)=>{
   const r=indexedDB.open('yeoun-crew-browser',1)
   r.onupgradeneeded=()=>r.result.createObjectStore('device')
   r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)
  })
  try{return await new Promise((resolve,reject)=>{
   const tx=db.transaction('device',method==='get'?'readonly':'readwrite'),store=tx.objectStore('device')
   const req=method==='put'?store.put(value,'login'):store[method]('login')
   tx.oncomplete=()=>resolve(req.result);tx.onabort=()=>reject(tx.error)
  })}finally{db.close()}
 }
 async function get(){
  const transient=sessionStorage.getItem(name)
  if(transient)return transient
  try{
   const rec=await access('get')
   if(!rec)return ''
   if(rec.expires<=Date.now()){await access('delete');return ''}
   const raw=await crypto.subtle.decrypt({name:'AES-GCM',iv:rec.iv},rec.key,rec.box)
   return new TextDecoder().decode(raw)
  }catch{return ''}
 }
 async function set(update){
  sessionStorage.removeItem(name)
  if(update==='logout'){await access('delete').catch(()=>{});return}
  const persist=update.startsWith('keep:'),value=update.replace(/^keep:/,'')
  if(!/^[a-f0-9]{64}$/.test(value))return
  if(persist){
   try{
    const key=await crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt'])
    const iv=crypto.getRandomValues(new Uint8Array(12))
    const box=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(value))
    await access('put',{key,iv,box,expires:Date.now()+2592000000})
    return
   }catch{alert('이 브라우저에서 로그인 유지를 저장하지 못했어요. 현재 탭에서만 로그인돼요.')}
  }
  await access('delete').catch(()=>{})
  sessionStorage.setItem(name,value)
 }
 return {get,set}
})()
const yeounFetch=async(path,options={})=>{
 const local=new URL(path,location.origin)
 const service=local.pathname.split('/')[2]
 if(local.origin!==location.origin||!['hub','auth','messages','crew','village'].includes(service))throw Error('잘못된 요청이에요.')
 const api=new URL('https://yeoun-studio.g7mk4qk5rh.chatgpt.site/api/pages')
 api.search=local.search
 api.searchParams.set('service',service)
 const headers=new Headers(options.headers)
 const session=await pagesSession.get()
 if(session)headers.set('X-Yeoun-Session',session)
 const res=await fetch(api,{...options,headers,mode:'cors',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store'})
 const update=res.headers.get('X-Yeoun-Session')
 if(update)await pagesSession.set(update)
 return res
}
async function loadPhoto(node,id){
 if(id.startsWith('data:')){node.src=id;return}
 try{
 const res=await yeounFetch('/api/hub?k=photo&id='+encodeURIComponent(id))
 if(!res.ok)throw Error()
 const url=URL.createObjectURL(await res.blob())
 node.src=url
 const observer=new MutationObserver(()=>{if(!node.isConnected){URL.revokeObjectURL(url);observer.disconnect()}})
 observer.observe(document.body,{childList:true,subtree:true})
 }catch{node.alt='이미지를 불러오지 못했어요.'}
}

