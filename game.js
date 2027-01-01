'use strict';

const $ = id => document.getElementById(id);
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const W = 260, H = 124, step = 1 / 120;
const ink = '#20354a';
const materials = {
  wood: { name: 'Дерево', hp: 100, price: 100, mass: 1, rent: 5, people: 2, color: '#edb777' },
  brick: { name: 'Кирпич', hp: 220, price: 300, mass: 1.55, rent: 8, people: 3, color: '#de7655' }
};
const events = { wind: 'Сильный ветер', quake: 'Землетрясение' };
const random = (a, b) => a + Math.random() * (b - a);
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));

let floors, debris, money, selected, preview, hazard, penalty, base, baseV, gust;
let width, height, ground, scale, center, dirty;
let message = '';

function floor(type, offset) {
  const mat = materials[type];
  function part(kind, x, y, w, h, mass, strength) {
    return { kind, x, y, w, h, mass, strength: strength * random(.7, 1.3) * mat.mass,
      dx: 0, v: 0, loose: false };
  }
  return {
    type, mat, offset, x: 0, v: 0, hp: mat.hp, people: mat.people,
    parts: [
      part('window', -86, -67, 46, 54, .7, 19),
      part('window', -12, -60, 54, 72, .8, 24),
      part('window', 66, -73, 44, 46, .7, 16),
      part('balcony', -12, -34, 84, 34, 1.7, 43),
      part('ac', 88, -27, 47, 26, 1.2, 33)
    ]
  };
}

function restart() {
  floors = [floor('wood', 0)];
  debris = [];
  money = 500;
  base = baseV = gust = penalty = 0;
  hazard = null;
  toggleDebug(false);
  home();
}

function home(text = '') {
  preview = null;
  selected = -1;
  message = text;
  refresh();
}

function toggleDebug(open) {
  $('panel').hidden = !open;
  $('debug').setAttribute('aria-expanded', open);
}

function stats() {
  $('money').textContent = money + ' $';
  $('count').textContent = floors.length;
  $('people').textContent = floors.reduce((n, f) => n + f.people, 0);
}

function repairCost(f) {
  let damage = .25 * (1 - f.hp / f.mat.hp);
  for (const p of f.parts) if (p.loose) damage += p.kind === 'window' ? .01 : .03;
  return Math.ceil(f.mat.price * damage);
}

function refresh() {
  stats();
  const f = floors[selected];
  const building = !hazard && floors.length > 0;
  $('shop').classList.toggle('inactive', !building || !!f || !!preview);
  $('start').hidden = false;
  $('back').hidden = true;
  $('meter').hidden = !hazard;
  $('details').hidden = !building || !f;
  $('placing').hidden = !building || !preview;
  $('lost').hidden = !!hazard || floors.length > 0;
  $('status').hidden = !hazard;
  $('wood').disabled = money < 100;
  $('brick').disabled = money < 300;
  if (hazard) {
    $('event').textContent = events[hazard.kind];
    $('hint').textContent = 'Идёт событие';
  } else if (!building) {
    $('hint').textContent = 'Дом обрушился';
  } else if (preview) {
    $('place').textContent = 'Поставить · ' + preview.mat.price + ' $';
    $('left').disabled = preview.offset <= -60;
    $('right').disabled = preview.offset >= 60;
    $('hint').textContent = preview.mat.name + ' · Выбери положение стрелками';
  } else if (f) {
    const cost = repairCost(f);
    $('hint').textContent = 'Этаж ' + (selected + 1) + ' · ' + f.mat.name + ' · Прочность ' + Math.ceil(f.hp) + '/' + f.mat.hp;
    $('repair').textContent = cost ? 'Ремонт · ' + cost + ' $' : 'Целый этаж';
    $('repair').disabled = !cost || money < cost;
    $('upgrade').hidden = f.type === 'brick';
    $('upgrade').disabled = money < 220;
  } else {
    $('hint').textContent = message || 'Выбери материал или нажми на этаж';
  }
  layout();
}

