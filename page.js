'use strict'
const $ = (s, scope=document) => scope.querySelector(s)
const $$ = (s, scope=document) => [...scope.querySelectorAll(s)]
const dialog = $('#layer')
const master = studio.master, programs = studio.programs, rules = studio.booking
const two = n => String(n).padStart(2,'0')
const money = n => n.toLocaleString('ru-RU') + ' ₽'
const escapeText = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const paths = {
  down:'M12 2v19m-7-7 7 7 7-7', minus:'M4 12h16', arrow:'M2 12h19m-7-7 7 7-7 7', back:'M22 12H3m7-7-7 7 7 7',
  close:'m5 5 14 14M19 5 5 19', menu:'M1 8h22M1 16h22',
  up:'M5 19 19 5M5 5h14v14', plus:'M4 12h16M12 4v16',
  restart:'M4 5v6h6M4 11a8.4 8.4 0 1 1 2.2 7.3',
  pin:'M19.5 10c0 5-7.5 12-7.5 12S4.5 15 4.5 10a7.5 7.5 0 0 1 15 0ZM15 10a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
  info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 11v6M12 7v.5',
  check:'m4 12 5 5L20 6', next:'m9 5 7 7-7 7',prev:'m15 5-7 7 7 7',
  zoom:'M2 9V2h7M15 2h7v7M2 15v7h7m6 0h7v-7',
  calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4M17 3v4M3 10h18m-13 5 2.5 2.5L16 13',
  guest:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0ZM4 21a8 7 0 0 1 16 0',
  pair:'M13 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0ZM2 20a7.5 6 0 0 1 15 0M16 5a3.4 3.4 0 0 1 0 6.5M18 14.5q4 1.5 4 5.5',
  edit:'m4 15 12-12 5 5L9 20l-6 1zm10-10 5 5'
}
const icon = id => `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]}"/></svg>`
const branch = '<svg aria-hidden="true" class="twig" viewBox="0 0 60 60"><g fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="30" cy="30" rx="23" ry="28"/><path d="M30 50C26 43 26 37 31 32S34 21 29 16M24 37C18 27 34 23 25 12M36 34C47 24 33 19 34 10M13 32Q28 33 30 49Q17 49 13 32ZM47 32Q32 33 30 49Q43 49 47 32ZM30 50v4M18 37l11 11M42 37 31 48"/><path d="M17 29Q15 25 19 20M43 29Q46 25 42 19M16 42Q17 49 24 51M44 42Q43 49 36 51" stroke-width="1"/></g></svg>'
const logo = `<a class="brand" href="#home">${branch}<span>${master.name}<small>${master.role}</small></span></a>`
const imageTag = (key,sizes='(max-width:760px) 100vw, 50vw',priority=false) => {
  const [alt,w,h]=studio.photos[key]
  return `<img alt="${alt}" width="${w}" height="${h}" ${priority?'fetchpriority="high"':'loading="lazy" decoding="async"'} src="assets/${key}.webp" srcset="assets/${key}-sm.webp 680w, assets/${key}.webp ${w}w" sizes="${sizes}">`
}
function coverImage(i) {
  const m=i===1?'mobile':studio.portraitCover
  return `<picture data-scene="${i}">${i<2?`<source media="(max-aspect-ratio: 4/5)" srcset="assets/${m}-sm.webp 680w, assets/${m}.webp ${studio.photos[m][1]}w" sizes="100vw">`:''}${imageTag(studio.cover[i],'100vw',true)}</picture>`
}
const closeButton = `<button class="tool" data-close aria-label="Закрыть">${icon('close')}</button>`
// The link or button keeps a stationary hit area. Only its inner surface moves.
const face = (label, arrow='arrow', prefix='') =>
  `<span class="face"><span class="caption">${prefix?icon(prefix):''}${label}</span><span class="tip">${icon(arrow)}</span></span>`
