'use strict'
// A reveal only runs once. Layout and tab order never depend on the animations.
function stageEntrances() {
  if(reduce.matches || !('IntersectionObserver' in window)) return
  const reveal = new IntersectionObserver(rows=>{
    for(const entry of rows){
      if(!entry.isIntersecting)continue
      const el=entry.target
      reveal.unobserve(el)
      if(!el.hasAttribute('data-waiting'))continue
      el.removeAttribute('data-waiting')
      if(reduce.matches || entry.boundingClientRect.bottom<40)continue
      if(entry.boundingClientRect.top<innerHeight*.32)el.style.setProperty('--delay','0ms')
      el.classList.add('arriving')
    }
  },{rootMargin:'0px 0px -14px'})
  function cue(selector,type,delays=[0]){
    $$(selector).forEach((el,i)=>{
      el.dataset.entrance=type
      el.style.setProperty('--delay',(delays[i]??0)+'ms')
      el.setAttribute('data-waiting','')
      reveal.observe(el)
    })
  }
  cue('.pair .photo','image',[0,95])
  cue('.copy>*','copy',[0,60,95,115,135])
  cue('#programs .line,.compare','copy',[0,55])
  cue('#programPicture','image')
  cue('#list article','row',[15,65,100])
  cue('.stageText h2,#stageButtons,.description,.stageText .switcher','copy',[0,45,90,120])
  cue('.stagePic','image')
  cue('.gallery .line,.gallery .note,.faq h2','copy')
  cue('.mosaic .photo','image',[0,70,105,45])
  cue('.faq details','row',[0,42,76,108,130])
  cue('.closing .frame>*','copy',[0,60,115])
  cue('footer .line,footer p','row',[0,55])

  // Keyboard activation, taps during a reveal, and find-in-page must work immediately.
  function expose(event){
    const target=event.target.closest?.('[data-entrance]')
    if(!target)return
    reveal.unobserve(target)
    target.removeAttribute('data-waiting')
    target.classList.remove('arriving')
  }
  document.addEventListener('focusin',expose)
  document.addEventListener('pointerdown',e=>{
    if(e.pointerType==='mouse')expose(e)
  },{passive:true})
  document.addEventListener('animationend',e=>{
    if(e.target.classList.contains('arriving') && ['liftIn','settleIn','quietIn','appear'].includes(e.animationName)){
      e.target.classList.remove('arriving')
    }
  })
  reduce.addEventListener('change',()=>{
    if(!reduce.matches)return
    reveal.disconnect()
    $$('[data-entrance]').forEach(el=>{
      el.removeAttribute('data-waiting')
      el.classList.remove('arriving')
    })
  })
}

// Read boxes in one batch, once per scroll frame. The images move independently
// of their clipping buttons, so a moving photo can't shift a click target.
const traveling = $$('.pair .photo,#programPicture,.stagePic,.mosaic .photo,.ritual,.closing')
const onScreen = new Set()
const travelMedia = matchMedia('(min-width:761px) and (hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)')
const clampUnit = n => Math.max(0,Math.min(1,n))
function updateScenes(){
  if(!travelMedia.matches)return
  const h=innerHeight
  const positions=Array.from(onScreen,el=>[el,el.getBoundingClientRect()])
  const away=clampUnit(scrollY/h)
  if(away<1 || !cover.style.transform){
    cover.style.transform='translate3d(0,'+(away*h*.125).toFixed(1)+'px,0)'
    cover.style.setProperty('--lightness',(1-away*.36).toFixed(3))
  }
  for(const [el,rect] of positions){
    if(!rect.height)continue
    if(el.matches('.ritual,.closing')){
      // Open the dark sections to the edges before reading or interacting.
      const windowProgress=clampUnit((rect.top/h-.38)/.62)
      const inset=windowProgress*windowProgress*(3-2*windowProgress)
      el.classList.toggle('opening',inset>0)
      el.style.setProperty('--inset',(inset*4.7).toFixed(2)+'vw')
      el.style.setProperty('--corner',(inset*44).toFixed(1)+'px')
      if(el.matches('.ritual'))continue
    }
    const progress=clampUnit((h-rect.top)/(h+rect.height))
    el.style.setProperty('--travel',((progress*2-1)*3.1).toFixed(2)+'%')
  }
}
function attachTravel(){
  if(!('IntersectionObserver' in window))return
  const observer=new IntersectionObserver(rows=>{
    for(const row of rows){
      if(row.isIntersecting)onScreen.add(row.target)
      else onScreen.delete(row.target)
    }
    schedule()
  },{rootMargin:'90px 0px'})
  function syncTravel(){
    if(travelMedia.matches){
      traveling.forEach(el=>observer.observe(el))
      schedule()
      return
    }
    observer.disconnect()
    onScreen.clear()
    cover.style.removeProperty('transform')
    cover.style.removeProperty('--lightness')
    for(const el of traveling){
      el.classList.remove('opening')
      for(const key of ['--travel','--inset','--corner'])el.style.removeProperty(key)
    }
  }
  travelMedia.addEventListener('change',syncTravel)
  syncTravel()
}