function layout() {
  dirty = true;
  width = canvas.parentElement.clientWidth;
  height = canvas.parentElement.clientHeight;
  const ratio = Math.min(devicePixelRatio, 2);
  if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  // Оставляем место под магазин даже во время события.
  ground = Math.round($('shop').getBoundingClientRect().top - $('hint').offsetHeight - 14);
  const top = document.querySelector('header').getBoundingClientRect().bottom + 18;
  center = width / 2;
  const span = Math.max(0, ...floors.map(f => Math.abs(f.offset)), Math.abs(preview?.offset || 0));
  scale = Math.min(1.46, (width - 100) / (W + 2 * span), (ground - top) / ((floors.length + 1) * H + 18));
  scale = Math.max(.05, scale);
  $('targets').replaceChildren();
  if (hazard || preview || !floors.length) return;
  function target(i, x, click) {
    const button = document.createElement('button');
    Object.assign(button.style, {
      left: center + (x - W / 2) * scale + 'px', top: ground - (i + 1) * H * scale + 'px',
      width: W * scale + 'px', height: H * scale + 'px'
    });
    button.onclick = click;
    $('targets').append(button);
    return button;
  }
  floors.forEach((f, i) => {
    const btn = target(i, f.offset, () => {
      selected = selected === i ? -1 : i;
      refresh();
    });
    btn.setAttribute('aria-label', 'Этаж ' + (i + 1) + ', ' + f.mat.name);
    if (i === selected) btn.className = 'selected';
  });
  const add = target(floors.length, 0, () => {
    home(money < 100 ? 'Не хватает денег' : 'Выбери материал нового этажа');
    $('start').hidden = true;
    $('back').hidden = false;
  });
  add.id = 'add';
  add.setAttribute('aria-label', 'Новый этаж');
  add.innerHTML = W * scale > 160 ? '<b>+</b> Новый этаж' : '+';
}

$('debug').onclick = () => toggleDebug($('panel').hidden);
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('#debug, #panel')) toggleDebug(false);
});
$('cash').onclick = () => { money += 1000; refresh(); };
$('reset').onclick = $('again').onclick = restart;
$('back').onclick = $('cancel').onclick = $('close').onclick = () => home();
for (const type of ['wood', 'brick']) {
  $(type).onclick = () => {
    preview = floor(type, 0);
    refresh();
  };
}
$('left').onclick = () => { preview.offset -= 30; refresh(); };
$('right').onclick = () => { preview.offset += 30; refresh(); };
$('place').onclick = () => {
  money -= preview.mat.price;
  floors.push(preview);
  home();
};
function replaceFloor(type, cost) {
  const old = floors[selected];
  const next = floor(type, old.offset);
  next.people = old.people;
  floors[selected] = next;
  money -= cost;
  home();
}
$('upgrade').onclick = () => replaceFloor('brick', 220);
$('repair').onclick = () => replaceFloor(floors[selected].type, repairCost(floors[selected]));
$('start').onclick = () => {
  const choice = $('choice').value;
  const kind = choice === 'random' ? (Math.random() < .5 ? 'wind' : 'quake') : choice;
  hazard = { kind, t: 0, duration: random(8, 15), direction: Math.random() < .5 ? -1 : 1, broken: 0 };
  penalty = 0;
  debris = [];
  toggleDebug(false);
  refresh();
};

function finish() {
  const income = floors.reduce((sum, f) => sum + f.people * (f.mat.rent - 1) - f.mat.price / 100, 0) - penalty;
  const change = Math.max(-money, Math.round(income));
  money += change;
  const result = 'Оторвано деталей · ' + hazard.broken + '  /  ' + (change >= 0 ? '+' : '') + change + ' $';
  hazard = null;
  home(result);
}

// Координаты в системе дома. Начало на фундаменте, ось Y направлена вниз.
function release(f, i, p) {
  p.loose = true;
  hazard.broken++;
  const direction = gust ? Math.sign(gust) : Math.sign(p.x);
  debris.push({
    ...p, x: f.offset + f.x + p.x + p.dx, y: -i * H + p.y,
    vx: f.v + p.v + direction * random(65, 165) / p.mass, vy: -random(40, 145),
    angle: 0, spin: random(-6, 6), life: 4
  });
}

function chip(f, i, x, y, size) {
  debris.push({ kind: 'chip', color: f.mat.color, x: f.offset + f.x + x, y: -i * H + y,
    w: size, h: size * .56, mass: .55, vx: f.v + random(-165, 165), vy: random(-180, 0),
    angle: 0, spin: random(-9, 9), life: 3 });
}

function collapse(i) {
  const fallen = floors.splice(i);
  fallen.forEach((f, j) => {
    penalty += f.people * f.mat.rent * 5;
    for (const p of f.parts) if (!p.loose) release(f, i + j, p);
    for (let n = 0; n < 20; n++) chip(f, i + j, random(-115, 115), random(-115, -12), random(15, 54));
  });
  floors.forEach((f, j) => { f.hp -= j === i - 1 ? 35 : 5; });
  stats();
}

