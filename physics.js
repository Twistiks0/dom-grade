const { Engine, Composite, Bodies, Constraint, Vector } = Matter
const materials = {
  wood:     {density:.001, friction:.62, restitution:.14, limit:.58, colors:['#e7994e','#ffda86','#9e5035']},
  concrete: {density:.003, friction:.86, restitution:.05, limit:.52, colors:['#b8b7b4','#fff0d9','#73707c']},
  steel:    {density:.002, friction:.34, restitution:.28, limit:1.55, colors:['#6295ac','#c3f6ff','#355675']}
}
const step = 1000/120
function build(type) {
  const mat = materials[type]
  const engine = Engine.create({constraintIterations:4, positionIterations:8})
  const world = engine.world
  const parts = [], joints = [], flashes = []
  function box(x,y,w,h,options) {
    const body = Bodies.rectangle(x,y,w,h,options)
    Composite.add(world,body)
    return body
  }
  const base = box(200,469,800,50,{isStatic:true})
  for(const x of [-16,416]) box(x,200,32,800,{isStatic:true})
  box(200,-40,400,80,{isStatic:true})
  function beam(x,y,w,h,role,angle=0) {
    const body = box(x,y,w,h,{density:mat.density, friction:mat.friction,
      restitution:mat.restitution,angle,frictionAir:.006})
    Object.assign(body,{w,h,role})
    parts.push(body)
    return body
  }
  // Two pins resist rotation. Measure their separation after each solver step.
  function join(a,b,x,y) {
    const pins = [-8,8].map(dx=>{
      const p = {x:x+dx,y}
      return Constraint.create({bodyA:a,bodyB:b,pointA:Vector.sub(p,a.position),
        pointB:Vector.sub(p,b.position),length:0,stiffness:.38})
    })
    Composite.add(world,pins)
    joints.push({a,b,pins,stress:0})
  }
  let floor = base
  for(const y of [334,218]) {
    const deck = beam(200,y,266,16,'deck')
    const bottom = floor===base ? 444 : floor.position.y-8
    for(const x of [88,312]) {
      const post = beam(x,(bottom+y+8)/2,18,bottom-y-8,'post')
      join(floor,post,x,bottom)
      join(post,deck,x,y+8)
    }
    floor = deck
  }
  const slope = Math.atan2(64,124)
  const roof = [-1,1].map(side=>{
    const r = beam(200+side*64,171,138,14,'roof',side*slope)
    join(floor,r,200+side*116,209)
    return r
  })
  join(...roof,200,141)
  let weight, drag
  function drop() {
    release()
    if(weight) Composite.remove(world,weight)
    weight = Bodies.circle(220,34,26,{density:.016,restitution:.23,friction:.46})
    Composite.add(world,weight)
  }
  function release() {
    if(drag) Composite.remove(world,drag)
    drag = null
  }
  function grab(body,p) {
    release()
    drag = Constraint.create({pointA:p,bodyB:body,pointB:Vector.sub(p,body.position),
      stiffness:.09,damping:.15,length:0})
    Composite.add(world,drag)
    return drag
  }
  function center(j) {
    const [l,r] = j.pins.map(Constraint.pointAWorld)
    return Vector.mult(Vector.add(l,r),.5)
  }
  function snap(j) {
    flashes.push({...center(j),life:1})
    Composite.remove(world,j.pins)
    joints.splice(joints.indexOf(j),1)
  }
  function cut(body) {
    if(body.role!=='post' || !parts.includes(body)) return
    for(const j of [...joints]) if(j.a===body || j.b===body) snap(j)
    Composite.remove(world,body)
    parts.splice(parts.indexOf(body),1)
  }
  function tick() {
    for(let i=flashes.length-1;i>=0;i--) if((flashes[i].life-=.025)<=0) flashes.splice(i,1)
    Engine.update(engine,step)
    for(let i=joints.length-1;i>=0;i--) {
      const j = joints[i]
      const strain = Math.max(...j.pins.map(Constraint.currentLength))
      j.stress = Math.max(j.stress*.97,strain/mat.limit)
      if(j.stress>1) snap(j)
    }
  }
  return {parts,joints,flashes,mat,center,cut,tick,drop,grab,release,get weight(){return weight}}
}
