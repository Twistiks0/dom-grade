const canvas = document.querySelector('canvas')
const ctx = canvas.getContext('2d')
const counter = document.querySelector('output')
const city = document.querySelector('#city')
let sim, material, hand, last, debt = 0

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
document.querySelector('#reset').onclick = ()=>reset(material)
document.querySelector('#drop').onclick = ()=>{hand=null;sim.drop()}

function point(e) {
  const r = canvas.getBoundingClientRect()
  return {x:(e.clientX-r.left)*400/r.width,y:(e.clientY-r.top)*460/r.height}
}
canvas.onpointerdown = e=>{
  if(hand || e.button!==0) return
  const p = point(e)
  const bodies = sim.weight ? [sim.weight,...sim.parts] : sim.parts
  const body = Matter.Query.point(bodies,p)[0] || sim.parts.find(b=>{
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
  if(e.type==='pointerup'){
    moveHand(e)
    if(!hand.drag) sim.cut(hand.body)
  }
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
  if(b.role==='post') ctx.rotate(Math.PI/2)
  const w = Math.max(b.w,b.h), h = Math.min(b.w,b.h)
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
  if(hand?.body===b) rect(0,0,w,h,'#fff8')
  ctx.restore()
}
function render() {
  ctx.clearRect(0,0,400,460)
  rect(0,444,400,16,ink)
  rect(0,444,400,4,'#c89485')
  for(let x=0;x<400;x+=20){
    ctx.save()
    ctx.translate(x,450)
    ctx.transform(1,0,-.6,1,0,0)
    rect(0,0,10,9,'#e6a14e')
    ctx.restore()
  }
  if(!sim.weight) {
    ctx.save()
    ctx.setLineDash([5,5])
    ctx.strokeStyle='#ffda91'
    ctx.lineWidth=2
    ctx.beginPath()
    ctx.arc(220,34,26,0,2*Math.PI)
    ctx.moveTo(220,61)
    ctx.lineTo(220,120)
    ctx.stroke()
    ctx.restore()
    rect(217,21,6,20,'#ffda91')
    for(let i=0;i<10;i++) rect(209+i,37+i,22-2*i,1,'#ffda91')
  }
  sim.parts.forEach(drawPart)
  for(const j of sim.joints) {
    const {x,y} = sim.center(j)
    disc(x,y,9,ink)
    disc(x,y,6.5,j.stress>.7?'#ff5443':j.stress>.35?'#ffb541':'#96f1ca')
    disc(x,y,3,ink)
  }
  if(sim.weight) {
    const b = sim.weight
    ctx.save()
    ctx.translate(b.position.x,b.position.y)
    ctx.rotate(b.angle)
    disc(0,0,27,ink)
    disc(0,0,24,'#983c35')
    disc(-2,-4,21,'#f8723d')
    disc(-8,-11,6,'#ffd28c')
    rect(-22,0,44,8,ink)
    for(let i=-16;i<20;i+=10) rect(i,2,5,4,'#ffbc5f')
    ctx.restore()
  }
  for(const f of sim.flashes) {
    ctx.save()
    ctx.translate(f.x,f.y)
    ctx.globalAlpha=f.life
    for(let i=0;i<8;i++){
      ctx.rotate(Math.PI/4)
      rect(6+28*(1-f.life),-2,10,4,'#ffdc7f')
    }
    ctx.restore()
  }
  const label = 'Стыки  '+sim.joints.length+' / 11'
  if(counter.textContent!==label) counter.textContent=label
}
function frame(now) {
  debt += Math.min(50,now-(last??now))
  last = now
  while(debt>=step) {
    sim.tick()
    debt-=step
  }
  render()
  requestAnimationFrame(frame)
}
new ResizeObserver(resize).observe(canvas.parentElement)
resize()
reset('wood')
requestAnimationFrame(frame)
