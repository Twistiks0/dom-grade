'use strict';

const $ = id => document.getElementById(id);
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const W = 260, H = 124, step = 1 / 120;
const ink = '#20354a';
const materials = {
  wood: { name: 'Дерево', hp: 100, price: 100, mass: 1, rent: 5, capacity: 4, comfort: 20, color: '#edb777',
    unlock: 0, need: [10, 25], wind: 0, quake: 10, impact: 0 },
  brick: { name: 'Кирпич', hp: 220, price: 300, mass: 1.55, rent: 8, capacity: 6, comfort: 40, color: '#de7655',
    unlock: 2, need: [25, 45], wind: 15, quake: 5, impact: 15 },
  panel: { name: 'Панелька', hp: 400, price: 750, mass: 1.85, rent: 12, capacity: 8, comfort: 60, color: '#b8c8d3',
    unlock: 6, need: [40, 60], wind: 30, quake: 25, impact: 35 },
  monolith: { name: 'Монолит', hp: 700, price: 1800, mass: 2.1, rent: 18, capacity: 10, comfort: 80, color: '#fff0d4',
    unlock: 12, need: [55, 80], wind: 50, quake: 50, impact: 55 },
  smart: { name: 'Умный дом', hp: 1200, price: 4000, mass: 2.25, rent: 25, capacity: 12, comfort: 100, color: '#34546a',
    unlock: 20, need: [70, 95], wind: 70, quake: 75, impact: 75 }
};
const levels = Object.keys(materials);
const events = { wind: 'Сильный ветер', quake: 'Землетрясение', combined: 'Ветер и землетрясение', breeze: 'Слабый ветер' };
const seasons = ['Весна', 'Лето', 'Осень', 'Зима'];
const round = value => Math.round(value * 100) / 100;
const cash = value => (round(value) || 0).toLocaleString('ru-RU') + ' $';
const signed = value => (value > 0 ? '+' : '') + cash(value);
const random = (a, b) => a + Math.random() * (b - a);
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));

let floors, debris, money, selected, preview, hazard, recentDeaths, base, baseV, gust;
let width, height, ground, scale, center, dirty;
let message = '';
let season, eventCount, streak;

function difficulty() {
  const strength = Math.min(300, 30 + Math.floor(eventCount * 1.5));
  const combined = eventCount < 4 ? 0 : Math.min(30, 5 + eventCount);
  return { strength, combined };
}

function resident(type) {
  const [min, max] = materials[type].need;
  const need = random(min, max + 1);
  return { hp: 100, patience: 100, need: Math.floor(need) };
}

function floor(type, residents) {
  const mat = materials[type];
  function part(kind, x, y, w, h, mass, strength) {
    const initialStrength = strength * random(.7, 1.3) * mat.mass;
    return { kind, type, x, y, w, h, mass, strength: initialStrength, initialStrength,
      dx: 0, v: 0, loose: false };
  }
  const modern = type === 'monolith' || type === 'smart';
  return {
    type, mat, x: 0, v: 0, hp: mat.hp, repairs: [],
    residents: residents ?? Array.from({ length: mat.capacity / 2 }, () => resident(type)),
    parts: [
      part('window', -86, -67, modern ? 62 : 46, modern ? 76 : 54, .7, 19),
      part('window', -12, modern ? -63 : -60, modern ? 74 : 54, modern ? 84 : 72, .8, 24),
      part('window', modern ? 76 : 66, -73, modern ? 72 : 44, modern ? 64 : 46, .7, 16),
      type === 'panel' ? part('balcony', -12, -53, 84, 72, 1.7, 43) :
        part('balcony', -12, -34, modern ? 116 : 84, 34, 1.7, 43),
      type === 'panel' ? part('dish', 90, -29, 38, 34, .9, 29) : part('ac', 88, -27, 47, 26, 1.2, 33)
    ]
  };
}