function updateDebris() {
  for (const d of debris) {
    d.life -= step;
    d.vx += (gust * 370 / d.mass - .55 * d.vx) * step;
    d.vy += 785 * step;
    d.x += d.vx * step;
    d.y += d.vy * step;
    d.angle += d.spin * step;
    // Удар об уцелевший балкон нижнего этажа.
    const bottom = d.y + d.h / 2;
    const i = Math.floor(-bottom / H);
    const f = floors[i];
    if (hazard && f && d.vy > 0) {
      const rail = f.parts[3];
      const edge = -i * H + rail.y - rail.h / 2;
      if (!rail.loose && bottom >= edge && bottom - d.vy * step < edge &&
          Math.abs(d.x - f.offset - f.x - rail.x) < (rail.w + d.w) / 2) {
        rail.strength -= d.mass * d.vy * .05;
        d.vy *= -.32;
        d.vx += Math.sign(d.x - f.offset - f.x - rail.x) * 90;
      }
    }
    const radius = (Math.abs(Math.cos(d.angle)) * d.h + Math.abs(Math.sin(d.angle)) * d.w) / 2;
    if (d.y + radius >= 0) {
      d.y = -radius;
      d.vy = -Math.abs(d.vy) * .28;
      d.vx *= .72;
      d.spin *= .6;
      if (Math.abs(d.vy) < 12) d.vy = 0;
    }
  }
  debris = debris.filter(d => d.life > 0);
}

function simulate() {
  const t = hazard ? hazard.t += step : 0;
  const wind = hazard?.kind === 'wind';
  const quake = hazard?.kind === 'quake';
  const power = hazard ? clamp(Math.min(t, hazard.duration - t) * 2, 0, 1) : 0;
  gust = wind ? power * hazard.direction * (.62 + .38 * Math.sin(t * 4) + .27 * Math.sin(t * 11)) : 0;
  const shift = quake ? power * (9 * Math.sin(15 * t) + 4 * Math.sin(24 * t)) : 0;
  baseV = (shift - base) / step;
  base = shift;

  // Межэтажные пружины передают нагрузку в обе стороны.
  let belowX = base, belowV = baseV;
  for (const [i, f] of floors.entries()) {
    const support = floors[i - 1]?.offset || 0;
    f.overlap = 1 - Math.abs(f.offset - support) / W;
    f.strain = f.x - belowX;
    f.force = (195 * f.strain + 11 * (f.v - belowV)) * f.overlap * f.mat.mass;
    belowX = f.x;
    belowV = f.v;
  }
  for (const [i, f] of floors.entries()) {
    const pressure = gust * (1 + Math.min(i, 8) * .1);
    const accel = ((floors[i + 1]?.force || 0) - f.force + pressure * 1280) / f.mat.mass - 1.6 * f.v;
    f.v += accel * step;
    f.x += f.v * step;
    if (!hazard) continue;

    const shake = Math.abs(accel) / 1700;
    const load = wind ? Math.abs(pressure) * (f.type === 'wood' ? 1 : .85)
      : power * (f.type === 'wood' ? .9 : .95) / (1 + i * .38);
    const damage = (load * (wind ? 3.8 : 4.7) + Math.abs(f.strain) * .13 + shake * .75) / f.overlap;
    const hp = f.hp;
    f.hp -= damage * step;
    if (Math.floor(hp / 9) !== Math.floor(f.hp / 9)) {
      for (let n = 0; n < 4; n++) chip(f, i, random(-125, 125), random(-100, -12), random(4, 14));
    }
    for (const p of f.parts) {
      if (p.loose) continue;
      const pull = pressure * 1030 / p.mass - accel;
      p.v += (pull - 410 * p.dx - 16 * p.v) * step;
      p.dx += p.v * step;
      p.strength -= (Math.abs(p.dx) * .8 + load * (wind ? 4 : 1.6)) * step;
      if (p.strength <= 0) release(f, i, p);
    }
  }
  let broken;
  while ((broken = floors.findIndex(f => f.hp <= 0)) !== -1) collapse(broken);
  updateDebris();
  if (hazard && (t >= hazard.duration || !floors.length)) finish();
}

function box(x, y, w, h, color, stroke = 0) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
  if (stroke) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = stroke;
    ctx.strokeRect(x, y, w, h);
  }
}

function line(color, thickness, ...points) {
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.strokeStyle = color;
  ctx.lineWidth = thickness;
  ctx.stroke();
}

function circle(x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
}

