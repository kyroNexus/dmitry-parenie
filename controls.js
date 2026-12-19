'use strict'
;(() => {
  const fine = matchMedia('(any-hover: hover) and (any-pointer: fine)')
  const selector = '.btn, .direct'
  const states = new WeakMap()
  const moving = new Set()
  let hovered, pressed, frame = 0, last = 0

  // Two critically damped axes. A direction change keeps the current velocity.
  function advance(axis, dt, speed) {
    const delta = axis.pos - axis.goal
    const a = axis.velocity + speed * delta
    const falloff = Math.exp(-speed * dt)
    axis.pos = axis.goal + (delta + a * dt) * falloff
    axis.velocity = (axis.velocity - speed * a * dt) * falloff
    return Math.abs(axis.pos - axis.goal) < .02 && Math.abs(axis.velocity) < .3
  }
  function tick(now) {
    const dt = last ? Math.min((now - last) / 1000, .05) : 1/60
    frame = 0
    for (const el of moving) {
      const {x, y} = states.get(el)
      const active = el === hovered
      const speed = active ? 36 : 24
      const doneX = advance(x, dt, speed)
      const doneY = advance(y, dt, speed)
      if (!el.isConnected || (doneX && doneY)) {
        moving.delete(el)
        x.pos = x.goal
        y.pos = y.goal
        x.velocity = y.velocity = 0
        if (!active || !el.isConnected) {
          el.style.removeProperty('--pull')
          if (el === hovered) release()
          continue
        }
      }
      el.style.setProperty('--pull', x.pos.toFixed(2)+'px '+y.pos.toFixed(2)+'px')
    }
    last = moving.size ? now : 0
    if (moving.size) requestTick()
  }
  function requestTick() {
    if (!frame) frame = requestAnimationFrame(tick)
  }
  const axis = () => ({pos:0, velocity:0, goal:0})
  function aim(el, x, y) {
    if (!states.has(el)) states.set(el, {x:axis(), y:axis()})
    const state = states.get(el)
    moving.add(el)
    state.x.goal = x
    state.y.goal = y
    requestTick()
  }
  function release() {
    if (!hovered) return
    const el = hovered
    hovered = null
    el.classList.remove('lit-edge')
    if (el.isConnected) aim(el, 0, 0)
  }
  function endPress() {
    pressed?.classList.remove('touching')
    pressed = null
  }
  function track(event) {
    const el = event.target.closest(selector)
    if (!el || el.matches(':disabled') || !event.isPrimary) return
    const mouse = event.pointerType === 'mouse'
    if (mouse ? !fine.matches : event.type !== 'pointerdown') return
    if (el !== hovered || !mouse) release()
    // Touch browsers can defer :active until the finger lifts.
    if (!mouse) {
      endPress()
      pressed = el
      el.classList.add('touching')
    }
    if (reduce.matches) return
    const box = el.getBoundingClientRect()
    const x = (event.clientX - box.left) / box.width
    const y = (event.clientY - box.top) / box.height
    el.style.setProperty('--hot-x',(x * 100).toFixed(1)+'%')
    el.style.setProperty('--hot-y',(y * 100).toFixed(1)+'%')
    if (!mouse) return
    hovered = el
    el.classList.add('lit-edge')
    const pull = el.closest('dialog') ? 3 : el.matches('.direct') ? 5 : 8
    aim(el, (x * 2 - 1) * pull, (y * 2 - 1) * pull * .56)
  }
  function clearMotion() {
    endPress()
    release()
    cancelAnimationFrame(frame)
    frame = last = 0
    for (const el of moving) {
      el.style.removeProperty('--pull')
      states.delete(el)
    }
    moving.clear()
  }
  for (const type of ['pointerover','pointermove','pointerdown']) {
    document.addEventListener(type, track, {passive:true})
  }
  document.addEventListener('pointerout', e => {
    if (hovered && e.target === hovered) release()
  })
  document.addEventListener('pointerup', endPress, true)
  document.addEventListener('pointercancel', endPress, true)
  document.addEventListener('pointercancel', release)
  document.addEventListener('scroll', release, {capture:true, passive:true})
  document.addEventListener('click', release, true)
  dialog.addEventListener('close', release)
  window.addEventListener('blur', clearMotion)
  window.addEventListener('resize', clearMotion)
  fine.addEventListener('change', clearMotion)
  reduce.addEventListener('change', clearMotion)
})()
