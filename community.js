(()=>{
 const viewport=window.visualViewport
 function adjust(){
  const gap=viewport?Math.max(0,window.innerHeight-viewport.height-viewport.offsetTop):0
  document.documentElement.style.setProperty('--keyboard',Math.round(gap)+'px')
 }
 viewport?.addEventListener('resize',adjust)
 viewport?.addEventListener('scroll',adjust)
 window.addEventListener('resize',adjust)
 window.crewDock=(form,root)=>{
  adjust()
  const input=form.querySelector('textarea')
  if(!input)return
  const resize=()=>{
   input.style.height='auto'
   input.style.height=Math.min(input.scrollHeight+2,108)+'px'
   adjust()
  }
  input.addEventListener('input',resize)
  input.addEventListener('focus',resize)
  requestAnimationFrame(resize)
 }
})()