function background(time) {
  const sky = ctx.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, '#b9e2ff');
  sky.addColorStop(1, '#edf9ff');
  box(0, 0, width, ground, sky);

  const unit = Math.min(1.3, width / 740, ground / 410);
  ctx.save();
  ctx.scale(unit, unit);
  const w = width / unit, h = ground / unit;
  for (const [x, y, s] of [[.11,.36,1], [.32,.22,.52], [.76,.31,.8], [.94,.5,.5], [.03,.58,.5]]) {
    ctx.save();
    ctx.translate(x * w, y * h);
    ctx.scale(s, s);
    circle(-34, -18, 19, 'white');
    circle(-5, -31, 32, 'white');
    circle(26, -21, 21, 'white');
    circle(45, -12, 12, 'white');
    box(-34, -18, 79, 19, 'white');
    ctx.restore();
  }
  for (const [x, y] of [[.21,.46], [.24,.43], [.85,.39]]) {
    const bx = w * x, by = h * y;
    line('#698faf', 2, bx - 8, by - 3, bx - 3, by - 2, bx, by + 1, bx + 3, by - 2, bx + 8, by - 3);
  }
  for (let row = 0; row < 2; row++) {
    const color = row ? '#aacbdc' : '#c7e1ef';
    const size = row ? 66 : 52;
    for (let i = 0; i < w / size + 1; i++) {
      const x = i * size - 15;
      const roof = h - (row ? 26 : 86) - (i * 43 + row * 73) % 97;
      box(x, roof, size - 3, h - roof, color);
      if (i % 3) box(x + 7, roof - 9, 21, 10, color);
      if (i % 4 === 1) box(x + 18, roof - 29, 2, 24, color);
      for (let a = x + 7; a < x + size - 10; a += 13) {
        for (let y = roof + 10; y < h; y += 18) box(a, y, 7, 10, '#effaff55');
      }
    }
  }
  for (let i = 0; i <= w / 30 + 1; i++) {
    const x = i * 30, r = 18 + i * 17 % 23;
    circle(x, h - 4, r, '#7fb497');
    circle(x + 18, h, r * .68, '#63988b');
  }
  ctx.restore();

  if (gust) {
    for (let i = 0; i < 38; i++) {
      const x = ((i * 151 + Math.sign(gust) * time * (490 + i * 6)) % (width + 120) + width + 120) % (width + 120) - 60;
      const y = (i * 87) % ground;
      line('#ffffffcc', 2, x, y, x + gust * 95, y - 4);
    }
  }
  ctx.save();
  ctx.translate(center + base * scale, ground);
  ctx.scale(unit, unit);
  for (const side of [-1, 1]) {
    const x = side * Math.min(w * .41, 356);
    for (const j of [-22, 22]) box(x + j - 3, -26, 6, 26, '#637789', 2);
    box(x - 32, -30, 64, 15, '#fff7de', 2);
    for (let j = -26; j < 26; j += 16) line('#fa873c', 7, x + j, -17, x + j + 6, -28);
  }
  ctx.restore();
  box(0, ground, width, height - ground, '#334c61');
  box(0, ground, width, 10, '#8296a3');
  box(0, ground, width, 3, ink);
  box(0, ground + 9, width, 3, ink);
  for (let i = 0; i < width; i += 64) box(i, ground + 2, 2, 8, ink);
}

function drawPart(p) {
  const x = -p.w / 2, y = -p.h / 2;
  if (p.kind === 'window') {
    box(x, y, p.w, p.h, '#fff5db', 2.5);
    box(x + 4, y + 4, p.w - 8, p.h - 8, '#7ac2e7', 1.6);
    line('#c4efff', 4, x + 7, y + 21, x + 17, y + 7);
    line('#c4efff', 3, 5, y + 22, 15, y + 8);
    box(-2, y + 4, 4, p.h - 8, '#fff5db', 1.3);
    box(x - 3, -y - 2, p.w + 6, 5, '#fff5db', 2);
  } else if (p.kind === 'ac') {
    box(x, y, p.w, p.h, '#f3f5ef', 2.4);
    circle(-8, 0, 10, ink);
    circle(-8, 0, 8, '#98adbb');
    for (let n = 0; n < 3; n++) {
      const a = n * Math.PI * 2 / 3;
      line(ink, 3, -8, 0, -8 + 7 * Math.cos(a), 7 * Math.sin(a));
      box(6, n * 4 - 6, 12, 2, '#668398');
    }
    box(11, 8, 7, 2, '#eb784b');
  } else if (p.kind === 'balcony') {
    box(x + 3, y, p.w - 6, p.h, '#53739455');
    for (let j = -36; j <= 36; j += 9) box(j - 1.5, y, 3, p.h, ink);
    box(x + 2, y, p.w - 4, 5, '#a6b5c3', 2);
    box(x - 2, -y - 8, p.w + 4, 9, '#879db1', 2.5);
  } else {
    box(x, y, p.w, p.h, p.color, 1);
  }
}

