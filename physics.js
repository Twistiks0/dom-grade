const { Engine, Composite, Bodies, Body, Constraint, Vector } = Matter
const materials = {
  wood:     {density:.001, friction:.62, restitution:.14, colors:['#e7994e','#ffda86','#9e5035']},
  concrete: {density:.003, friction:.86, restitution:.05, colors:['#b8b7b4','#fff0d9','#73707c']},
  steel:    {density:.002, friction:.34, restitution:.28, colors:['#6295ac','#c3f6ff','#355675']}
}
const step = 1000/120
function build(type) {
  const mat = materials[type]
  const engine = Engine.create({positionIterations:12,velocityIterations:10})
  const world = engine.world
  const parts = []
  function box(x,y,w,h,options) {
    const body = Bodies.rectangle(x,y,w,h,options)
    Composite.add(world,body)
    return body
  }
  box(200,469,800,50,{isStatic:true})
  for(const x of [-16,416]) box(x,200,32,800,{isStatic:true})
  box(200,-40,400,80,{isStatic:true})

  const w = 112, h = 60
  for(let i=0;i<5;i++) {
    const body = box(200,444-(i+.5)*h,w,h,{
      density:mat.density, friction:mat.friction, frictionStatic:1,
      restitution:mat.restitution, frictionAir:.018
    })
    parts.push(Object.assign(body,{w,h}))
  }

  let drag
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
  function tick(angle,force) {
    if(force>0) {
      const radians = angle*Math.PI/180
      const direction = {x:Math.sin(radians),y:-Math.cos(radians)}
      // Вверху ветер сильнее. При одинаковой нагрузке тяжёлые этажи ускоряются медленнее.
      for(const body of parts) {
        const height = (444-body.position.y)/(5*h)
        const load = .00022*force*height
        Body.applyForce(body,body.position,Vector.mult(direction,load))
      }
    }
    Engine.update(engine,step)
  }
  return {parts,mat,tick,grab,release}
}
