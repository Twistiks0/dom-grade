const canvas = document.querySelector('canvas')
const ctx = canvas.getContext('2d')
const counter = document.querySelector('output')
const city = document.querySelector('#city')
let sim, material, hand, last, debt = 0
const compass = document.querySelector('#compass')
const needle = document.querySelector('#needle')
const bearing = document.querySelector('#bearing')
const force = document.querySelector('#force')
const strength = document.querySelector('#strength')
let angle

function setAngle(value) {
  angle = (Math.round(value)+360)%360
  const direction = ['С','СВ','В','ЮВ','Ю','ЮЗ','З','СЗ'][Math.round(angle/45)%8]
  needle.style.transform = 'rotate('+angle+'deg)'
  bearing.textContent = angle+'° · '+direction
  compass.setAttribute('aria-valuenow',angle)
  compass.setAttribute('aria-valuetext',bearing.textContent)
}
function aim(e) {
  const r = compass.getBoundingClientRect()
  const x = e.clientX-r.left-r.width/2, y = e.clientY-r.top-r.height/2
  if(Math.hypot(x,y)<5) return
  const degrees = Math.atan2(x,-y)*180/Math.PI
  const nearest = Math.round(degrees/45)*45
  setAngle(Math.abs(nearest-degrees)<5 ? nearest : degrees)
}
compass.onpointerdown = e=>{
  if(e.button!==0) return
  compass.setPointerCapture(e.pointerId)
  aim(e)
}
compass.onpointermove = e=>{
  if(compass.hasPointerCapture(e.pointerId)) aim(e)
}
compass.onkeydown = e=>{
  const delta = {ArrowLeft:-1,ArrowRight:1,ArrowDown:-1,ArrowUp:1}[e.key]
  if(!delta) return
  e.preventDefault()
  setAngle(angle+delta*(e.shiftKey?45:1))
}
setAngle(90)
force.oninput = ()=>strength.value = force.value
strength.oninput = ()=>{
  force.value = strength.value || 0
  if(strength.value && !strength.validity.valid) strength.value = force.value
}
strength.onchange = ()=>strength.value = force.value

function resize() {
  const stage = canvas.parentElement
  const scale = Math.min(stage.clientWidth/400,stage.clientHeight/460)
  canvas.style.width = 400*scale+'px'
  city.style.height = canvas.style.height = 460*scale+'px'
  const pixels = scale*Math.min(devicePixelRatio,2)
  canvas.width = Math.round(400*pixels)
  canvas.height = Math.round(460*pixels)
  ctx.setTransform(canvas.width/400,0,0,canvas.height/460,0,0)
}
function reset(type) {
  hand = null
  material = type
  sim = build(type)
  for(const button of document.querySelectorAll('[data-type]'))
    button.setAttribute('aria-pressed',button.dataset.type===type)
  render()
}
for(const button of document.querySelectorAll('[data-type]'))
  button.onclick = ()=>reset(button.dataset.type)
document.querySelector('#reset').onclick = ()=>{
  strength.value = force.value = 0
  reset(material)
}