function drawFloor(f, i) {
  ctx.save();
  ctx.translate(f.offset + f.x, -i * H);
  ctx.transform(1, 0, -(f.strain || 0) / H * .65, 1, 0, 0);
  ctx.translate(-(f.strain || 0) * .65, 0);
  box(-130, -124, W, H, f.mat.color, 3);
  const wood = f.type === 'wood';
  for (let row = 0; row < 8; row++) {
    const y = -119 + row * 14;
    box(-128, y, 256, 2, wood ? '#bf814d' : '#a84a37');
    for (let j = -129 + row % 2 * (wood ? 45 : 14); j < 127; j += wood ? 93 : 28) {
      box(j, y, 2, 14, wood ? '#bf814d' : '#a84a37');
      if (wood) box(j + 5, y + 7, 2, 2, '#a36640');
    }
  }
  if (wood) {
    for (const x of [-129,-52,29,120]) box(x, -118, 9, 113, '#cf854c', 1.6);
  } else {
    box(-122, -119, 8, 116, '#889eac', 2);
  }
  box(-134, -124, 268, 10, '#668397', 3);
  box(-131, -114, 262, 5, '#24344833');
  box(-130, -8, 260, 8, '#667e8d', 2.5);
  for (const p of f.parts) {
    if (p.kind === 'window') box(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, '#344758', 2);
    if (p.kind === 'ac') line(ink, 3, p.x - 15, p.y - 20, p.x - 15, p.y, p.x, p.y);
    if (p.loose) continue;
    ctx.save();
    ctx.translate(p.x + p.dx, p.y);
    ctx.rotate(p.dx * .014);
    drawPart(p);
    ctx.restore();
  }
  const health = f.hp / f.mat.hp;
  if (health < .9) line(ink, 2.5, -43, -113, -36, -99, -42, -89, -35, -81);
  if (health < .7) line(ink, 3, 115, -114, 97, -85, 110, -74, 101, -54, 114, -46);
  if (health < .4) line(ink, 3, -82, -8, -71, -27, -77, -34, -58, -57, -61, -70);
  ctx.restore();
  if (H * scale < 25) return;
  const x = f.offset + f.x - W / 2 - 26 / scale;
  ctx.save();
  ctx.translate(x, -(i + .5) * H);
  ctx.scale(1 / scale, 1 / scale);
  ctx.font = 'bold 15px Arial';
  ctx.textAlign = 'center';
  ctx.fillStyle = ink;
  ctx.fillText(String(i + 1).padStart(2, '0'), 1, 0);
  box(-14, 6, 30, 6, ink);
  box(-13, 7, 28 * health, 4, health > .6 ? '#6fe097' : health > .3 ? '#ffb55a' : '#ff6954');
  ctx.restore();
}

function draw(time) {
  background(time);
  ctx.save();
  ctx.translate(center, ground);
  ctx.scale(scale, scale);
  box(-144 + base, -7, 288, 10, '#889ba6', 3);
  floors.forEach(drawFloor);
  if (preview) {
    ctx.globalAlpha = .68;
    drawFloor(preview, floors.length);
    ctx.globalAlpha = 1;
  }
  for (const d of debris) {
    ctx.save();
    ctx.translate(d.x, d.y);
    ctx.rotate(d.angle);
    ctx.globalAlpha = Math.min(1, d.life);
    drawPart(d);
    ctx.restore();
  }
  ctx.restore();
  if (hazard) {
    $('timer').textContent = Math.ceil(hazard.duration - hazard.t) + ' с';
    $('bar').style.width = (100 - 100 * hazard.t / hazard.duration) + '%';
    $('hint').textContent = 'Оторвано деталей · ' + hazard.broken;
  }
}

let previous = 0, accumulator = 0;
function frame(now) {
  requestAnimationFrame(frame);
  accumulator += Math.min(.1, (now - previous) / 1000);
  previous = now;
  if (!dirty && !hazard && !debris.length && !floors.some(f => Math.abs(f.v) + Math.abs(f.x) > .01)) {
    accumulator = 0;
    return;
  }
  while (accumulator >= step) {
    simulate();
    accumulator -= step;
  }
  draw(now / 1000);
  dirty = false;
}

window.addEventListener('resize', layout);
restart();
requestAnimationFrame(frame);
