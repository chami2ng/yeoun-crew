const yeounFetch=async(path,options={})=>{
 const local=new URL(path,location.origin)
 const service=local.pathname.split('/')[2]
 if(local.origin!==location.origin||!['hub','auth','messages','crew'].includes(service))throw Error('잘못된 요청이에요.')
 const api=new URL('https://yeoun-studio.g7mk4qk5rh.chatgpt.site/api/pages')
 api.search=local.search
 api.searchParams.set('service',service)
 const headers=new Headers(options.headers)
 const key='yeoun:pages-session'
 const session=sessionStorage.getItem(key)
 if(session)headers.set('X-Yeoun-Session',session)
 const res=await fetch(api,{...options,headers,mode:'cors',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store'})
 const update=res.headers.get('X-Yeoun-Session')
 if(update==='logout')sessionStorage.removeItem(key)
 else if(update&&/^[a-f0-9]{64}$/.test(update))sessionStorage.setItem(key,update)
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
