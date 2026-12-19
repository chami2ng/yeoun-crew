self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()))
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()))
self.addEventListener('push',e=>{
 let msg={}
 try{msg=e.data.json()}catch{}
 const path=/^#(notice|feedback|magazine|calendar|blog|board|dear)(\/[\w-]+)*$/.test(msg.path)?msg.path:'#inbox'
 e.waitUntil(self.registration.showNotification('YEOUN',{body:msg.body||'새 알림이 도착했어요.',icon:'https://yeoun-pearl-icon.g7mk4qk5rh.chatgpt.site/pearl-192.png',data:{path,id:msg.id}}))
})
self.addEventListener('notificationclick',e=>{
 e.notification.close()
 const {path,id}=e.notification.data
 const dest=new URL(self.registration.scope)
 dest.hash=path
 e.waitUntil((async()=>{
 const tabs=await clients.matchAll({type:'window'})
 const tab=tabs.find(t=>t.url.startsWith(self.registration.scope))
 if(tab){await tab.focus();tab.postMessage({path,id})}
 else{dest.searchParams.set('alert',id);await clients.openWindow(dest.href)}
 })())
})