function point(e) {
  const r = canvas.getBoundingClientRect()
  return {x:(e.clientX-r.left)*400/r.width,y:(e.clientY-r.top)*460/r.height}
}
canvas.onpointerdown = e=>{
  if(hand || e.button!==0) return
  const p = point(e)
  const body = Matter.Query.point(sim.parts,p)[0] || sim.parts.find(b=>{
    const d = Vector.rotate(Vector.sub(p,b.position),-b.angle)
    return Math.abs(d.x)<b.w/2+12 && Math.abs(d.y)<b.h/2+10
  })
  if(!body) return
  canvas.setPointerCapture(e.pointerId)
  hand = {id:e.pointerId,body,p,x:e.clientX,y:e.clientY}
}
function moveHand(e) {
  if(hand?.id!==e.pointerId) return
  if(!hand.drag && Math.hypot(e.clientX-hand.x,e.clientY-hand.y)>6)
    hand.drag = sim.grab(hand.body,hand.p)
  if(hand.drag) {
    const p = point(e)
    hand.drag.pointA = {x:Math.max(0,Math.min(400,p.x)),y:Math.max(0,Math.min(444,p.y))}
  }
}
canvas.onpointermove = moveHand
canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = e=>{
  if(hand?.id!==e.pointerId) return
  sim.release()
  hand = null
}
function rect(x,y,w,h,color) {
  ctx.fillStyle = color
  ctx.fillRect(x,y,w,h)
}
function disc(x,y,r,color) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.arc(x,y,r,0,Math.PI*2)
  ctx.fill()
}
const ink = '#211b32'
function drawPart(b) {
  ctx.save()
  ctx.translate(b.position.x,b.position.y)
  ctx.rotate(b.angle)
  const {w,h} = b
  const [face,light,dark] = sim.mat.colors
  ctx.translate(-w/2,-h/2)
  rect(-2,-2,w+4,h+4,ink)
  rect(0,0,w,h,face)
  rect(0,0,w,3,light)
  rect(0,h-4,w,4,dark)
  if(material==='wood') {
    for(let i=8;i<w-32;i+=41) {
      rect(i,6,24,1.5,dark)
      rect(i+14,9,16,1,light)
    }
  } else if(material==='concrete') {
    for(let i=4;i<w-3;i+=7) rect(i,4+i%6,2,2,dark)
  } else {
    rect(0,4,w,2,dark)
    for(let i=12;i<w;i+=26) disc(i,h/2+1,1.6,light)
  }
  for(const x of [12,68]) {
    rect(x-2,10,36,43,dark)
    rect(x,9,32,41,'#e1d3bb')
    rect(x+3,12,26,34,ink)
    const lit = (sim.parts.indexOf(b)+(x===12?1:0))%3!==0
    rect(x+4,13,24,32,lit?'#ffc365':'#485475')
    rect(x+4,13,24,11,lit?'#ffebac':'#617094')
    rect(x+15,12,2,34,'#c7b9aa')
    rect(x+3,25,26,2,'#c7b9aa')
    rect(x-3,47,38,4,'#eee1ce')
  }
  if(hand?.body===b) rect(0,0,w,h,'#fff8')
  ctx.restore()
}
let travel = 0
function render() {
  ctx.clearRect(0,0,400,460)
  if(force.valueAsNumber) {
    ctx.save()
    ctx.translate(200,222)
    ctx.rotate((angle-90)*Math.PI/180)
    for(let i=0;i<36;i++) {
      const x = (i*191+travel)%660-330
      const y = i*137%600-300
      rect(x,y,10+force.valueAsNumber*.45,2,'#d7f6ff88')
      rect(x-8,y,4,2,'#d7f6ff55')
    }
    ctx.restore()
  }
  rect(0,444,400,16,ink)
  rect(0,444,400,4,'#c89485')
  for(let x=0;x<400;x+=20){
    ctx.save()
    ctx.translate(x,450)
    ctx.transform(1,0,-.6,1,0,0)
    rect(0,0,10,9,'#e6a14e')
    ctx.restore()
  }
  sim.parts.forEach(drawPart)
  const top = sim.parts[sim.parts.length-1]
  const label = 'Сдвиг верха  '+Math.round(Math.abs(top.position.x-200))+' px'
  if(counter.textContent!==label) counter.textContent=label
}
function frame(now) {
  debt += Math.min(50,now-(last??now))
  last = now
  while(debt>=step) {
    const power = force.valueAsNumber
    travel += power*.04
    sim.tick(angle,power)
    debt-=step
  }
  render()
  requestAnimationFrame(frame)
}
new ResizeObserver(resize).observe(canvas.parentElement)
resize()
reset('wood')
requestAnimationFrame(frame)