const bookButton = `<button class="btn" data-book>${face('Записаться','up','calendar')}</button>`
const nav = `<a href="#programs">Программы</a><a href="#about">О мастере</a><a href="#ritual">Как проходит</a><a href="#gallery">Галерея</a><a href="#faq">Вопросы</a>`
const city = `<span class="city">${icon('pin')}${master.city}</span>`
function switcher(kind,n) {
  return `<div class="switcher" data-kind="${kind}">
   <span class="number" aria-live="polite"><b>01</b><i><u style="width:${100/n}%"></u></i>${two(n)}</span>
   <button class="round" data-change="-1" aria-label="Назад">${icon('back')}</button><button class="round" data-change="1" aria-label="Далее">${icon('arrow')}</button></div>`
}
function counter(kind,i,n) {
  const node=$('[data-kind="'+kind+'"]')
  $('b',node).textContent=two(i+1)
  $('u',node).style.width=(i+1)*100/n+'%'
}
const photoButton = (key, cls='')=>`<button class="photo ${cls}" data-photo="${key}" aria-label="Увеличить. ${studio.photos[key][0]}">${imageTag(key)}<span>${icon('zoom')}</span></button>`
const totalGuests = rules.maxGuests
const guestLabel = n => n===1?'Один гость':'Вдвоём'
const heading = `<header class="frame">${logo}<nav aria-label="Разделы">${nav}</nav><button data-book class="direct">${face('Записаться','up')}</button><button data-menu class="tool" aria-label="Открыть меню">${icon('menu')}</button></header>`
function playControl(kind) {
  const name=kind==='cover'?'на обложке':'в галерее'
  return `<button class="playControl" data-play="${kind}" data-place="${name}" aria-label="Остановить смену фотографий ${name}">
    <svg aria-hidden="true" viewBox="0 0 42 42" fill="none" stroke="currentColor">
      <circle cx="21" cy="21" r="18" opacity=".32"/>
      <circle class="timer" cx="21" cy="21" r="18" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" stroke-width="1.8" transform="rotate(-90 21 21)"/>
      <path class="pauseIcon" d="M18 16v10m6-10v10" stroke-width="2.4" stroke-linecap="round"/>
      <path class="playIcon" d="M17.5 15 27 21l-9.5 6Z" fill="currentColor" stroke-linejoin="round"/>
    </svg>
  </button>`
}
const coverControls = `<div class="coverControls" data-kind="cover">
  <button class="round" data-change="-1" aria-label="Предыдущий кадр">${icon('back')}</button>
  <div class="proofs">${studio.cover.map((name,i)=>`<button data-scene-index="${i}" aria-label="Кадр ${i+1}. ${studio.photos[name][0]}" aria-pressed="${i===0}">${imageTag(name,'94px')}</button>`).join('')}</div>
  <button class="round" data-change="1" aria-label="Следующий кадр">${icon('arrow')}</button>
  ${playControl('cover')}
</div>`
const priceLine = (p,g) => `${p.minutes[g-1]} мин <span>·</span> ≈ ${money(p.prices[g-1])}`
$('#site').innerHTML = `
<main>
<section class="hero" id="home">
  <div class="cover" aria-live="off">${coverImage(0)}</div>
  ${heading}
  <div class="frame lead">
    <h1>${master.title}<br><em>${master.accent}</em></h1>
    <p>${master.intro}</p>
    <a class="btn ivory" href="#programs" id="choose">${face('Выбрать программу','down')}</a>
  </div>
  <div class="frame heroFoot">
    <button class="demo" data-demo>${icon('info')} <span>Демо<span class="demoSuffix">-версия</span></span></button>
    ${coverControls}
  </div>
</section>
<section class="tint" id="programs"><div class="frame pad">
  <div class="line"><h2>Программы парения</h2><button class="link" data-quiz>Помочь с выбором ${icon('up')}</button></div>
  <div class="compare">
    <div class="segments" style="--count:${totalGuests}" role="group" aria-label="Сравнить по числу гостей">${Array.from({length:totalGuests},(_,i)=>`<button data-guests="${i+1}" aria-pressed="${i===0}">${icon(i?'pair':'guest')}${guestLabel(i+1)}</button>`).join('')}</div>
    <p class="note" id="unit" role="status" aria-atomic="true"></p>
  </div>
  <div class="menuGrid"><div id="programPicture"></div>
  <div id="list">${programs.map((p,i)=>`<article>
    <h3><button data-expand="${i}" aria-expanded="false" aria-controls="p${i}">
    <span class="mini" aria-hidden="true">${imageTag(p.photo,'72px')}</span><span class="pname">${p.name}</span><span class="rate"></span><span class="strength">${p.heat} · ${p.rounds} ${p.rounds===1?'заход':'захода'}</span>${icon('plus')}</button></h3>
    <div id="p${i}" class="inside" hidden>
      ${photoButton(p.photo,'smallPhoto')}
      <p>${p.who}</p><p>${p.included}</p>
      <button class="btn" data-pick="${i}">${face('Указать число гостей')}</button>
    </div>
  </article>`).join('')}</div></div>
  <p class="terms note">${icon('info')}<span>Время включает отдых и чай. Условия аренды уточняйте отдельно.</span></p>
</div></section>
<section class="frame about pad" id="about">
  <figure class="masterArt"><div class="pair">${photoButton(studio.aboutImage)}${photoButton('herbs')}</div><figcaption class="note">Иллюстрация для демоверсии</figcaption></figure>
  <div class="copy">
    <span class="eyebrow">О мастере</span>
    <h2>Меня зовут<br><em>${master.name}</em></h2>
    ${master.about.map(t=>`<p>${t}</p>`).join('')}
    <div class="masterLinks"><a class="link" href="#ritual">Как проходит парение ${icon('arrow')}</a><a href="#programs">К программам</a></div>
  </div>
</section>
<section class="ritual" id="ritual">
  <div class="stagePic"></div>
  <div class="stageText"><h2>Как проходит<br><em>парение</em></h2>
  <div id="stageButtons" role="tablist" aria-label="Этапы парения" style="--steps:${studio.stages.length}">
    ${studio.stages.map(([title],i)=>`<button role="tab" id="stage-${i}" data-stage="${i}" aria-controls="stageContent">
      <span class="stageIndex">${i+1}</span><span class="stageName">${title}</span>
    </button>`).join('')}
  </div>
  <div class="description" id="stageContent" role="tabpanel" tabindex="0" aria-live="polite" aria-atomic="true"></div>
  <div class="switcher" data-kind="ritual">
    <button class="round" data-change="-1" aria-label="Предыдущий этап">${icon('back')}</button>
    <button class="nextStage" data-change="1"><span></span><i></i></button>
  </div></div>
</section>
<section class="frame pad gallery" id="gallery">
  <div class="line"><h2>Между <em>заходами</em></h2><div class="galleryActions"><button data-photo="${studio.gallery[0]}" class="link">Все фото (${studio.gallery.length}) ${icon('up')}</button>${playControl('gallery')}</div></div>
  <p class="note">Фотографии созданы для демоверсии.</p>
  <div class="mosaic">${studio.gallery.slice(0,4).map(k=>photoButton(k)).join('')}</div>
</section>
<section class="frame faq pad" id="faq"><h2>Перед визитом</h2>
<div>${studio.questions.map(([q,a])=>`<details><summary>${q}${icon('plus')}</summary><p>${a}</p></details>`).join('')}</div></section>
<section class="closing">${imageTag(studio.endImage,'100vw')}<div class="frame">
  <h2>Когда вам <em>удобно?</em></h2><p>Выберите удобные дни. Дату и время согласуем вместе.</p>${bookButton}
</div></section>
</main>
<footer><div class="frame"><div class="line">${logo}${city}<a href="#home" class="link">Наверх ${icon('up')}</a></div>
<p>Демо-версия. Программы, цены, фотографии и описание визита приведены для примера. Заявки не отправляются.</p></div></footer>
<div class="stick" inert>${bookButton}</div>`