function restart() {
  floors = [floor('wood')];
  debris = [];
  money = 500;
  season = Math.floor(Math.random() * seasons.length);
  eventCount = streak = 0;
  base = baseV = gust = 0;
  recentDeaths = [0, 0];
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

function population() {
  return floors.reduce((n, f) => n + f.residents.length, 0);
}

function stats() {
  $('money').textContent = cash(money);
  $('season').textContent = seasons[season] + ' · ' + (eventCount % 2 + 1) + '/2';
  $('count').textContent = floors.length;
  $('people').textContent = population();
}

function comfort(f) {
  let value = f.mat.comfort;
  if (f.hp < f.mat.hp * .9) value -= 10;
  for (const p of f.parts) if (p.loose && (p.kind === 'window' || p.kind === 'balcony')) value -= 5;
  return Math.max(0, value);
}

function habitable(f) {
  return f.hp >= f.mat.hp * .25;
}

function moveInChance(f) {
  if (!habitable(f)) return 0;
  const c = comfort(f);
  const chance = c <= 10 ? 5 : c <= 25 ? 20 : c <= 40 ? 35 : c <= 60 ? 50 : c <= 80 ? 75 : 95;
  return clamp(chance * (season === 0 ? 1.2 : 1) - vacancyPenalty(), 0, 100);
}

function vacancyPenalty() {
  return Math.min(50, (recentDeaths[0] + recentDeaths[1]) * 5);
}

const healthStates = [
  { min: 76, name: 'Здоров', rate: 1, style: '' },
  { min: 51, name: 'Легко ранен', rate: .8, style: 'wounded' },
  { min: 26, name: 'Тяжело ранен', rate: .5, style: 'wounded' },
  { min: 1, name: 'Критическое', rate: 0, style: 'critical' }
];

function healthState(r) {
  return healthStates.find(state => r.hp >= state.min);
}

function showResidents(f) {
  const full = f.residents.length === f.mat.capacity;
  const chance = !habitable(f) ? 'Нужен ремонт' : full ? 'Мест нет' : 'Заселение ' + moveInChance(f) + '%';
  $('occupancy').textContent = 'Жители ' + f.residents.length + '/' + f.mat.capacity;
  $('comfort').textContent = 'Комфорт ' + comfort(f) + '%';
  $('chance').textContent = chance;
  $('tenants').innerHTML = f.residents.map((r, i) => {
    const state = healthState(r);
    return `<tr><td>${i + 1}</td><td><b class="${state.style}">${r.hp}</b> ${state.name}</td>
      <td>${r.patience}</td><td>${r.need}%</td></tr>`;
  }).join('');
}

function buildCost(mat) {
  return round(mat.price * (season === 1 ? .9 : season === 3 ? 1.2 : 1));
}

function upgrade(f) {
  const type = levels[levels.indexOf(f.type) + 1];
  if (!type) return null;
  const mat = materials[type];
  const cost = round((mat.price - .8 * f.mat.price) * (season === 2 ? .85 : 1));
  return { type, mat, cost };
}

// Сохраняем объём незаконченных работ в процентах цены блока.
function assessDamage(f, top) {
  function add(name, rate, part) {
    if (!f.repairs.some(job => job.name === name && job.part === part)) {
      f.repairs.push({ name, rate, part });
    }
  }
  for (const p of f.parts) {
    if (!p.loose) continue;
    if (p.kind === 'window') add('Окно', 1, p);
    if (p.kind === 'balcony') add('Балкон', 3, p);
    if (p.kind === 'ac') add('Проводка кондиционера', 5, p);
    if (p.kind === 'dish') add('Спутниковая тарелка', 3, p);
  }
  if (f.hp < f.startHp) {
    const health = f.hp / f.mat.hp;
    add('Покраска', 2);
    if (health < .9) add('Трещина у окна', 3);
    if (health < .7) add('Трещина на фасаде', 3);
    if (health < .4) add('Трещина у основания', 3);
    if (health < .4) add('Часть стены', 10);
    if (top && health < .7) add('Крыша', 15);
    if (health < .5) add('Несущая конструкция', 25);
  }
  f.repairs.sort((a, b) => a.rate - b.rate);
}

function repairRate(f) {
  return f.repairs.reduce((sum, job) => sum + job.rate, 0);
}

function repairUnit(f) {
  return f.mat.price / 100 * (season === 0 ? .85 : season === 3 ? 1.25 : 1);
}

function repairCost(f) {
  return round(Math.min(f.mat.price * .7, repairRate(f) * repairUnit(f)));
}

function lineItem(label, value) {
  return '<div class="item"><span>' + label + '</span><b>' + value + '</b></div>';
}

function showRepair(f) {
  const cost = repairCost(f);
  const rate = repairRate(f);
  $('repairTitle').textContent = 'Ремонт · Этаж ' + (selected + 1);
  let total = 0;
  $('estimate').innerHTML = f.repairs.map(job => {
    const before = round(total);
    total += cost * job.rate / rate;
    return lineItem(job.name, cash(round(total) - before));
  }).join('');
  $('repairNote').textContent = seasons[season] + (season === 0 ? ' −15%' : season === 3 ? ' +25%' : '') +
    ' · Лимит ' + cash(f.mat.price * .7) + ' · Бюджет ' + cash(money);
  for (const button of $('options').children) {
    const price = round(cost / Number(button.value));
    button.querySelector('small').textContent = cash(price);
    button.disabled = !price || price > money || (button.value !== '1' && price === cost);
  }
  $('work').showModal();
}

function repair(f, divisor) {
  const cost = repairCost(f);
  const price = round(cost / divisor);
  if (!price || price > money) return;
  if (divisor === 1) return replaceFloor(f.type, cost);
  const fraction = price / cost;
  f.hp += (f.mat.hp - f.hp) * fraction;
  // Сначала возвращаем дешёвые детали. Оплаченная часть следующей работы не пропадает.
  let work = repairRate(f) * fraction;
  while (f.repairs.length && work >= f.repairs[0].rate - 1e-8) {
    const job = f.repairs.shift();
    work -= job.rate;
    if (job.part) {
      const part = job.part;
      part.loose = false;
      part.dx = part.v = 0;
      part.strength = part.initialStrength;
    }
  }
  f.repairs[0].rate -= work;
  const scale = (cost - price) / (repairRate(f) * repairUnit(f));
  for (const job of f.repairs) job.rate *= scale;
  money = round(money - price);
  refresh();
}

function refresh() {
  stats();
  const f = floors[selected];
  const building = !hazard && population() > 0;
  $('shop').classList.toggle('inactive', !building || !!f || !!preview);
  const { strength, combined } = difficulty();
  $('forecast').textContent = '№ ' + (eventCount + 1) + ' · Сила ' + strength + '%';
  $('available').textContent = 'Открыто ' + levels.filter(type => materials[type].unlock <= eventCount).length + ' из ' + levels.length;
  $('meter').hidden = !hazard;
  $('details').hidden = !building || !f;
  $('residents').hidden = !building || !f;
  $('placing').hidden = !building || !preview;
  $('lost').hidden = !!hazard || building;
  $('status').hidden = !hazard;
  if (hazard) {
    $('event').textContent = events[hazard.kind];
    $('hint').textContent = 'Идёт событие';
  } else if (!building) {
    $('hint').textContent = (floors.length ? 'В доме не осталось жителей' : 'Дом обрушился') + '\n' + message;
  } else if (preview) {
    $('place').textContent = 'Поставить · ' + cash(buildCost(preview.mat));
    $('hint').textContent = 'Этаж ' + (floors.length + 1) + ' · ' + preview.mat.name + ' · Жители ' + preview.residents.length + '/' + preview.mat.capacity;
  } else if (f) {
    showResidents(f);
    const cost = repairCost(f);
    $('hint').textContent = 'Этаж ' + (selected + 1) + ' · ' + f.mat.name + ' · Прочность ' + Math.ceil(f.hp) + '/' + f.mat.hp;
    $('repair').textContent = cost ? 'Ремонт · ' + cash(cost) : 'Целый этаж';
    $('repair').disabled = !cost;
    const next = upgrade(f);
    $('upgrade').hidden = !next;
    if (next) {
      const locked = eventCount < next.mat.unlock;
      $('upgradeName').textContent = next.mat.name;
      $('upgradeInfo').textContent = locked ? 'События ' + eventCount + '/' + next.mat.unlock : 'Улучшить · ' + cash(next.cost);
      $('upgrade').disabled = locked || money < next.cost;
    }
  } else {
    $('hint').textContent = message || 'Нажми на этаж для ремонта или улучшения';
    $('risk').textContent = 'Ветер с землетрясением · ' + combined + '%';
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
  const card = $('residents').getBoundingClientRect();
  const side = card.width && card.left + card.right < width - 1;
  const top = !side && card.height ? card.bottom : document.querySelector('header').getBoundingClientRect().bottom;
  const left = side ? card.right : 0;
  scale = Math.min(1.46, (width - left - 100) / W, (ground - top - 18) / ((floors.length + 1) * H + 18));
  scale = Math.max(.05, scale);
  center = Math.max(width / 2, left + 50 + W * scale / 2);
  $('targets').replaceChildren();
  if (hazard || preview || !population()) return;
  function target(i, click) {
    const button = document.createElement('button');
    Object.assign(button.style, {
      left: center - W * scale / 2 + 'px', top: ground - (i + 1) * H * scale + 'px',
      width: W * scale + 'px', height: H * scale + 'px'
    });
    button.onclick = click;
    $('targets').append(button);
    return button;
  }
  floors.forEach((f, i) => {
    const btn = target(i, () => {
      selected = selected === i ? -1 : i;
      refresh();
    });
    btn.setAttribute('aria-label', 'Этаж ' + (i + 1) + ', ' + f.mat.name);
    if (i === selected) btn.className = 'selected';
  });
  const add = target(floors.length, openCatalog);
  add.id = 'add';
  add.setAttribute('aria-label', 'Новый этаж');
  add.innerHTML = W * scale > 160 ? '<b>+</b> Новый этаж' : '+';
}

$('debug').onclick = () => toggleDebug($('panel').hidden);
document.addEventListener('pointerdown', e => {
  if (!e.target.closest('#debug, #panel')) toggleDebug(false);
});
$('cash').onclick = () => { money = round(money + 1000); refresh(); };
$('reset').onclick = $('again').onclick = restart;
function openCatalog() {
  home();
  $('progress').textContent = 'Пережито событий · ' + eventCount + '  /  Бюджет ' + cash(money);
  $('materials').replaceChildren();
  for (const [i, type] of levels.entries()) {
    const mat = materials[type];
    const price = buildCost(mat);
    const locked = eventCount < mat.unlock;
    const button = document.createElement('button');
    button.className = 'material';
    button.id = 'build-' + type;
    button.disabled = locked || money < price;
    button.innerHTML = `<i class="sample ${type}"></i>
      <span>Ур. ${i + 1} · ${mat.name}<small>${mat.hp} HP · ${mat.capacity} мест · ${mat.comfort}%</small>
      <small>Доход ${cash(mat.rent)} за жильца</small></span>
      <span>${cash(price)}<small>${locked ? 'События ' + eventCount + '/' + mat.unlock : money < price ? 'Не хватает' : 'Выбрать'}</small></span>`;
    button.onclick = () => {
      $('catalog').close();
      preview = floor(type);
      refresh();
    };
    $('materials').append(button);
  }
  $('catalog').showModal();
  $('catalogList').scrollTop = 0;
}
$('build').onclick = openCatalog;
$('cancel').onclick = $('close').onclick = () => home();
$('place').onclick = () => {
  if (!preview || eventCount < preview.mat.unlock || money < buildCost(preview.mat)) return;
  money = round(money - buildCost(preview.mat));
  floors.push(preview);
  home();
};
function replaceFloor(type, cost) {
  const old = floors[selected];
  const bonus = type === old.type ? 20 : 30;
  for (const r of old.residents) r.patience = Math.min(100, r.patience + bonus);
  floors[selected] = floor(type, old.residents);
  money = round(money - cost);
  home(old.residents.length ? 'Терпение жильцов этажа +' + bonus : 'Этаж восстановлен');
}
$('upgrade').onclick = () => {
  const next = upgrade(floors[selected]);
  if (next && eventCount >= next.mat.unlock && money >= next.cost) replaceFloor(next.type, next.cost);
};
$('repair').onclick = () => showRepair(floors[selected]);
for (const button of $('options').children) {
  button.onclick = () => {
    $('work').close();
    repair(floors[selected], Number(button.value));
  };
}
$('start').onclick = () => {
  const choice = $('choice').value;
  const { strength, combined } = difficulty();
  const roll = Math.random() * 100;
  const kind = choice !== 'random' ? choice : roll < combined ? 'combined' : roll < combined + 10 ? 'breeze' :
    Math.random() < .5 ? 'wind' : 'quake';
  hazard = { kind, strength, t: 0, duration: random(8, 15), direction: Math.random() < .5 ? -1 : 1,
    floorCount: floors.length, people: population(),
    broken: 0, deaths: 0, fine: 0, left: 0, moved: 0, arrived: 0, injured: new Set() };
  for (const f of floors) {
    f.startHp = f.hp;
    f.broken = 0;
    f.shaken = false;
  }
  debris = [];
  toggleDebug(false);
  refresh();
};

function upset(f, amount) {
  for (const r of f.residents) r.patience = Math.max(0, r.patience - amount);
}

function injure(f, min, max, victim = f.residents[Math.floor(Math.random() * f.residents.length)]) {
  if (!victim) return;
  victim.hp = Math.max(0, victim.hp - Math.floor(random(min, max + 1)));
  victim.patience = Math.max(0, victim.patience - 15);
  if (victim.hp) {
    hazard.injured.add(victim);
    return;
  }
  hazard.injured.delete(victim);
  hazard.deaths++;
  hazard.fine += f.mat.rent * 5;
  f.residents.splice(f.residents.indexOf(victim), 1);
  upset(f, 20);
  stats();
}

function settleResidents() {
  const displaced = [];
  const available = [];
  for (const f of floors) {
    const c = comfort(f);
    f.residents = f.residents.filter(r => {
      const gap = Math.trunc((c - r.need) / 10);
      const bonus = f.hp === f.startHp && !f.broken ? 10 : 0;
      if (r.patience) r.patience = clamp(r.patience + gap * (gap < 0 ? 5 : 3) + bonus, 0, 100);
      if (!r.patience) hazard.left++;
      return r.patience > 0;
    });
    if (!habitable(f)) displaced.push(...f.residents.splice(0));
    else available.push(f);
  }
  // Сначала даём места своим жильцам, затем разыгрываем оставшиеся места.
  for (const r of displaced) {
    const target = available.find(f => f.residents.length < f.mat.capacity);
    if (target) {
      target.residents.push(r);
      hazard.moved++;
    } else hazard.left++;
  }
  const payers = population();
  const payments = [];
  let upkeep = 0;
  for (const [i, f] of floors.entries()) {
    assessDamage(f, i === floors.length - 1);
    upkeep += f.mat.price / 100;
    let rent = 0;
    for (const r of f.residents) {
      rent += f.mat.rent * healthState(r).rate;
      r.hp = Math.min(100, r.hp + 15);
    }
    payments.push({ people: f.residents.length, rent: round(rent) });
    if (!payers) continue;
    const chance = moveInChance(f);
    for (let slot = f.residents.length; slot < f.mat.capacity; slot++) {
      if (Math.random() * 100 >= chance) continue;
      f.residents.push(resident(f.type));
      hazard.arrived++;
    }
  }
  recentDeaths = [recentDeaths[1], hazard.deaths];
  return { payments, payers, upkeep };
}

function finish() {
  const { payments, payers, upkeep } = settleResidents();
  const fallen = hazard.floorCount - floors.length;
  const damaged = floors.filter(f => f.hp < f.startHp || f.broken).length;
  streak = fallen || damaged ? 0 : streak + 1;
  const bonuses = [
    ['Без погибших', hazard.deaths ? 0 : 10],
    ['Без выселений', hazard.left ? 0 : 5],
    ['Без новых повреждений', streak ? 25 : 0],
    ['Серия без повреждений · ' + streak, clamp((streak - 1) * 5, 0, 25)],
    ['Комбинированная катастрофа', hazard.kind === 'combined' && payers ? 20 : 0]
  ];
  const rent = round(payments.reduce((sum, p) => sum + p.rent, 0));
  const summer = season === 1;
  const winter = season === 3;
  const income = round(rent * (summer ? 1.2 : 1));
  const percent = bonuses.reduce((sum, [, rate]) => sum + rate, 0);
  const bonus = round(income * percent / 100);
  const electricity = round(payers * (summer ? 1.25 : winter ? 1.4 : 1));
  const heating = winter ? payers : 0;
  const lift = floors.length > 1 ? floors.length * 2 : 0;
  const expenses = round(upkeep + electricity + heating + lift);
  const net = round(income + bonus - expenses - hazard.fine);
  const before = money;
  money = Math.max(0, round(before + net));
  const change = round(money - before);
  eventCount++;
  $('reportTitle').textContent = events[hazard.kind];
  $('period').textContent = seasons[season] + ' · Событие ' + eventCount + ' · Сила ' + hazard.strength + '%';
  const unlocked = Object.values(materials).find(mat => mat.unlock === eventCount);
  $('unlocked').hidden = !unlocked || !payers;
  if (unlocked) $('unlocked').textContent = 'Открыт новый уровень · ' + unlocked.name;
  $('balance').textContent = signed(change);
  $('balance').classList.toggle('negative', change < 0);
  $('budget').textContent = cash(before) + ' → ' + cash(money);
  $('outcome').innerHTML =
    lineItem('Жители', hazard.people + ' → ' + population()) +
    lineItem('Ранены / погибли', hazard.injured.size + ' / ' + hazard.deaths) +
    lineItem('Съехали / переехали / въехали', hazard.left + ' / ' + hazard.moved + ' / ' + hazard.arrived) +
    lineItem('Этажи с новым уроном / рухнули', damaged + ' / ' + fallen) +
    lineItem('Сорвано деталей', hazard.broken) +
    (vacancyPenalty() ? lineItem('Заселение в следующем событии', '−' + vacancyPenalty() + ' п. п.') : '');
  $('ledger').innerHTML =
    lineItem('Платежи жильцов', signed(rent)) +
    (summer ? lineItem('Летняя надбавка · 20%', signed(round(income - rent))) : '') +
    lineItem('Бонусы · ' + percent + '%', signed(bonus)) +
    lineItem('Содержание дома', signed(-expenses)) +
    lineItem('Штраф за гибель', signed(-hazard.fine)) +
    (net < -before ? lineItem('Сверх бюджета не списано', cash(-before - net)) : '');
  $('breakdown').innerHTML =
    '<h3>Платежи до лечения</h3>' +
    payments.map((p, i) => lineItem('Этаж ' + (i + 1) + ' · ' + p.people + ' чел.', cash(p.rent))).join('') +
    '<h3>Бонусы от ' + cash(income) + '</h3>' +
    bonuses.map(([name, rate]) => lineItem(name, rate ? '+' + rate + '%' : '—')).join('') +
    '<h3>Расходы</h3>' +
    lineItem('Этажи · 1% стоимости', cash(upkeep)) +
    lineItem('Электричество' + (summer ? ' +25%' : winter ? ' +40%' : ''), cash(electricity)) +
    lineItem('Отопление', cash(heating)) +
    lineItem('Лифт', cash(lift));
  if (eventCount % 2 === 0) season = (season + 1) % seasons.length;
  hazard = null;
  home('Итог события · ' + signed(change));
  $('audit').open = false;
  $('report').showModal();
  $('summary').scrollTop = 0;
}

// Координаты в системе дома. Начало на фундаменте, ось Y направлена вниз.
function release(f, i, p) {
  p.loose = true;
  f.broken++;
  hazard.broken++;
  if (f.residents.length) {
    if (p.kind === 'window' || p.kind === 'balcony') upset(f, 5);
    if (p.kind === 'window') injure(f, 5, 15);
    else injure(f, 10, 25);
  }
  const direction = gust ? Math.sign(gust) : Math.sign(p.x);
  debris.push({
    ...p, x: f.x + p.x + p.dx, y: -i * H + p.y,
    vx: f.v + p.v + direction * random(65, 165) / p.mass, vy: -random(40, 145),
    angle: 0, spin: random(-6, 6), life: 4
  });
}

function chip(f, i, x, y, size) {
  debris.push({ kind: 'chip', color: f.mat.color, x: f.x + x, y: -i * H + y,
    w: size, h: size * .56, mass: .55, vx: f.v + random(-165, 165), vy: random(-180, 0),
    angle: 0, spin: random(-9, 9), life: 3 });
}

function collapse(i) {
  const fallen = floors.splice(i);
  fallen.forEach((f, j) => {
    for (const r of [...f.residents]) injure(f, 60, 100, r);
    hazard.left += f.residents.length;
    f.residents = [];
    for (const p of f.parts) if (!p.loose) release(f, i + j, p);
    for (let n = 0; n < 20; n++) chip(f, i + j, random(-115, 115), random(-115, -12), random(15, 54));
  });
  floors.forEach((f, j) => {
    upset(f, 20);
    f.hp -= (j === i - 1 ? 35 : 5) * (1 - f.mat.impact / 100);
    if (j === i - 1 && f.hp > 0) injure(f, 20, 50);
  });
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
          Math.abs(d.x - f.x - rail.x) < (rail.w + d.w) / 2) {
        rail.strength -= d.mass * d.vy * .05 * (1 - f.mat.impact / 100);
        d.vy *= -.32;
        d.vx += Math.sign(d.x - f.x - rail.x) * 90;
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
  const breeze = hazard?.kind === 'breeze';
  const wind = hazard?.kind === 'wind' || hazard?.kind === 'combined' || breeze;
  const quake = hazard?.kind === 'quake' || hazard?.kind === 'combined';
  // Ограничиваем размах дома на экране, но урон продолжает расти.
  const intensity = hazard ? hazard.strength / 100 : 0;
  const load = Math.max(1, intensity / 1.25);
  const power = hazard ? clamp(Math.min(t, hazard.duration - t) * 2, 0, 1) * Math.min(intensity, 1.25) : 0;
  gust = wind ? power * hazard.direction * (.62 + .38 * Math.sin(t * 4) + .27 * Math.sin(t * 11)) : 0;
  if (breeze) gust *= .12;
  const shift = quake ? power * (9 * Math.sin(15 * t) + 4 * Math.sin(24 * t)) : 0;
  baseV = (shift - base) / step;
  base = shift;

  // Межэтажные пружины передают нагрузку в обе стороны.
  let belowX = base, belowV = baseV;
  for (const f of floors) {
    f.strain = f.x - belowX;
    f.force = (195 * f.strain + 11 * (f.v - belowV)) * f.mat.mass;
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
    if (!f.shaken && (shake >= 1 || Math.abs(f.strain) >= 10)) {
      f.shaken = true;
      upset(f, 10);
      injure(f, 10, 25);
    }
    const windLoad = Math.abs(pressure) * (1 - f.mat.wind / 100);
    const quakeLoad = quake ? power * (1 - f.mat.quake / 100) / (1 + i * .38) : 0;
    const damage = breeze ? 0 : (windLoad * 3.8 + quakeLoad * 4.7 + Math.abs(f.strain) * .13 + shake * .75) * load;
    const hp = f.hp;
    f.hp -= damage * step;
    if (hp >= f.mat.hp * .4 && f.hp < f.mat.hp * .4) injure(f, 20, 50);
    if (Math.floor(hp / 9) !== Math.floor(f.hp / 9)) {
      for (let n = 0; n < 4; n++) chip(f, i, random(-125, 125), random(-100, -12), random(4, 14));
    }
    for (const p of f.parts) {
      if (p.loose) continue;
      const pull = pressure * 1030 / p.mass - accel;
      p.v += (pull - 410 * p.dx - 16 * p.v) * step;
      p.dx += p.v * step;
      p.strength -= (Math.abs(p.dx) * .8 + windLoad * 4 + quakeLoad * 1.6) * load * step;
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
  const smart = p.type === 'smart';
  if (p.kind === 'window' && (smart || p.type === 'monolith')) {
    box(x, y, p.w, p.h, smart ? '#1b627d' : '#4b8db0', 3);
    box(x + 2, y + 2, p.w - 4, p.h * .55, smart ? '#36b7bc' : '#8ed6ed');
    for (let j = 0; j < 3; j++) {
      const start = x + j * p.w / 3;
      line('#ceffff88', 5, start + 5, y + 29, start + 15, y + 8);
      if (j) box(start - 1.5, y, 3, p.h, ink);
    }
    box(x, -y - 5, p.w, 5, smart ? '#83fff0' : '#ffcc83', 1.5);
  } else if (p.kind === 'window') {
    box(x, y, p.w, p.h, '#fff5db', 2.5);
    box(x + 4, y + 4, p.w - 8, p.h - 8, '#7ac2e7', 1.6);
    line('#c4efff', 4, x + 7, y + 21, x + 17, y + 7);
    line('#c4efff', 3, 5, y + 22, 15, y + 8);
    box(-2, y + 4, 4, p.h - 8, '#fff5db', 1.3);
    box(x - 3, -y - 2, p.w + 6, 5, '#fff5db', 2);
  } else if (p.kind === 'dish') {
    line(ink, 5, -12, 14, 0, 14, 0, 1);
    ctx.save();
    ctx.rotate(.8);
    ctx.beginPath();
    ctx.arc(0, -6, 17, 0, Math.PI);
    ctx.fillStyle = '#f6f7ed';
    ctx.fill();
    ctx.closePath();
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.5;
    ctx.stroke();
    line(ink, 3, 0, -6, 0, -18);
    circle(0, -18, 4, ink);
    ctx.restore();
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
  } else if (p.kind === 'balcony' && (smart || p.type === 'monolith' || p.type === 'panel')) {
    if (smart) {
      for (let j = -48; j <= 48; j += 12) {
        circle(j, -10, 10, '#226f63');
        circle(j - 2, -15, 6 + j % 5, '#87d873');
      }
    }
    box(x, y, p.w, p.h, smart ? '#2b97a4aa' : '#bce7f2aa', 2.5);
    for (let j = 1; j < 4; j++) box(x + j * p.w / 4 - 1, y, 2, p.h, ink);
    box(x - 2, -y - 9, p.w + 4, 10, smart ? '#80f5d6' : p.type === 'panel' ? '#eaf2f8' : '#cd6941', 2);
  } else if (p.kind === 'balcony') {
    box(x + 3, y, p.w - 6, p.h, '#53739455');
    for (let j = -36; j <= 36; j += 9) box(j - 1.5, y, 3, p.h, ink);
    box(x + 2, y, p.w - 4, 5, '#a6b5c3', 2);
    box(x - 2, -y - 8, p.w + 4, 9, '#879db1', 2.5);
  } else {
    box(x, y, p.w, p.h, p.color, 1);
  }
}

function facade(f) {
  if (f.type === 'panel') {
    for (const x of [-55, 34]) {
      box(x, -118, 5, 110, '#667e92');
      box(x + 5, -118, 3, 110, '#eaf1f3');
    }
    box(-128, -41, 256, 4, '#728a9b');
    box(-128, -37, 256, 3, '#eaf1f3');
    for (const x of [-119, -63, 46, 116]) {
      for (const y of [-104, -18]) circle(x, y, 2.5, '#788fa2');
    }
    return;
  }
  if (f.type === 'monolith') {
    box(-125, -115, 77, 107, '#c96c43', 2);
    for (let y = -101; y < -9; y += 14) box(-124, y, 75, 2, '#a34733');
    box(-49, -112, 82, 98, '#815746', 2);
    for (const x of [34, 118]) box(x, -114, 7, 106, '#dbad77');
    return;
  }
  if (f.type === 'smart') {
    for (const x of [-126, -52, 32, 118]) {
      box(x, -114, 7, 106, '#152f40');
      box(x + 2, -104, 3, 84, '#70ffda');
    }
    box(-128, -113, 256, 4, '#8affeb');
    box(-128, -13, 256, 3, '#8affeb');
    return;
  }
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
}

function drawFloor(f, i) {
  ctx.save();
  ctx.translate(f.x, -i * H);
  ctx.transform(1, 0, -(f.strain || 0) / H * .65, 1, 0, 0);
  ctx.translate(-(f.strain || 0) * .65, 0);
  box(-130, -124, W, H, f.mat.color, 3);
  facade(f);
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
  const x = f.x - W / 2 - 26 / scale;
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
    $('hint').textContent = 'Оторвано деталей ' + hazard.broken + ' · Ранены ' + hazard.injured.size + ' · Погибли ' + hazard.deaths;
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