// Each slideshow keeps its own remaining time while a modal is open, the tab
// is hidden, the user pauses, or the relevant photographs are out of sight.
function slideshow(kind,root,delay,advance){
  const button=$('[data-play="'+kind+'"]')
  const ring=$('.timer',button)
  const place=button.dataset.place
  let paused=false, visible=false, timer=null, progress=null, remaining=delay, since=0
  function freeze(){
    if(timer===null)return
    clearTimeout(timer)
    timer=null
    remaining=Math.max(0,remaining-(performance.now()-since))
    progress?.pause()
    root.classList.remove('playing')
  }
  function sync(){
    if(!visible || paused || reduce.matches || document.hidden || dialog.open){
      freeze()
      return
    }
    if(timer!==null)return
    root.classList.add('playing')
    since=performance.now()
    if(!progress && ring.animate){
      progress=ring.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:delay,fill:'forwards'})
    }else progress?.play()
    timer=setTimeout(()=>{
      freeze()
      if(!document.hidden && !dialog.open && !reduce.matches && visible && !paused)advance()
      restart()
    },remaining)
  }
  function restart(){
    freeze()
    remaining=delay
    progress?.cancel()
    progress=null
    sync()
  }
  function setPaused(value){
    if(value===paused)return
    paused=value
    button.classList.toggle('paused',paused)
    button.setAttribute('aria-label',(paused?'Продолжить':'Остановить')+' смену фотографий '+place)
    sync()
  }
  // Keyboard focus stops rotation until an explicit restart. Native clicks
  // handle Enter and Space once, even while focus stays on the play button.
  const controls=kind==='cover'?$('.coverControls'):$('.gallery')
  controls.addEventListener('focusin',e=>{
    if(e.target.matches(':focus-visible'))setPaused(true)
  })
  controls.addEventListener('keydown',e=>{
    // A pointer-focused thumbnail can also be activated from the keyboard.
    if(e.target!==button && (e.key==='Enter'||e.key===' '))setPaused(true)
  })
  button.addEventListener('click',()=>setPaused(!paused))
  if(kind==='cover'){
    controls.addEventListener('click',e=>{
      if(e.target.closest('[data-change],[data-scene-index]'))restart()
    })
    root.addEventListener('manualchange',restart)
  }
  if(!('IntersectionObserver' in window)){button.hidden=true;return}
  const visibility=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting && entry.intersectionRatio>=.16
    sync()
  },{threshold:[0,.16]})
  visibility.observe(root)
  new MutationObserver(sync).observe(dialog,{attributes:true,attributeFilter:['open']})
  document.addEventListener('visibilitychange',sync)
  reduce.addEventListener('change',restart)
  window.addEventListener('pagehide',freeze)
  window.addEventListener('pageshow',sync)
}

function startShows(){
  const {coverMs,galleryMs,fadeMs,tiles}=studio.slideshow
  if(studio.cover.length>1)slideshow('cover',cover,coverMs,()=>change('cover',1,true))
  else $('[data-play="cover"]').hidden=true

  const cells=$$('.mosaic .photo')
  const order=[0,3,1,2].filter(i=>cells[i] && tiles[i]?.length>1)
  if(!order.length){$('[data-play="gallery"]').hidden=true;return}
  let cursor=0
  slideshow('gallery',$('.mosaic'),galleryMs,()=>{
    for(let n=0;n<order.length;n++){
      const index=order[cursor++%order.length]
      const cell=cells[index]
      if(cell.matches(':hover,:active,:focus-visible'))continue
      const choices=tiles[index].map(i=>studio.gallery[i]).filter(Boolean)
      const key=choices[(choices.indexOf(cell.dataset.photo)+1)%choices.length]
      if(!key || key===cell.dataset.photo)continue
      dissolve(cell,imageTag(key),fadeMs,()=>{
        cell.dataset.photo=key
        cell.setAttribute('aria-label','Увеличить. '+studio.photos[key][0])
      })
      break
    }
  })
}
stageEntrances()
attachTravel()
startShows()
schedule()