// Mobile browser bars can resize the viewport many times during a single swipe.
// Keep the document geometry stable until the width changes (e.g. rotation).
let layoutWidth
function sizePage(){
  if(layoutWidth===innerWidth)return
  layoutWidth=innerWidth
  const phone=layoutWidth<=760
  const height=innerHeight
  $('#site').style.setProperty('--page-height',phone ? height+'px' : '')
  $('.hero').classList.toggle('compact',phone && height<=650)
  $('#programs').classList.toggle('compact',layoutWidth<=480 && height<=690)
  $('.about').classList.toggle('tall',layoutWidth<=480 && height>=755)
  $('.ritual').classList.toggle('compact',layoutWidth<=480 && height<=765)
  $('.ritual').classList.toggle('short',layoutWidth<=480 && height<=640)
}
sizePage()
window.addEventListener('resize',sizePage)

let guestCount=1, active=0, slide=0, stage=0, light=0
function showProgram(i) {
  active=i
  $$('[data-expand]').forEach((el,k)=>{
    el.setAttribute('aria-expanded',k===i)
    $('path',el).setAttribute('d',k===i?paths.minus:paths.plus)
    $('#p'+k).hidden=k!==i
  })
  const key=i<0?'oak':programs[i].photo
  const picture=$('#programPicture .photo')
  if(!picture)$('#programPicture').innerHTML=photoButton(key)
  else if(picture.dataset.photo!==key){
    picture.dataset.photo=key
    picture.setAttribute('aria-label','Увеличить. '+studio.photos[key][0])
    dissolve(picture,imageTag(key),400)
  }
}
function setGuests(n) {
  guestCount=n
  $('.segments').style.setProperty('--selected',n-1)
  $$('[data-guests]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.guests===n))
  $('#unit').textContent=n===1?'Примерные цены за одного гостя':'Примерные цены за двоих'
  $$('.rate').forEach((el,i)=>el.innerHTML='<span class="updated">'+priceLine(programs[i],n)+'</span>')
}
// Keep the hit targets, icons and focus while the draft changes.
window.renderBookingCtas = ({guestsExplicit, hasReceipt, hasDraft})=>{
  for(const button of $$('[data-book]')){
    const label=hasReceipt?(button.matches('.direct')?'К заявке':'Посмотреть заявку')
      :hasDraft?(button.matches('.direct')?'Продолжить':'Продолжить запись'):'Записаться'
    const node=$('.caption',button)?.lastChild
    if(node && node.textContent!==label)node.textContent=label
  }
  for(const button of $$('[data-pick]')){
    const label=guestsExplicit?'Выбрать даты':'Указать число гостей'
    $('.caption',button).textContent=label
    button.setAttribute('aria-label',label+' для программы «'+programs[button.dataset.pick].name+'»')
  }
}
function showStage(i) {
  const host=$('.stagePic')
  if(stage===i && host.firstElementChild)return
  stage=i
  const [name,photo,text]=studio.stages[i]
  const current=$('.photo',host)
  if(current){
    dissolve(current,imageTag(photo),450)
    current.dataset.photo=photo
    current.setAttribute('aria-label','Увеличить. '+studio.photos[photo][0])
  }else host.innerHTML=photoButton(photo)
  const tabs=$$('#stageButtons button')
  $('#stageButtons').style.setProperty('--progress',i/Math.max(1,tabs.length-1))
  tabs.forEach((b,k)=>{
    b.setAttribute('aria-selected',i===k)
    b.classList.toggle('passed',k<i)
    b.tabIndex=i===k?0:-1
  })
  const panel=$('#stageContent')
  panel.setAttribute('aria-labelledby',tabs[i].id)
  panel.innerHTML=`<div><h3>${name}</h3><p>${text}</p></div>`
  const next=studio.stages[i+1]
  $('.nextStage span').textContent=next?'Дальше — '+next[0].toLowerCase():'К началу'
  $('.nextStage i').innerHTML=icon(next?'arrow':'restart')
  $('.nextStage').classList.toggle('again',!next)
  $('[data-kind="ritual"] [data-change="-1"]').setAttribute('aria-label','Назад, '+studio.stages[(i+tabs.length-1)%tabs.length][0].toLowerCase())
}
$('#stageButtons').addEventListener('keydown',e=>{
  const count=studio.stages.length
  const keys={ArrowRight:(stage+1)%count,ArrowLeft:(stage+count-1)%count,Home:0,End:count-1}
  if(e.altKey || e.ctrlKey || e.metaKey || !Object.hasOwn(keys,e.key))return
  e.preventDefault()
  showStage(keys[e.key])
  $('#stage-'+stage).focus({preventScroll:true})
})
function showLayer(kind,html) {
  if(dialog.className!==kind) dialog.className=kind
  dialog.innerHTML=html
  if(!dialog.open) dialog.showModal()
  if(typeof fitKeyboard==='function')fitKeyboard()
  dialog.scrollTop=0
  const target=$('#modalTitle',dialog)
  if(target) {target.tabIndex=-1;target.focus({preventScroll:true})}
}
function showPhoto(key) {
  light=studio.gallery.indexOf(key)
  const title=studio.photos[key][0]
  if(dialog.open && dialog.classList.contains('lightbox')){
    $('.fullPhoto').innerHTML=imageTag(key,'100vw',true)
    $('.lightbox .line > span').textContent=title
    counter('photo',light,studio.gallery.length)
    return
  }
  showLayer('lightbox',`<div class="top"><h2 id="modalTitle">Галерея · Демо</h2>${closeButton}</div><div class="fullPhoto">${imageTag(key,'100vw',true)}</div><div class="line"><span aria-live="polite">${title}</span>${switcher('photo',studio.gallery.length)}</div>`)
  counter('photo',light,studio.gallery.length)
}
// Decode over the previous image. A later selection supersedes pending loads.
async function dissolve(host,html,duration,commit=()=>{}) {
  const template=document.createElement('template')
  template.innerHTML=html
  const next=template.content.firstElementChild
  const img=next.matches('img')?next:$('img',next)
  const pending=$('[data-decoding]',host)
  if(pending) pending.remove()
  next.dataset.decoding=''
  next.setAttribute('aria-hidden','true')
  img.loading='eager'
  host.append(next)
  try {await img.decode()} catch {
    if(!img.naturalWidth){next.remove();return}
  }
  if(next.parentNode!==host)return
  const prior=[...host.children].filter(el=>el!==next && el.matches('img,picture'))
  for(const el of prior)el.setAttribute('aria-hidden','true')
  delete next.dataset.decoding
  next.removeAttribute('aria-hidden')
  commit()
  if(!reduce.matches && next.animate){
    const fade=next.animate([{opacity:0},{opacity:1}],{duration,easing:'cubic-bezier(.36,0,.24,1)'})
    await fade.finished.catch(()=>{})
  }
  for(const el of prior)el.remove()
}
function change(kind,d,automatic=false) {
  const cycle=(i,arr)=>(i+d+arr.length)%arr.length
  if(kind==='cover'){
    slide=cycle(slide,studio.cover)
    dissolve($('.cover'),coverImage(slide),automatic?studio.slideshow.fadeMs:530)
    $$('[data-scene-index]').forEach((el,k)=>el.setAttribute('aria-pressed',k===slide))
  }else if(kind==='ritual') showStage(cycle(stage,studio.stages))
  else showPhoto(studio.gallery[cycle(light,studio.gallery)])
}
function demoInfo() {
  showLayer('simple',`<div class="top"><h2 id="modalTitle">Демо-версия</h2>${closeButton}</div>
    <p>Программы, цены и рассказ о визите — примеры. Фотографии созданы специально для макета.</p>
    <p>Попробуйте записаться и посмотрите, как мастер получит заявку в Telegram. Можно использовать вымышленные данные. Сообщения никуда не уйдут.</p>${bookButton}`)
}
for(const item of $$('.faq details')){
  item.addEventListener('toggle',()=>$('summary path',item).setAttribute('d',item.open?paths.minus:paths.plus))
}
setGuests(1); showProgram(innerWidth<=760?-1:0); showStage(0)
document.addEventListener('click',e=>{
  const b=e.target.closest('button,a')
  if(!b) return
  const x=b.dataset
  if('close' in x||b.matches('.navigation a'))dialog.close()
  if('menu' in x)showLayer('navigation',`<div class="top"><h2 id="modalTitle">Меню</h2>${closeButton}</div><nav>${nav}</nav>${bookButton}`)
  if('demo' in x)demoInfo()
  if('demo' in x||'menu' in x)window.syncBookingCtas?.()
  if('photo' in x)showPhoto(x.photo)
  if('change' in x)change(b.closest('[data-kind]').dataset.kind,+x.change)
  if('sceneIndex' in x && +x.sceneIndex!==slide)change('cover',+x.sceneIndex-slide)
  if('stage' in x)showStage(+x.stage)
  if('guests' in x)setGuests(+x.guests)
  if('expand' in x){
    const same=active===+x.expand
    showProgram(same?-1:+x.expand)
    schedule()
    if(same)return
    if(b.getBoundingClientRect().top<0||innerWidth<761)b.scrollIntoView({block:'start'})
  }
})
dialog.addEventListener('click',e=>{
  if(e.target!==dialog)return
  const r=dialog.getBoundingClientRect()
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom) dialog.close()
})
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && !dialog.open)$('#stageButtons').classList.add('hideTip')
  if(dialog.open && dialog.className==='lightbox' && ['ArrowLeft','ArrowRight'].includes(e.key))change('photo',e.key==='ArrowLeft'?-1:1)
})
for(const type of ['pointerover','focusin']){
  $('#stageButtons').addEventListener(type,()=>$('#stageButtons').classList.remove('hideTip'))
}
let start
document.addEventListener('touchstart',e=>{
  const area=!e.target.closest('.btn,.direct,.heroFoot,header') && e.target.closest('.fullPhoto,.stagePic,.hero')
  start=area && e.touches.length===1 ? {x:e.touches[0].clientX,y:e.touches[0].clientY,kind:area.matches('.fullPhoto')?'photo':area.matches('.hero')?'cover':'ritual'} : null
},{passive:true})
document.addEventListener('touchend',e=>{
  if(!start)return
  const t=e.changedTouches[0], dx=t.clientX-start.x
  if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(t.clientY-start.y)*1.6){
    change(start.kind,dx<0?1:-1)
    if(start.kind==='cover') $('.cover').dispatchEvent(new Event('manualchange'))
  }
  start=null
},{passive:true})
document.addEventListener('touchcancel',()=>{start=null},{passive:true})
const reduce=matchMedia('(prefers-reduced-motion: reduce)')
const stick=$('.stick'),cover=$('.cover')
let scheduled=false
function position(){
  const pick=$('.inside:not([hidden]) [data-pick]')?.getBoundingClientRect()
  const hasCta=pick && pick.bottom>0 && pick.top<innerHeight
  const focused=document.activeElement
  const overlapsFocus=focused?.matches('main :focus-visible') && focused.getBoundingClientRect().bottom>innerHeight-stick.offsetHeight
  const show=!hasCta && !overlapsFocus && $('#choose').getBoundingClientRect().bottom<0 && $('.closing').getBoundingClientRect().top>innerHeight-100
  if(typeof updateScenes==='function') updateScenes()
  if(stick.inert===show){
    stick.classList.toggle('show',show)
    stick.inert=!show
  }
  scheduled=false
}
function schedule(){if(!scheduled){scheduled=true;requestAnimationFrame(position)}}
window.addEventListener('scroll',schedule,{passive:true})
window.addEventListener('resize',schedule)
document.addEventListener('focusin',schedule)
document.addEventListener('focusout',schedule)
reduce.addEventListener('change',schedule)
position()
if('ResizeObserver' in window)new ResizeObserver(schedule).observe($('main'))
