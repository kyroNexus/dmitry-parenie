'use strict'

// Calendar dates are civil dates in the studio's zone. UTC is used only for date arithmetic.
const zonedClock=new Intl.DateTimeFormat('sv-SE',{timeZone:rules.zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
function localNow(){
  const p=Object.fromEntries(zonedClock.formatToParts(new Date()).map(x=>[x.type,x.value]))
  return {date:p.year+'-'+p.month+'-'+p.day,time:p.hour+':'+p.minute}
}
const monthOf=d=>d.slice(0,7)
const readable=(key,year=true)=>new Date(key+'T12:00Z').toLocaleDateString('ru-RU',{timeZone:'UTC',day:'numeric',month:year?'long':'short',year:year?'numeric':undefined}).replace(' г.','')
function dateList(days) {
  if(days.length>1 && days.every(day=>monthOf(day)===monthOf(days[0]))){
    const labels=days.map(day=>Number(day.slice(-2)))
    return labels.slice(0,-1).join(', ')+' и '+readable(days.at(-1)).replace(' ',' ')
  }
  return days.map(d=>readable(d).replace(' ',' ')).join(', ')
}
const emptyBooking=()=>({program:0,guests:1,days:[],time:'',name:'',contact:'',note:''})
let draft=emptyBooking(), step=0, month=monthOf(localNow().date)
let started=false, guestsExplicit=false, routeStart=0, editing=null
let skipGuestStep=false
let receipt=null, ownerAction='', ownerStatus='', ownerReply='', quizStep=0, answers=[]
window.syncBookingCtas=()=>window.renderBookingCtas?.({guestsExplicit,hasReceipt:!!receipt,hasDraft:started&&!receipt})
const chosen=()=>programs[draft.program]
const stepTitles=['Выберите программу','Сколько гостей?','Удобные даты','В какое время?','Ваши контакты','Проверьте заявку']
const quiz=[
  ['Впервые на парении?',['Да, хочу попробовать','Уже пробовал парение']],
  ['Какой жар вам нравится?',['Лёгкий','Умеренный','Сильный','Пока не знаю']],
  ['Как хочется отдохнуть?',['Спокойно погреться','Попариться поэнергичнее']],
  ['С кем планируете прийти?',['Приду один','Придём вдвоём']]
]
function recommendation(){
  const [exp,heat,pace]=answers
  if(heat===0)return [0,'Вы выбрали лёгкий жар. Здесь один заход с берёзовыми вениками. '+(pace?'Попросите мастера поработать вениками энергичнее, сохранив мягкий жар.':'После можно спокойно посидеть за чаем.')]
  if(heat===2 && pace)return [2,'Вы любите погорячее и хотите активное парение. Здесь три захода с нарастающим жаром и отдыхом между ними.']
  if(heat===3 && !pace)return [0,(exp?'Для спокойного отдыха':'Для первого знакомства')+' подойдёт короткая программа с мягким прогревом. Можно прислушаться к ощущениям и выбрать темп.']
  if(heat===2)return [1,'Вы любите жар, но хотите спокойного отдыха. Здесь между заходами есть пауза. Во втором можно попросить добавить пара.']
  return [1,(heat===1?'Вы выбрали средний жар. ':'Пока вы не определились с жаром, можно начать с умеренного. ')+(pace?'Во втором заходе можно добавить пара и ускорить движения вениками.':'Между двумя заходами будет время спокойно отдохнуть.')]
}
function showQuiz(){
  const done=quizStep===quiz.length
  const [id,reason]=done?recommendation():[0,'']
  const p=programs[id], g=done?answers[3]+1:1
  const result=done?`<div class="suggestion">${imageTag(p.photo)}<p>${reason}</p>
    <p class="note">${g===1?'Для одного':'На двоих'} · ${priceLine(p,g)} · Демо</p>
    <button class="btn" data-recommended="${id}">${face('Выбрать даты')}</button>
    <button class="link" data-compare>Сравнить все программы</button></div>`:
    quiz[quizStep][1].map((s,i)=>`<button class="option" data-answer="${i}" aria-pressed="${answers[quizStep]===i}">${s}${icon('next')}</button>`).join('')
  showLayer('simple quiz',`<div class="top">${quizStep?`<button class="tool" aria-label="Назад" data-qback>${icon('back')}</button>`:''}<span class="note">${done?'Вам подойдёт':'Подбор программы · '+(quizStep+1)+' из '+quiz.length}</span>${closeButton}</div>
    <h2 id="modalTitle">${done?p.name:quiz[quizStep][0]}</h2>${result}`)
}
function startProgram(index,g,fromQuiz=false){
  const known=fromQuiz||guestsExplicit
  if(receipt)clearDraft()
  draft.program=index
  draft.guests=g
  guestsExplicit=known
  editing=null
  skipGuestStep=false
  routeStart=known?2:1
  setGuests(g)
  showProgram(index)
  booking(routeStart)
}
function editStep(index){
  editing={returnTo:step,original:structuredClone(draft)}
  booking(index)
}
function finishEdit(save){
  const {returnTo,original}=editing
  if(!save)draft=original
  else {
    if(step===1)guestsExplicit=true
    if(step===0)showProgram(draft.program)
    if(step===1)setGuests(draft.guests)
  }
  editing=null
  booking(returnTo)
}
function guestSummary(){
  return `${draft.guests} ${draft.guests===1?'гость':'гостя'} · ${priceLine(chosen(),draft.guests)}`
}
function booking(index){
  started=true
  step=index
  if(!editing)routeStart=Math.min(routeStart,index)
  const progressStep=editing?.returnTo??step
  const shownStep=progressStep-routeStart+1-(skipGuestStep && progressStep>1?1:0)
  const total=stepTitles.length-routeStart-Number(skipGuestStep)
  const p=chosen()
  const next=editing?(editing.returnTo===5?'К проверке':'Сохранить выбор'):[skipGuestStep?'Выбрать даты':'Указать число гостей','Выбрать даты','Выбрать время','Указать контакты','Проверить заявку','Оформить в демо'][step]
  window.syncBookingCtas()
  showLayer('booking',`
    <aside class="summary">${imageTag(p.photo,'340px')}
      <div aria-live="polite" aria-atomic="true"><strong>${p.name}</strong><span>${guestSummary()}</span></div>
      ${!editing&&step>=2&&step<5?'<button class="summaryEdit" data-edit-guests aria-label="Изменить число гостей">Изменить</button>':''}
    </aside>
    <div class="workflow">
      <div class="top">
        ${step||editing?`<button data-back class="tool" aria-label="Назад">${icon('back')}</button>`:''}
        <span class="note">${editing?'Изменить выбор':`Пример записи · Шаг ${shownStep} из ${total}`}</span>${closeButton}
        <div class="progress"><i style="width:${shownStep*100/total}%"></i></div>
      </div>
      <div class="pane step${step}"><h2 id="modalTitle">${stepTitles[step]}</h2>${content()}</div>
      <div class="actions">
        <p class="warning" role="alert"></p>
        <button class="btn" data-forward>${face(next,step===5?'check':'arrow')}</button>
        <p class="note">${rules.notice}</p>
      </div>
    </div>`)
  if(step===2)renderCalendar()
  fitKeyboard()
}
function option(id,title,info,selected,kind){
  return `<button class="option" data-${kind}="${id}" aria-pressed="${selected}"><span>${title}${info?'<small>'+info+'</small>':''}</span><i>${icon('check')}</i></button>`
}
function programOption(p,i){
  return option(i,p.name,p.heat+' · '+priceLine(p,draft.guests),i===draft.program,'program')+
    `<p class="programInfo" ${i===draft.program?'':'hidden'}>${p.included}</p>`
}
function content(){
  switch(step){
    case 0:return `<p class="note">Примерные цены ${draft.guests===1?'за одного гостя':'за двоих'}. Условия аренды уточняются отдельно.</p>
      ${programs.map(programOption).join('')}
      ${editing?'':'<button class="link" data-quiz>Помочь с выбором '+icon('up')+'</button>'}`
    case 1:return `<p class="note">Время указано вместе с отдыхом и чаем.</p>
      ${Array.from({length:totalGuests},(_,i)=>option(i+1,guestLabel(i+1),priceLine(chosen(),i+1),draft.guests===i+1,'count')).join('')}
      <p class="note">Для двоих указана общая цена. Парение по очереди, отдых вместе.</p>`
    case 2:return `<p class="note">Отметьте удобные дни. Мастер отдельно подтвердит один из них.</p>
      <p class="calendarCount" role="status" aria-atomic="true"></p><div id="calendar"></div><div class="days"></div>`
    case 3:return `<p class="note">Укажите удобное время ${rules.localTime}. Точный час согласуем позже.</p>
      ${rules.times.map((t,i)=>option(i,t,'',draft.time===t,'time')).join('')}
      <p class="note">Точное время можно написать в комментарии.</p>`
    case 4:return `<div class="sample"><p class="note">Можно указать вымышленные данные.</p><button class="link" data-sample>Заполнить примером</button></div>
      <label><span id="nameLabel">Как вас зовут?</span><input id="guestName" name="name" type="text" data-field="name" autocomplete="off" maxlength="60" placeholder="Имя" value="${escapeText(draft.name)}" aria-labelledby="nameLabel" aria-describedby="nameHint" required><span id="nameHint" class="fieldHint" role="alert"></span></label>
      <label><span id="contactLabel">Телефон или Telegram</span><input type="text" name="contact" data-field="contact" maxlength="60" autocomplete="off" autocapitalize="off" spellcheck="false" value="${escapeText(draft.contact)}" aria-labelledby="contactLabel" aria-describedby="contactExample contactHint" required><span id="contactExample" class="contactExample">Например, ${rules.contactHint}</span><span id="contactHint" class="fieldHint" role="alert"></span></label>
      <label>Комментарий <span class="note">по желанию</span><textarea name="note" rows="3" maxlength="400" data-field="note" placeholder="Например, в пятницу после 18 часов">${escapeText(draft.note)}</textarea></label>`
    case 5:return `<dl>${[
        ['Программа',chosen().name,0],['Гости',draft.guests,1],
        ['Желаемые даты',dateList(draft.days),2],['Время',draft.time,3],
        ['Имя и контакт',[draft.name,draft.contact].map(escapeText).join('<br>')+
          (draft.note?'<span class="comment"><small>Комментарий</small>'+escapeText(draft.note)+'</span>':''),4]
      ].map(([label,v,i])=>`<div class="review"><dt>${label}</dt><dd><span class="value">${v}</span><button class="tool" data-edit="${i}" aria-label="Изменить. ${label}">${icon('edit')}</button></dd></div>`).join('')}</dl>
      <p class="total">Примерная стоимость <strong>≈ ${money(chosen().prices[draft.guests-1])}</strong></p><button class="link" data-reset>Начать заново</button>`
  }
}
function refreshSummary(){
  const p=chosen()
  if(step===0){
    $('.summary img').outerHTML=imageTag(p.photo,'340px')
    $$('.programInfo').forEach((el,i)=>el.hidden=i!==draft.program)
  }
  $('.summary>div').innerHTML=`<strong>${p.name}</strong><span class="updated">${guestSummary()}</span>`
}
function renderCalendar(selected,dropIndex){
  const today=localNow().date
  if(month<monthOf(today))month=monthOf(today)
  const first=new Date(month+'-01T00:00Z')
  const end=new Date(Date.UTC(first.getUTCFullYear(),first.getUTCMonth()+1,0)).getUTCDate()
  const label=first.toLocaleDateString('ru-RU',{month:'long',year:'numeric',timeZone:'UTC'}).replace(' г.','')
  const count=draft.days.length
  $('.calendarCount').textContent=`Выбрано ${count} из ${rules.maxDates}`+(count===rules.maxDates?'. Уберите день, чтобы выбрать другой.':'')
  $('#calendar').innerHTML=`<div class="month"><button aria-label="Предыдущий месяц" class="tool" data-move="-1" ${month<=monthOf(today)?'disabled':''}>${icon('prev')}</button>
    <strong aria-live="polite">${label}</strong><button class="tool" aria-label="Следующий месяц" data-move="1">${icon('next')}</button></div>
    <div class="grid">${['Пн','Вт','Ср','Чт','Пт','Сб','Вс'].map(x=>'<span>'+x+'</span>').join('')}
    ${'<i></i>'.repeat((first.getUTCDay()+6)%7)}
    ${Array.from({length:end},(_,i)=>{
      const key=month+'-'+two(i+1)
      return `<button data-day="${key}" aria-label="${readable(key)}" aria-pressed="${draft.days.includes(key)}" ${key<today?'disabled':key===today?'aria-current="date"':''}>${i+1}</button>`
    }).join('')}</div>${month===monthOf(today)&&!today.endsWith('-01')?'<span class="pastNote">Прошедшие даты недоступны</span>':''}`
  $('.days').innerHTML=draft.days.map(d=>`<button data-drop="${d}" aria-label="Убрать ${readable(d)}">${readable(d,false)} ${icon('close')}</button>`).join('')
  if(selected){
    const buttons=$$('[data-drop]')
    const target=dropIndex!==undefined?buttons[Math.min(dropIndex,count-1)]:$('[data-day="'+selected+'"]:enabled')
    const focusTarget=target||$('[data-day]:enabled')
    focusTarget?.focus({preventScroll:true})
    focusTarget?.scrollIntoView({block:'nearest'})
    if(target && !reduce.matches && draft.days.includes(selected)){
      target.animate([{transform:'scale(.83)'},{transform:'scale(1)'}],{duration:190})
    }
  }
}
function error(text,field){
  const notice=$('.warning')
  const hint=field?.closest('label')?.querySelector('.fieldHint')
  $$('.fieldHint').forEach(el=>el.textContent='')
  if(hint)hint.textContent=text
  if(notice)notice.textContent=hint?'':text
  if(field){
    field.setAttribute('aria-invalid','true')
    field.focus()
    const focusBlock=hint?field.closest('label'):field
    focusBlock.scrollIntoView({block:'center'})
  }
  return false
}
const isValidName=value=>/^[\p{L}][\p{L}\p{M} .’'\-]*$/u.test(value.trim())
function isValidContact(value){
  const c=value.trim()
  const phone=/^\+?[\d\s()\-]+$/.test(c) && /^(?:7|8)\d{10}$/.test(c.replace(/\D/g,''))
  const telegram=/^@[A-Za-z][A-Za-z0-9_]{3,30}[A-Za-z0-9]$/.test(c)
  return phone||telegram
}
function fillExample(){
  const example={name:'Алексей',contact:'@demo_guest',note:'Подскажите, что взять с собой?'}
  const valid={name:isValidName,contact:isValidContact,note:value=>!!value.trim()}
  $$('[data-field]',dialog).forEach(field=>{
    const key=field.dataset.field
    if(!valid[key](field.value))field.value=example[key]
    draft[key]=field.value
    field.removeAttribute('aria-invalid')
  })
  error('')
}
function validate(){
  if(step===2||step===5){
    const now=localNow().date
    if(draft.days.some(day=>day<now)){
      draft.days=draft.days.filter(day=>day>=now);month=monthOf(now);booking(2)
      return error('Прошедшие даты сняты. Проверьте выбор.')
    }
    if(!draft.days.length)return error('Отметьте хотя бы один день в календаре.')
  }
  if(step===3&&!draft.time)return error('Выберите удобное время или «В любое время».')
  if(step===4){
    for(const k of ['name','contact','note']) draft[k]=draft[k].trim()
    if(!isValidName(draft.name))return error('Введите имя буквами.',$('[data-field="name"]'))
    if(!isValidContact(draft.contact))return error('Введите 11 цифр, начиная с 7 или 8, или ник латиницей с @.',$('[data-field="contact"]'))
  }
  return true
}
// Local adapter. For a live site replace this boundary with an explicit HTTPS submission.
function makePreview(data){
  const p=programs[data.program],pos=data.guests-1
  return {...data,days:[...data.days],title:p.name,duration:p.minutes[pos],cost:money(p.prices[pos]),stamp:localNow().time,proposedSlot:null,confirmedSlot:null}
}
function success(){
  step=6
  window.syncBookingCtas()
  showLayer('simple success',`<div class="top"><span class="note">Демоверсия</span>${closeButton}</div>
    <div class="seal">${icon('check')}</div><h2 id="modalTitle">Пример заявки готов</h2>
    <p>Ничего не отправлено. Дата не забронирована.</p>
    <button class="btn" data-owner>${face('Посмотреть пример для мастера','up')}</button>
    <button class="link" data-reset>Начать заново</button>`)
}
function clearDraft(){
  draft=emptyBooking();month=monthOf(localNow().date);step=0;editing=null;receipt=null;ownerAction=ownerReply=ownerStatus=''
  guestsExplicit=false;started=false;routeStart=0;skipGuestStep=false
}
function reset(){
  clearDraft()
  setGuests(1);showProgram(innerWidth<=760?-1:0);booking(0)
}
function ownerView(){
  step=7
  const r=receipt
  const lines=[
    ['Гость',r.name],['Программа',r.title+' · '+r.duration+' мин'],['Гостей',r.guests],
    ['Желаемые даты',dateList(r.days)],['Время',r.time+' · '+master.city],['Стоимость','≈ '+r.cost+' за визит'],
    ['Контакт',r.contact],['Комментарий',r.note||'Без комментария']
  ]
  showLayer('telegram',`<div class="chatTop"><button class="tool" data-done aria-label="Вернуться к заявке">${icon('back')}</button><div class="avatar">${branch}</div>
    <div><h2 id="modalTitle">Глазами мастера</h2><small>бот · демо Telegram</small></div>${closeButton}</div>
    <div class="chat"><div class="bubble"><strong id="incoming">Новая заявка</strong><p class="visitSlot" hidden></p>
    ${lines.map(([k,v])=>`<p><b>${k}</b> · ${escapeText(v)}</p>`).join('')}
    <time>${r.stamp}</time></div>
    <div class="replies">
      <button data-owner-action="confirm">Подтвердить</button>
      <button data-owner-action="offer">Предложить другое время</button>
      <button data-owner-action="contact">Связаться с гостем</button>
      <button data-owner-action="reject">Отклонить</button>
    </div><div class="response" role="status"></div><div class="compose"></div></div>
    <div class="chatEnd"><span>Демо без отправки</span><button data-reset>Начать заново</button></div>`)
  renderStatus()
}
function renderStatus(){
  const decided=ownerStatus==='Визит подтверждён'||ownerStatus==='Заявка отклонена'
  const slot=receipt.confirmedSlot||receipt.proposedSlot
  const state=receipt.confirmedSlot?'confirmed':receipt.proposedSlot?'proposed':decided?'rejected':'pending'
  $('#incoming').textContent=ownerStatus||'Новая заявка'
  const line=$('.visitSlot')
  line.hidden=!slot
  line.dataset.state=state
  line.textContent=slot?`${readable(slot.date)}, ${slot.time} · ${master.city}`:''
  $$('[data-owner-action]').forEach(button=>{
    button.hidden=decided && button.dataset.ownerAction!=='contact'
  })
  $('.response').innerHTML=`<div class="status" data-state="${state}">${escapeText(ownerStatus||'Ожидает ответа')}</div>
    ${ownerReply?`<div class="answer"><b>Так выглядел бы ответ</b><p>${escapeText(ownerReply)}</p></div><button data-clear>Попробовать другой ответ</button>`:''}`
}
function ownerForm(action){
  ownerAction=action
  const r=receipt,now=localNow()
  const titles={confirm:'Подтверждение визита',offer:'Другой вариант',contact:'Сообщение гостю',reject:'Отклонить заявку?'}
  const dateChoice=action==='offer'?`<label>Другая дата<input name="visitDate" type="date" id="visitDate" min="${now.date}" value="${r.days[0]}"></label>`:
    `<label>Одна из дат гостя<select name="visitDate" id="visitDate">${r.days.map(d=>`<option value="${d}">${readable(d)}</option>`).join('')}</select></label>`
  const fragment=action==='reject'?'<p>Это изменит статус только в демо.</p>':action==='contact'?
    `<label>Для ${escapeText(r.contact)}<textarea name="message" id="message" rows="3" maxlength="400">${escapeText(r.name)}, здравствуйте! Обсудим время парения?</textarea></label>`:
    dateChoice+`<label>Время · ${master.city}<input name="visitTime" id="visitTime" type="time"></label>`
  $('.compose').innerHTML=`<div class="bubble"><div class="top"><b>${titles[action]}</b><button class="tool" data-dismiss aria-label="Отменить действие">${icon('close')}</button></div>${fragment}
  <p class="warning" role="alert"></p>
  <button class="apply" data-apply>${{confirm:'Подтвердить визит',offer:'Показать предложение',reject:'Да, отклонить',contact:'Показать ответ'}[action]}</button></div>`
  const first=$('.compose :is(input,select,textarea)')||$('[data-dismiss]')
  first.focus({preventScroll:true})
  $('.compose').scrollIntoView({block:'nearest'})
}
function applyAction(){
  const r=receipt,hello=r.name+', здравствуйте! '
  if(ownerAction==='contact'){
    const text=$('#message').value.trim()
    if(!text)return error('Введите текст сообщения.',$('#message'))
    if(ownerStatus && ownerStatus!=='Ответ подготовлен')ownerReply+='\n\n'+text
    else{ownerStatus='Ответ подготовлен';ownerReply=text}
  }else if(ownerAction==='reject'){
    receipt.confirmedSlot=receipt.proposedSlot=null
    ownerStatus='Заявка отклонена';ownerReply=hello+'В этот раз принять вас не получится.'
  }else{
    const date=$('#visitDate').value,time=$('#visitTime').value,now=localNow()
    if(!date||date<now.date)return error('Укажите сегодняшнюю или будущую дату.',$('#visitDate'))
    if(!time||date===now.date&&time<=now.time)return error('Укажите время в будущем.',$('#visitTime'))
    const slot=readable(date)+' в '+time
    const confirm=ownerAction==='confirm'
    if(confirm)receipt.confirmedSlot={date,time}
    else receipt.proposedSlot={date,time}
    ownerStatus=confirm?'Визит подтверждён':'Предложено другое время'
    ownerReply=hello+(confirm?'Жду вас '+slot+'. Программа «'+r.title+'».':'Вам подойдёт '+slot+'?')
  }
  $('.compose').replaceChildren()
  renderStatus()
  $('[data-clear]').focus({preventScroll:true})
  $('.response').scrollIntoView({block:'nearest'})
}


dialog.addEventListener('input',e=>{
  if(e.target.dataset.field)draft[e.target.dataset.field]=e.target.value
  e.target.removeAttribute('aria-invalid')
  const hint=e.target.closest('label')?.querySelector('.fieldHint')
  if(hint)hint.textContent=''
  if($('.warning'))$('.warning').textContent=''
})
function chooseOption(b){
  $$('.option',dialog).forEach(item=>item.setAttribute('aria-pressed',item===b))
  error('')
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b||b.disabled)return
  const x=b.dataset
  if('guests' in x){
    guestsExplicit=true
    if(!receipt){
      draft.guests=+x.guests
      if(editing)editing.original.guests=draft.guests
      if(!editing && step===0)skipGuestStep=true
      if(started && !editing && step===1)step=2
    }
    window.syncBookingCtas()
  }
  if('book' in x){
    if(receipt){step===7?ownerView():success();return}
    if(!started){draft.guests=guestCount;if(active>=0)draft.program=active}
    booking(step)
  }
  if('pick' in x)startProgram(+x.pick,guestCount)
  if('quiz' in x){quizStep=0;answers=[];showQuiz()}
  if('answer' in x){answers[quizStep++]=+x.answer;showQuiz()}
  if('qback' in x){quizStep--;showQuiz()}
  if('recommended' in x)startProgram(+x.recommended,answers[3]+1,true)
  if('compare' in x){
    dialog.close()
    const count=answers[3]+1
    guestsExplicit=true
    if(!receipt){
      draft.guests=count
      if(!editing && step===0)skipGuestStep=true
      if(editing)editing.original.guests=count
    }
    setGuests(count)
    showProgram(recommendation()[0])
    window.syncBookingCtas()
    $('#programs').scrollIntoView()
  }
  if('program' in x){draft.program=+x.program;chooseOption(b);refreshSummary();if(!editing)showProgram(draft.program)}
  if('count' in x){
    draft.guests=+x.count
    chooseOption(b)
    refreshSummary()
    if(!editing){
      guestsExplicit=true
      setGuests(draft.guests)
      window.syncBookingCtas()
    }
  }
  if('time' in x){draft.time=rules.times[+x.time];chooseOption(b)}
  if('move' in x){
    const ref=new Date(month+'-01T00:00Z')
    ref.setUTCMonth(ref.getUTCMonth()+Number(x.move))
    month=monthOf(ref.toISOString())
    renderCalendar()
    const arrow=$('[data-move="'+x.move+'"]:enabled')||$('[data-move]:enabled')
    arrow.focus({preventScroll:true})
  }
  if('day' in x||'drop' in x){
    const key=x.day||x.drop
    const dropIndex=x.drop?$$('[data-drop]').indexOf(b):undefined
    error('')
    if(draft.days.includes(key))draft.days=draft.days.filter(d=>d!==key)
    else if(key<localNow().date)return error('Этот день уже прошёл.')
    else if(draft.days.length>=rules.maxDates)return error('Можно выбрать до '+rules.maxDates+' дней. Снимите отметку с одного дня.')
    else{draft.days.push(key);draft.days.sort()}
    renderCalendar(key,dropIndex)
  }
  if('sample' in x)fillExample()
  if('back' in x){
    if(editing)finishEdit(false)
    else booking(skipGuestStep && step===2?0:Math.max(0,step-1))
  }
  if('forward' in x&&validate()){
    if(step===5){
      receipt=makePreview(draft);ownerStatus=ownerReply=''
      success()
    }else if(editing)finishEdit(true)
    else {
      if(step===1)guestsExplicit=true
      booking(skipGuestStep && step===0?2:step+1)
    }
  }
  if('edit' in x)editStep(+x.edit)
  if('editGuests' in x)editStep(1)
  if('reset' in x)reset()
  if('owner' in x)ownerView()
  if('done' in x)success()
  if('ownerAction' in x)ownerForm(x.ownerAction)
  if('dismiss' in x){$('.compose').replaceChildren();$('[data-owner-action="'+ownerAction+'"]').focus()}
  if('apply' in x)applyAction()
  if('clear' in x){
    ownerStatus=ownerReply=''
    receipt.confirmedSlot=receipt.proposedSlot=null
    $('.compose').replaceChildren()
    renderStatus()
    $('[data-owner-action]:not([hidden])').focus()
  }
})
window.syncBookingCtas()
// On mobile the visual viewport shrinks when the on-screen keyboard opens.
function fitKeyboard(){
  if(!window.visualViewport)return
  const vv=window.visualViewport
  dialog.classList.toggle('short',vv.height<420 && dialog.matches('.booking,.telegram'))
  dialog.style.setProperty('--visible',vv.height+'px')
  dialog.style.setProperty('--offset',vv.offsetTop+'px')
  if(dialog.open && document.activeElement?.matches('input,textarea')){
    const input=document.activeElement
    const focusBlock=input.hasAttribute('aria-invalid')?input.closest('label')||input:input
    requestAnimationFrame(()=>focusBlock.scrollIntoView({block:'nearest'}))
  }
}
window.visualViewport?.addEventListener('resize',fitKeyboard)
window.visualViewport?.addEventListener('scroll',fitKeyboard)
fitKeyboard()

