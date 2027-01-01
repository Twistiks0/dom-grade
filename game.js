'use strict';

const $ = id => document.getElementById(id);
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const W = 260, H = 124, step = 1 / 120;
const ink = '#20354a';
const materials = {
  wood: { name: 'Дерево', hp: 100, price: 100, mass: 1, rent: 5, capacity: 4, comfort: 20, color: '#edb777',
    unlock: 0, need: [10, 25], wind: 0, quake: 10, impact: 0, rain: 0, fire: 0, flood: 0, frost: 5 },
  brick: { name: 'Кирпич', hp: 220, price: 300, mass: 1.55, rent: 8, capacity: 6, comfort: 40, color: '#de7655',
    unlock: 2, need: [25, 45], wind: 15, quake: 5, impact: 15, rain: 20, fire: 45, flood: 15, frost: 25 },
  panel: { name: 'Панелька', hp: 400, price: 750, mass: 1.85, rent: 12, capacity: 8, comfort: 60, color: '#b8c8d3',
    unlock: 6, need: [40, 60], wind: 30, quake: 25, impact: 35, rain: 40, fire: 60, flood: 30, frost: 45 },
  monolith: { name: 'Монолит', hp: 700, price: 1800, mass: 2.1, rent: 18, capacity: 10, comfort: 80, color: '#fff0d4',
    unlock: 12, need: [55, 80], wind: 50, quake: 50, impact: 55, rain: 65, fire: 70, flood: 60, frost: 70 },
  smart: { name: 'Умный дом', hp: 1200, price: 4000, mass: 2.25, rent: 25, capacity: 12, comfort: 100, color: '#34546a',
    unlock: 20, need: [70, 95], wind: 70, quake: 75, impact: 75, rain: 90, fire: 85, flood: 80, frost: 90 }
};
const levels = Object.keys(materials);
const equipment = {
  shutters: ['Защитные ставни', 40, 'При граде, ветре и торнадо принимают 80% урона окнам до поломки.'],
  heating: ['Отопление', 60, 'Зимой +15% комфорта и нет штрафа за холод. Защищает жильцов и трубы от мороза.'],
  ac: ['Кондиционер', 50, 'Летом +15% комфорта вместо −15%. Спасает от жары, но может сорваться.'],
  sprinklers: ['Пожаротушение', 0, 'Автоматически тушит огонь на 70% быстрее. Шанс распространения вдвое ниже.'],
  pumps: ['Водооткачивающие насосы', 90, 'Вода поднимается вдвое медленнее. Этажи сохнут вдвое быстрее.'],
  foundation: ['Укрепление фундамента', 150, 'Прочность +50%, допустимая нагрузка +30%. Вдвое меньше риск просадки.'],
  dampers: ['Сейсмические амортизаторы', 120, 'Раскачивание при землетрясении −50%, при ветре −25%. Меньше трещин.'],
  reinforced: ['Усиленная крыша', 100, 'Вдвое прочнее. Выдерживает на 75% больше снега. Риск протечки −80%.'],
  rod: ['Громоотвод', 50, 'Отводит 95% ударов молнии в землю.'],
  solar: ['Солнечные панели', 80, 'Снижают счёт за электричество на 40%, летом на 60%.']
};
const shutterStrength = 36;
const events = {
  wind: 'Сильный ветер', quake: 'Землетрясение', rain: 'Сильный дождь', hail: 'Град',
  flood: 'Наводнение', tornado: 'Торнадо', lightning: 'Молния', fire: 'Пожар', frost: 'Мороз',
  snow: 'Снегопад', heat: 'Аномальная жара', slide: 'Оползень', acid: 'Кислотный дождь',
  sand: 'Песчаная буря', drought: 'Засуха'
};
const pairs = {
  'wind+quake': 'Ветер и землетрясение', 'rain+lightning': 'Гроза',
  'wind+rain': 'Ураган', 'wind+snow': 'Метель', 'rain+frost': 'Ледяной дождь'
};
const frequent = [
  ['rain', 'flood', 'lightning', 'slide'], ['heat', 'fire', 'drought', 'tornado', 'lightning'],
  ['wind', 'rain', 'hail'], ['snow', 'frost', 'wind']
];
const seasons = ['Весна', 'Лето', 'Осень', 'Зима'];
const seasonalPairs = [['rain+lightning'], ['rain+lightning'], ['wind+rain'], ['wind+snow', 'rain+frost']];
const anomalies = {
  early: ['Ранняя весна', 'Весь снег на крыше тает сразу.'],
  rainy: ['Дождливая весна', 'Оба события сопровождает сильный дождь.'],
  arid: ['Засушливое лето', 'Огонь распространяется вдвое быстрее обычного летнего темпа.'],
  indian: ['Бабье лето', 'Летние бонусы действуют вместе с осенними.'],
  storm: ['Штормовая осень', 'Оба события сопровождает сильный ветер.'],
  warm: ['Тёплая зима', 'Нет расходов и штрафов за отопление. Жильцы и трубы не замерзают.'],
  harsh: ['Суровая зима', 'Зимние штрафы усилены на 50%.'],
  calm: ['Спокойный сезон', 'Сила всех катастроф снижена на 30%.'],
  combo: ['Аномальный сезон', 'В каждом событии две катастрофы одновременно.']
};
const seasonalAnomalies = [['early', 'rainy'], ['arid'], ['indian', 'storm'], ['warm', 'harsh']];
const landscapes = [
  ['#b9e2ff', '#edf9ff', '#92ca88', '#63988b'],
  ['#80d4ff', '#fff6cf', '#6aba78', '#398a70'],
  ['#ffc696', '#fff1cb', '#e39249', '#b65e44'],
  ['#a8c9ec', '#f0f9ff', '#f5fbff', '#bbdaef']
];
const round = value => Math.round(value * 100) / 100;
const cash = value => (round(value) || 0).toLocaleString('ru-RU') + ' $';
const signed = value => (value > 0 ? '+' : '') + cash(value);
const random = (a, b) => a + Math.random() * (b - a);
const clamp = (x, min, max) => Math.max(min, Math.min(max, x));

let floors, debris, money, selected, preview, hazard, recentDeaths, base, baseV, gust;
let width, height, ground, scale, center, dirty;
let message = '';
let season, anomaly, climate, eventCount, streak;
let snow, tilt, house;

const active = kind => hazard?.kinds.includes(kind);
const pick = list => list[Math.floor(Math.random() * list.length)];

function setSeason(index, modifier = '') {
  season = index;
  anomaly = modifier;
  const summer = season === 1 || anomaly === 'indian';
  const winter = season === 3 ? (anomaly === 'harsh' ? 1.5 : 1) : 0;
  climate = {
    summer, winter,
    cold: anomaly === 'warm' ? 0 : winter,
    repair: season === 0 ? -15 : 25 * winter,
    build: summer ? -10 : 20 * winter,
    electricity: season === 1 ? 25 : 40 * winter,
    spread: season === 1 ? (anomaly === 'arid' ? 2.8 : 1.4) : winter ? .6 : 1,
    companion: anomaly === 'rainy' ? 'rain' : anomaly === 'storm' ? 'wind' : ''
  };
  if (anomaly === 'early' && snow) {
    snow = 0;
    if (!house.reinforced || Math.random() >= .8) floors.at(-1).wet = 1;
  }
  $('seasonChoice').value = season + ':' + anomaly;
}

function nextSeason() {
  const next = (season + 1) % seasons.length;
  setSeason(next, Math.random() < .2 ? pick([...seasonalAnomalies[next], 'calm', 'combo']) : '');
}

function chooseEvents() {
  const first = $('choice').value;
  const pool = [...Object.keys(events), ...frequent[season], ...frequent[season]];
  function drawKind(exclude) {
    const options = pool.filter(kind => kind !== exclude);
    const kind = pick(options);
    return season === 2 && kind === 'fire' && Math.random() < .3
      ? pick(options.filter(other => other !== 'fire')) : kind;
  }
  const extra = climate.companion;
  if (first !== 'random') {
    const kinds = first.includes('+') ? first.split('+') : [first, $('second').value].filter(Boolean);
    if (extra) return [extra, kinds.find(kind => kind !== extra && kind !== 'breeze') || drawKind(extra)];
    if (first === 'breeze' && anomaly === 'combo') return ['wind', drawKind('wind')];
    if (anomaly === 'combo' && kinds.length === 1) kinds.push(drawKind(first));
    return kinds;
  }
  if (extra) return [extra, drawKind(extra)];
  const roll = Math.random() * 100;
  const { combined } = difficulty();
  if (roll >= combined && roll < combined + 10) return ['breeze'];
  if (roll >= combined) return [drawKind()];
  if (Math.random() < .35) return pick(seasonalPairs[season]).split('+');
  const kind = drawKind();
  return [kind, drawKind(kind)];
}

function eventName(kinds) {
  if (kinds[0] === 'breeze') return 'Слабый ветер';
  return pairs[kinds.join('+')] || pairs[kinds.slice().reverse().join('+')] ||
    kinds.map(kind => events[kind]).join(' + ');
}

function difficulty() {
  const strength = round(Math.min(300, 30 + Math.floor(eventCount * 1.5)) * (anomaly === 'calm' ? .7 : 1));
  const combined = anomaly === 'combo' || climate.companion ? 100 : eventCount < 4 ? 0 : Math.min(30, 5 + eventCount);
  return { strength, combined };
}

function resident(type) {
  const [min, max] = materials[type].need;
  const need = random(min, max + 1);
  return { hp: 100, patience: 100, need: Math.floor(need) };
}

function part(type, kind, x, y, w, h, mass, strength) {
  const initialStrength = strength * random(.7, 1.3) * materials[type].mass;
  return { kind, type, x, y, w, h, mass, strength: initialStrength, initialStrength,
    dx: 0, v: 0, loose: false };
}

function install(f, key) {
  f.gear[key] = true;
  if (key === 'ac') f.parts.push(part(f.type, 'ac', f.type === 'panel' ? -87 : 88, -27, 47, 26, 1.2, 33));
  if (key === 'shutters') {
    for (const p of f.parts) if (p.kind === 'window') p.shutter = shutterStrength;
  }
}

function floor(type, residents, gear = {}) {
  const mat = materials[type];
  const modern = type === 'monolith' || type === 'smart';
  const f = {
    type, mat, x: 0, v: 0, hp: mat.hp, repairs: [], wet: 0, burning: 0,
    gear: {}, frozen: false, roofHits: 0,
    flooded: false, scorched: false, blackout: false, clogged: false, roof: false,
    residents: residents ?? Array.from({ length: mat.capacity / 2 }, () => resident(type)),
    parts: [
      part(type, 'window', -86, -67, modern ? 62 : 46, modern ? 76 : 54, .7, 19),
      part(type, 'window', -12, modern ? -63 : -60, modern ? 74 : 54, modern ? 84 : 72, .8, 24),
      part(type, 'window', modern ? 76 : 66, -73, modern ? 72 : 44, modern ? 64 : 46, .7, 16),
      type === 'panel' ? part(type, 'balcony', -12, -53, 84, 72, 1.7, 43) :
        part(type, 'balcony', -12, -34, modern ? 116 : 84, 34, 1.7, 43)
    ]
  };
  if (type === 'panel') f.parts.push(part(type, 'dish', 90, -29, 38, 34, .9, 29));
  if (gear.ac || modern) install(f, 'ac');
  if (gear.shutters) install(f, 'shutters');
  if (gear.heating || type === 'smart') install(f, 'heating');
  if (type === 'smart') install(f, 'sprinklers');
  return f;
}

function restart() {
  floors = [floor('wood')];
  debris = [];
  money = 500;
  setSeason(Math.floor(Math.random() * seasons.length));
  eventCount = streak = 0;
  base = baseV = gust = 0;
  snow = tilt = 0;
  house = {};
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
  $('season').textContent = seasons[season] + ' · ' + (eventCount % 2 + 1) + '/2 ' + (anomaly ? '!' : '›');
  $('calendar').classList.toggle('unusual', !!anomaly);
  $('calendar').disabled = !!hazard;
  $('count').textContent = floors.length;
  $('people').textContent = population();
}

function seasonTitle() {
  return seasons[season] + (anomaly ? ' · ' + anomalies[anomaly][0] : '');
}

$('calendar').onclick = () => {
  const { summer, winter, cold, electricity, spread } = climate;
  const benefits = [], penalties = [];
  if (season === 0) {
    benefits.push(['Ремонт', '−15%'], ['Шанс заселения', '+20%'], ['Тушение огня дождём', 'быстрее']);
    penalties.push(['Прочность фундамента', '−15%'], ['Урон от затопления', '+25%'], ['Талый снег', 'сырость']);
  }
  if (summer) {
    benefits.push(['Доход с жильцов', '+20%'], ['Строительство', '−10%'], ['Высыхание этажей', '×2'],
      ['Эффективность панелей', '+50%'], ['Комфорт с кондиционером', '+15%']);
  }
  if (season === 1) {
    penalties.push(['Распространение огня', '+' + Math.round((spread - 1) * 100) + '%'], ['Комфорт без кондиционера', '−15%']);
  }
  if (season === 2) {
    benefits.push(['Улучшение этажа', '−15%'], ['Оборудование', '−20%'], ['Риск пожара', '−30%']);
    penalties.push(['Сила ветра', '+30%'], ['Раскачивание', '+20%'], ['Комфорт', '−5%'], ['Гниение повреждённого дерева', '−0,5 HP/с']);
  }
  if (winter) {
    benefits.push(['Распространение огня', '−40%'], ['Добровольный выезд', '−25%'],
      ['Скорость затопления', '−30%'], ['Комфорт с отоплением', '+15%']);
    penalties.push(['Ремонт', '+' + climate.repair + '%'], ['Строительство', '+' + climate.build + '%'],
      ['Урон мокрым трещинам в мороз', '+' + 35 * winter + '%'], ['Снег на крыше', winter > 1 ? 'нагрузка +50%' : 'копится']);
    if (cold) penalties.push(['Комфорт без отопления', '−' + 30 * cold + '%'],
      ['Терпение без отопления', '−' + 20 * cold], ['Отопление за жильца', cash(cold)]);
  }
  if (electricity) penalties.push(['Расход электричества', '+' + electricity + '%']);
  const rows = items => items.map(([name, value]) => lineItem(name, value)).join('');
  $('seasonTitle').textContent = seasons[season] + ' · Событие ' + (eventCount % 2 + 1) + ' из 2';
  $('seasonInfo').innerHTML = (anomaly ? '<div class="notice"><b>' + anomalies[anomaly][0] + '</b><br>' + anomalies[anomaly][1] + '</div>' : '') +
    '<h3>Бонусы</h3>' + rows(benefits) + '<h3>Штрафы</h3>' + rows(penalties) +
    '<h3>Частые события</h3>' + [...frequent[season].map(key => events[key]), ...seasonalPairs[season].map(key => pairs[key])].join(', ') +
    '<p>Дальше — ' + seasons[(season + 1) % seasons.length].toLowerCase() + '. Шанс аномалии при смене сезона — 20%.</p>';
  $('calendarDialog').showModal();
  $('seasonTitle').parentElement.scrollTop = 0;
};

function cooling(f) {
  return !f.blackout && !f.clogged && f.parts.some(p => p.kind === 'ac' && !p.loose);
}

function comfort(f) {
  let value = f.mat.comfort;
  if (f.flooded) value -= 30;
  if (f.scorched) value -= 15;
  if (f.blackout) value -= 10;
  if (f.clogged) value -= 15;
  if (f.roof && f === floors.at(-1)) value -= 15;
  if (climate.summer && cooling(f)) value += 15;
  else if ((season === 1 || active('heat')) && !cooling(f)) value -= 15;
  if (season === 2) value -= 5;
  if (season === 3) value += f.gear.heating ? 15 : -30 * climate.cold;
  if (f.hp < f.mat.hp * .9) value -= 10;
  for (const p of f.parts) if (p.loose && (p.kind === 'window' || p.kind === 'balcony')) value -= 5;
  return clamp(value, 0, 100);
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
  const top = f === floors.at(-1);
  const states = [f.flooded ? 'Затопление' : f.wet && 'Сырость', f.scorched && 'Следы пожара',
    f.blackout && 'Нет электричества и дохода', f.clogged && 'Забита вентиляция', top && f.roof && 'Течёт крыша',
    top && snow > 0 && 'Снег на крыше', f === floors[0] && tilt && 'Просадка фундамента',
    f.frozen && 'Лопнули трубы', f.gear.ac && !cooling(f) && 'Не работает кондиционер',
    f.parts.some(p => p.shutter === 0) && 'Сломаны ставни'];
  $('effects').textContent = states.filter(Boolean).join(' · ');
  const count = gearGroups(f).reduce((sum, [, items, installed]) => sum + items.filter(key => installed[key]).length, 0);
  $('equipment').textContent = 'Оборудование · ' + count;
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
  return round(mat.price * (1 + climate.build / 100));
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
  function add(name, rate, part, effect) {
    if (!f.repairs.some(job => job.name === name && job.part === part)) {
      f.repairs.push({ name, rate, part, effect });
    }
  }
  for (const p of f.parts) {
    if (p.shutter === 0) add('Защитные ставни', 2, p, 'shutter');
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
    if (top && health < (house.reinforced ? .4 : .7)) f.roof = true;
    if (health < .5) add('Несущая конструкция', 25);
  }
  if (f.roof) add('Крыша', 15, null, 'roof');
  if (f.frozen) add('Замена труб', 5, null, 'frozen');
  if (f.scorched) add('Следы пожара', 2, null, 'scorched');
  if (f.blackout) add('Электропроводка', 5, null, 'blackout');
  if (f.clogged) add('Чистка вентиляции', 2, null, 'clogged');
  if (f === floors[0] && tilt) add('Выравнивание фундамента', 10, null, 'tilt');
  f.repairs.sort((a, b) => a.rate - b.rate);
}

function repairRate(f) {
  return f.repairs.reduce((sum, job) => sum + job.rate, 0);
}

function repairUnit(f) {
  return f.mat.price / 100 * (1 + climate.repair / 100);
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
  $('repairNote').textContent = seasons[season] + (climate.repair ? ' ' + (climate.repair > 0 ? '+' : '') + climate.repair + '%' : '') +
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
    if (job.effect === 'shutter') {
      job.part.shutter = shutterStrength;
      continue;
    }
    if (job.effect === 'roof') f.roofHits = 0;
    if (job.effect === 'tilt') tilt = 0;
    else if (job.effect) f[job.effect] = false;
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
  $('seasonChoice').disabled = !building;
  $('details').hidden = !building || !f;
  $('residents').hidden = !building || !f;
  $('placing').hidden = !building || !preview;
  $('lost').hidden = !!hazard || building;
  $('status').hidden = !hazard;
  if (hazard) {
    $('event').textContent = eventName(hazard.kinds);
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
    $('hint').textContent = anomaly ? anomalies[anomaly][0] + ' · Нажми на сезон' :
      message || 'Нажми на этаж для ремонта и установки оборудования';
    $('risk').textContent = 'Две катастрофы одновременно · ' + combined + '%';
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
  const top = hazard ? $('status').getBoundingClientRect().bottom :
    !side && card.height ? card.bottom : document.querySelector('header').getBoundingClientRect().bottom;
  const left = side ? card.right : 0;
  const lean = active('slide') ? .1 : Math.abs(tilt);
  scale = Math.min(1.46, (width - left - 100) / (W + 2 * lean * (floors.length + 1) * H),
    (ground - top - 18) / ((floors.length + 1) * H + 18));
  scale = Math.max(.05, scale);
  center = Math.max(width / 2, left + 50 + W * scale / 2);
  $('targets').replaceChildren();
  if (hazard || preview || !population()) return;
  function target(i, click) {
    const button = document.createElement('button');
    Object.assign(button.style, {
      left: center - W * scale / 2 + 'px', top: ground - (i + 1) * H * scale + 'px',
      width: W * scale + 'px', height: H * scale + 'px',
      transformOrigin: '50% ' + (i + 1) * 100 + '%', transform: 'rotate(' + tilt + 'rad)'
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

function gearGroups(f) {
  const groups = [['На этаже', ['shutters', 'heating', 'ac', 'sprinklers'], f.gear]];
  if (f === floors[0]) groups.push(['В основании · весь дом', ['pumps', 'foundation', 'dampers'], house]);
  if (f === floors.at(-1)) groups.push(['На крыше · переносятся при достройке', ['reinforced', 'rod', 'solar'], house]);
  return groups;
}

function showEquipment(f) {
  const list = $('gearList');
  const scroll = list.scrollTop;
  $('gearTitle').textContent = 'Оборудование · Этаж ' + (selected + 1);
  $('gearBudget').textContent = 'Бюджет ' + cash(money) + (season === 2 ? ' · Осенняя скидка 20%' : '');
  list.replaceChildren();
  for (const [title, items, installed] of gearGroups(f)) {
    const heading = document.createElement('h3');
    heading.textContent = title;
    list.append(heading);
    for (const key of items) {
      const [name, cost, info] = equipment[key];
      const price = round(cost * (season === 2 ? .8 : 1));
      const button = document.createElement('button');
      button.className = 'material';
      button.id = 'equip-' + key;
      button.disabled = installed[key] || !price || money < price;
      let label = price ? cash(price) + '<small>' + (money < price ? 'Не хватает' : 'Купить') + '</small>' : 'Ур. 5';
      if (installed[key]) {
        button.classList.add('installed');
        label = 'Установлено';
        if (key === 'ac' && !cooling(f)) label = 'Не работает';
        if (key === 'shutters') {
          const working = f.parts.filter(p => p.shutter > 0).length;
          label = 'Целы ' + working + ' из 3';
        }
      }
      button.innerHTML = '<span>' + name + '<small>' + info + '</small></span><span>' + label + '</span>';
      button.onclick = () => {
        if (installed[key] || !price || money < price) return;
        money = round(money - price);
        if (installed === house) house[key] = true;
        else install(f, key);
        refresh();
        showEquipment(f);
      };
      list.append(button);
    }
  }
  list.scrollTop = scroll;
}

$('equipment').onclick = () => {
  showEquipment(floors[selected]);
  $('outfit').showModal();
  $('gearList').scrollTop = 0;
};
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
  if (!selected) tilt = 0;
  if (selected === floors.length - 1) snow = 0;
  const bonus = type === old.type ? 20 : 30;
  for (const r of old.residents) r.patience = Math.min(100, r.patience + bonus);
  floors[selected] = floor(type, old.residents, old.gear);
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
for (const [i, name] of seasons.entries()) {
  $('seasonChoice').add(new Option(name, i + ':'));
  for (const key of [...seasonalAnomalies[i], 'calm', 'combo']) {
    $('seasonChoice').add(new Option(name + ' · ' + anomalies[key][0], i + ':' + key));
  }
}
$('seasonChoice').onchange = () => {
  const [index, modifier] = $('seasonChoice').value.split(':');
  setSeason(Number(index), modifier);
  refresh();
};
for (const [kind, name] of Object.entries(events)) {
  $('choice').add(new Option(name, kind));
  $('second').add(new Option(name, kind));
}
for (const [key, name] of Object.entries(pairs)) $('choice').add(new Option(name, key));
$('choice').onchange = () => {
  const first = $('choice').value;
  $('combine').hidden = !events[first];
  for (const option of $('second').options) option.disabled = option.value === first;
  if (!events[first] || $('second').value === first) $('second').value = '';
};
$('choice').onchange();
$('start').onclick = () => {
  if (hazard || !population()) return;
  const kinds = chooseEvents();
  hazard = { kinds, strength: difficulty().strength, t: 0, duration: random(8, 15), direction: Math.random() < .5 ? -1 : 1,
    water: 0, strike: random(.8, 2), flash: 0, diverted: 0, missile: .6, fires: 0,
    floorCount: floors.length, people: population(),
    broken: 0, deaths: 0, fine: 0, left: 0, moved: 0, arrived: 0, injured: new Set() };
  for (const f of floors) {
    f.startHp = f.hp;
    f.broken = 0;
    f.shaken = false;
    f.burning = f.exposure = f.submerged = 0;
    f.ignited = f.soaked = f.exposed = f.newDamage = false;
  }
  hazard.slide = active('slide') && (!house.foundation || Math.random() < .5);
  hazard.sealed = house.reinforced && Math.random() < .8;
  hazard.shutters = active('wind') || active('hail') || active('tornado');
  hazard.blocked = 0;
  debris = [];
  if (active('fire')) ignite(pick(floors));
  toggleDebug(false);
  refresh();
};

function upset(f, amount) {
  for (const r of f.residents) r.patience = Math.max(0, r.patience - amount);
}

function injure(f, min, max, victim = pick(f.residents), penalty = 15) {
  if (!victim) return;
  victim.hp = Math.max(0, victim.hp - Math.floor(random(min, max + 1)));
  victim.patience = Math.max(0, victim.patience - penalty);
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

function damaged(f) {
  return f.hp < f.startHp || f.broken || f.ignited || f.newDamage;
}

function settleResidents() {
  const displaced = [];
  const available = [];
  for (const f of floors) {
    f.burning = 0;
    if (!f.soaked) {
      const drying = climate.summer || active('heat') || active('drought') ? 1 : .5;
      f.wet = Math.max(0, f.wet - drying * (house.pumps ? 2 : 1));
      if (f.wet < .6) f.flooded = false;
    }
    if (active('heat') && !cooling(f)) upset(f, 25);
    if (climate.cold && !f.gear.heating) upset(f, 20 * climate.cold);
    const c = comfort(f);
    f.residents = f.residents.filter(r => {
      const gap = Math.trunc((c - r.need) / 10);
      const bonus = damaged(f) ? 0 : 10;
      if (active('heat') && !cooling(f) && Math.random() < .18) r.patience = 0;
      if (r.patience) r.patience = clamp(r.patience + gap * (gap < 0 ? 5 : 3) + bonus, 0, 100);
      if (!r.patience && season === 3 && Math.random() < .25) r.patience = 1;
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
      if (!f.blackout) rent += f.mat.rent * healthState(r).rate;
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
  const damagedCount = floors.filter(damaged).length;
  streak = fallen || damagedCount ? 0 : streak + 1;
  const bonuses = [
    ['Без погибших', hazard.deaths ? 0 : 10],
    ['Без выселений', hazard.left ? 0 : 5],
    ['Без новых повреждений', streak ? 25 : 0],
    ['Серия без повреждений · ' + streak, clamp((streak - 1) * 5, 0, 25)],
    ['Комбинированная катастрофа', hazard.kinds.length > 1 && payers ? 20 : 0]
  ];
  const rent = round(payments.reduce((sum, p) => sum + p.rent, 0));
  const { summer, cold } = climate;
  const income = round(rent * (summer ? 1.2 : 1));
  const percent = bonuses.reduce((sum, [, rate]) => sum + rate, 0);
  const bonus = round(income * percent / 100);
  const solar = house.solar ? (summer ? 60 : 40) : 0;
  const electricity = round(payers * (1 + climate.electricity / 100) * (1 - solar / 100));
  const heating = cold * payments.reduce((sum, p, i) => sum + (floors[i].gear.heating ? p.people : 0), 0);
  const lift = floors.length > 1 ? floors.length * 2 : 0;
  const expenses = round(upkeep + electricity + heating + lift);
  const net = round(income + bonus - expenses - hazard.fine);
  const before = money;
  money = Math.max(0, round(before + net));
  const change = round(money - before);
  eventCount++;
  $('reportTitle').textContent = eventName(hazard.kinds);
  $('period').textContent = seasonTitle() + ' · Событие ' + eventCount + ' · Сила ' + hazard.strength + '%';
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
    lineItem('Этажи с новым уроном / рухнули', damagedCount + ' / ' + fallen) +
    lineItem('Сорвано деталей', hazard.broken) +
    (hazard.blocked ? lineItem('Ставни поглотили урона', round(hazard.blocked)) : '') +
    (active('slide') && !hazard.slide ? lineItem('Фундамент', 'Выдержал оползень') : '') +
    (hazard.fires ? lineItem('Горело этажей', hazard.fires) : '') +
    (hazard.diverted ? lineItem('Отведено молний', hazard.diverted) : '') +
    (tilt ? lineItem('Наклон дома', round(tilt * 180 / Math.PI) + '°') : '') +
    (snow ? lineItem('Нагрузка снега на крышу', Math.round(snowLoad() * 100) + '%') : '') +
    ['flooded', 'blackout', 'clogged', 'roof'].map((key, index) => {
      const count = floors.filter(f => f[key]).length;
      return count ? lineItem(['Затоплено этажей', 'Этажи без света', 'Забита вентиляция', 'Повреждена крыша'][index], count) : '';
    }).join('') +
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
    lineItem('Электричество' + (climate.electricity ? ' +' + climate.electricity + '%' : '') +
      (solar ? ' · Панели −' + solar + '%' : ''), cash(electricity)) +
    lineItem('Отопление', cash(heating)) +
    lineItem('Лифт', cash(lift));
  $('newSeason').hidden = !payers || eventCount % 2 !== 0;
  if (!$('newSeason').hidden) {
    nextSeason();
    $('newSeason').textContent = 'Новый сезон · ' + seasonTitle() + (anomaly ? ' — ' + anomalies[anomaly][1] : '');
  }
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
  snow = 0;
  house.rod = house.reinforced = house.solar = false;
  hazard.sealed = false;
  if (!i) tilt = 0;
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

function damagePart(f, p, amount) {
  if (p.loose) return;
  if (p.shutter && hazard.shutters) {
    const absorbed = Math.min(p.shutter, amount * .8);
    p.shutter -= absorbed;
    hazard.blocked += absorbed;
    amount -= absorbed;
    if (!p.shutter) f.newDamage = true;
  }
  p.strength -= amount;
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
    if (hazard && f && d.missile && Math.abs(d.x - f.x) < W / 2 + d.w / 2) {
      d.missile = false;
      const impact = (1 - f.mat.impact / 100) * hazard.strength / 100;
      f.hp -= 7 * impact;
      const window = f.parts[d.vx > 0 ? 0 : 2];
      damagePart(f, window, 15 * impact);
      if (!window.loose && window.strength <= 0) release(f, i, window);
      d.vx *= -.4;
      d.vy = -90;
      for (let n = 0; n < 5; n++) chip(f, i, Math.sign(d.x) * 125, d.y + i * H, 11);
    }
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

function ignite(f) {
  if (!f || f.ignited) return;
  f.ignited = f.scorched = true;
  f.burning = [6, 5, 4, 3, 1.8][levels.indexOf(f.type)];
  hazard.fires++;
  upset(f, 30);
}

function foundationStrength(i) {
  if (i) return 1;
  return (house.foundation ? 1.5 : 1) * (season === 0 ? .85 : 1);
}

function snowLoad() {
  return snow * (climate.winter || 1) / (house.reinforced ? 1.75 : 1);
}

function weather(intensity) {
  const h = hazard;
  const progress = h.t / h.duration;
  const dry = active('heat') || active('drought');
  if (active('snow')) snow = Math.min(2, snow + (.55 + intensity) * step / h.duration);
  if (snow && (dry || (!active('snow') && !active('frost') && season !== 3))) {
    snow = Math.max(0, snow - step * (dry ? .45 : .12));
    const top = floors.at(-1);
    if (!h.sealed) {
      top.wet = 1;
      top.soaked = true;
    }
  }
  if (active('flood')) {
    const rise = (season === 3 ? .7 : 1) * (active('rain') ? 1.35 : 1) * (house.pumps ? .5 : 1);
    h.water = Math.min(floors.length, (.6 + intensity * 1.8) * Math.min(1, progress * rise * 1.25));
  }
  if (h.slide) {
    const soft = season === 0 || active('flood') || active('rain');
    tilt = clamp(tilt + h.direction * (.025 + .065 * intensity) * (soft ? 1.5 : 1) * step / h.duration, -.1, .1);
  }
  if (active('lightning') && h.t >= h.strike) {
    h.strike = h.t + random(3, 5);
    h.flash = h.t + .34;
    const diverted = house.rod && Math.random() < .95;
    h.target = diverted ? floors.length - 1 : Math.floor(Math.random() * floors.length);
    h.boltX = diverted ? 94 : random(-105, 105);
    h.boltY = diverted ? -H - 34 : -70;
    if (diverted) h.diverted++;
    else {
      const f = floors[h.target];
      f.hp -= 9 * intensity;
      upset(f, 12);
      if (!f.blackout && f.type !== 'smart' && Math.random() < .35 + .25 * f.wet) {
        f.blackout = true;
        upset(f, 10);
      }
      if (Math.random() < .22 * (season === 2 ? .7 : 1) * (1 - f.mat.fire / 100)) ignite(f);
    }
  }
  if (dry && !h.heatCheck && progress > .25) {
    h.heatCheck = true;
    const f = pick(floors);
    const chance = ((active('heat') && !cooling(f) ? .45 : 0) + (active('drought') ? .2 : 0)) * (season === 2 ? .7 : 1);
    if (Math.random() < chance * (1 - f.mat.fire / 100) * (1 - f.wet * .7)) ignite(f);
  }
  if (active('tornado') && h.t >= h.missile) {
    h.missile = h.t + random(1.2, 2.2);
    const i = Math.floor(Math.random() * floors.length);
    debris.push({ kind: 'branch', missile: true, x: -h.direction * 245, y: -(i + .4) * H,
      w: 51, h: 19, mass: 2, vx: h.direction * 340, vy: -145, spin: 7, angle: 0, life: 3 });
  }
}

function exposeFloor(f, i, intensity) {
  const top = i === floors.length - 1;
  const open = f.parts.some(p => p.kind === 'window' && p.loose);
  const depth = clamp(hazard.water - i, 0, 1);
  const rain = active('rain');
  const impact = 1 - f.mat.impact / 100;
  const foundation = foundationStrength(i);
  const roof = top && house.reinforced ? 2 : 1;
  const leak = top && f.roof && !hazard.sealed;
  let damage = 0, injury = 0;
  if (rain && (open || !top || !hazard.sealed) || depth || active('acid')) {
    f.wet = 1;
    f.soaked = true;
  }
  if (rain && (open || leak || f.type === 'wood' && (!top || !hazard.sealed))) {
    injury += (open || leak ? 5 : 3) * intensity * (1 - f.mat.rain / 100);
  }
  if (depth) {
    damage += depth * (i ? 4 : 7) * (1 - f.mat.flood / 100) * (season === 0 ? 1.25 : 1) / foundation;
    if (!f.flooded && depth > .22) {
      f.flooded = true;
      upset(f, 25);
    }
    if (depth > .65) f.submerged += step;
    if (f.submerged > 2.5) injury += 15;
  }
  if (active('frost')) {
    if (f.wet && f.hp < .9 * f.mat.hp) damage += 9 * f.wet * (1 - f.mat.frost / 100) * (1 + .35 * climate.winter);
    if (!f.gear.heating && anomaly !== 'warm') {
      if (open) injury += 2;
      if (!f.frozen && f.wet && hazard.t > 3) f.frozen = f.newDamage = true;
    }
  }
  if (snow) {
    const capacity = !i && house.foundation ? 1.3 : 1;
    damage += snow * (climate.winter || 1) * 1.8 / ((1 + i * .5) * f.mat.mass * capacity * foundation);
    if (top && snowLoad() > 1) {
      f.roof = true;
      damage += (snowLoad() - 1) * 12 / roof;
    }
  }
  if (hazard.slide) damage += 6 / (1 + 2 * i) / foundation;
  if (active('drought')) damage += (i ? .6 : 3) * (rain ? .25 : 1) / foundation;
  if (active('acid')) damage += (top ? 4 + 2 / roof : 4) * (1 - f.mat.rain / 200);
  if (active('hail')) {
    damage += (top ? 1 + 2 / roof : 1) * impact;
    if (top && !f.roof && Math.random() < step * .26 * intensity * impact) {
      if (++f.roofHits >= roof) f.roof = true;
    }
  }
  if (active('sand') && !f.clogged && hazard.t > 2) {
    f.clogged = f.newDamage = true;
    upset(f, 10);
  }
  if (f.burning > 0) {
    const spread = (1 - depth) * climate.spread *
      (active('drought') ? 2 : 1) * (active('heat') ? 1.5 : 1) * (1 + Math.abs(gust));
    const extinguish = (1 + (rain ? season === 0 ? 3 : 1.5 : 0) + depth * 6) * (f.gear.sprinklers ? 1.7 : 1);
    f.burning = Math.max(0, f.burning - step * extinguish);
    damage += 14 * (1 - f.mat.fire / 100);
    injury += 10;
    for (const j of [i + 1, i - 1]) {
      const neighbor = floors[j];
      if (neighbor && !neighbor.ignited && Math.random() < step * .25 * spread *
          (1 - neighbor.mat.fire / 100) * (f.gear.sprinklers ? .5 : 1)) ignite(neighbor);
    }
  } else if (floors[i - 1]?.burning > 0) injury += 3;
  // Непрерывный урон копим до целого HP. Терпение снимаем один раз за травму.
  f.exposure += injury * step;
  if (f.exposure >= 1) {
    const loss = Math.floor(f.exposure);
    f.exposure -= loss;
    for (const r of [...f.residents]) injure(f, loss, loss, r, f.exposed ? 0 : 15);
    f.exposed = true;
  }
  const rot = season === 2 && f.type === 'wood' && f.hp < f.mat.hp ? .5 : 0;
  return damage * intensity + rot;
}

function simulate() {
  const t = hazard ? hazard.t += step : 0;
  const breeze = active('breeze');
  const wind = active('wind') || active('tornado') || breeze;
  const quake = active('quake');
  // Ограничиваем размах дома на экране, но урон продолжает расти.
  const intensity = hazard ? hazard.strength / 100 : 0;
  const load = Math.max(1, intensity / 1.25);
  const power = hazard ? clamp(Math.min(t, hazard.duration - t) * 2, 0, 1) * Math.min(intensity, 1.25) : 0;
  gust = wind ? power * hazard.direction * (.62 + .38 * Math.sin(t * 4) + .27 * Math.sin(t * 11)) : 0;
  if (breeze) gust *= .12;
  if (season === 2) gust *= 1.3;
  if (active('tornado')) gust *= active('wind') ? 2 : 1.55;
  if (hazard) weather(intensity);
  const quakePower = quake ? power * (house.dampers ? .5 : 1) : 0;
  const sway = season === 2 ? 1.2 : 1;
  const shift = sway * quakePower * (9 * Math.sin(15 * t) + 4 * Math.sin(24 * t));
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
    const thrust = sway * pressure * 1280 * (house.dampers && active('wind') ? .75 : 1);
    const accel = ((floors[i + 1]?.force || 0) - f.force + thrust) / f.mat.mass - 1.6 * f.v;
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
    const quakeLoad = quakePower * (1 - f.mat.quake / 100) / (1 + i * .38);
    const support = !i && house.foundation;
    const strain = Math.abs(f.strain) / (support ? 1.3 : 1);
    const damage = breeze || !wind && !quake ? 0 :
      (windLoad * 3.8 + (quakeLoad * 4.7 + strain * .13 + shake * .75) / foundationStrength(i)) * load;
    const hp = f.hp;
    f.hp -= (damage + exposeFloor(f, i, intensity)) * step;
    if (hp >= f.mat.hp * .4 && f.hp < f.mat.hp * .4) injure(f, 20, 50);
    if (Math.floor(hp / 9) !== Math.floor(f.hp / 9)) {
      for (let n = 0; n < 4; n++) chip(f, i, random(-125, 125), random(-100, -12), random(4, 14));
    }
    for (const p of f.parts) {
      if (p.loose) continue;
      const pull = pressure * 1030 / p.mass - accel;
      p.v += (pull - 410 * p.dx - 16 * p.v) * step;
      p.dx += p.v * step;
      let wear = (Math.abs(p.dx) * .8 + windLoad * 4 + quakeLoad * 1.6) * load;
      if (active('tornado')) wear += 4 * intensity;
      if (p.kind === 'window' && active('hail')) wear += 7 * intensity * (1 - f.mat.impact / 100);
      damagePart(f, p, wear * step);
      if (active('acid')) p.strength -= step * 6 * intensity;
      if (f.burning) p.strength -= step * 7 * intensity * (1 - f.mat.fire / 100);
      if (p.kind === 'window' && active('sand')) p.strength -= step * 5 * intensity * (1 - f.mat.impact / 100);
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

function skyEffects(time) {
  if (active('rain') || active('lightning') || active('tornado') || active('hail')) {
    box(0, 0, width, ground, '#1b345c66');
  }
  if (active('acid')) box(0, 0, width, ground, '#98c73855');
  if (active('frost') || active('snow')) box(0, 0, width, ground, '#dcfaff88');
  if (active('sand') || active('drought') || active('heat')) {
    const sun = width * .74, y = ground * .27;
    box(0, 0, width, ground, active('sand') ? '#d48a34a6' : '#f9a43c55');
    circle(sun, y, 65 + Math.sin(time * 3) * 5, '#ffc74360');
    circle(sun, y, 45, '#ffbe37');
    circle(sun, y, 36, '#fff3a4');
    if (active('heat')) {
      for (let i = 0; i < 13; i++) {
        const x = width * (i + .5) / 13, bottom = ground - (i * 43 + time * 48) % (ground * .75);
        const bend = 5 * Math.sin(i + time * 6);
        line('#fff0bbaa', 3, x, bottom, x + bend, bottom - 12, x - bend, bottom - 27, x, bottom - 40);
      }
    }
  }
  if (active('tornado')) {
    const side = hazard.direction;
    const foot = center - side * width * (.34 + .07 * Math.cos(time * 1.6));
    for (let j = 0; j < 52; j++) {
      const t = j / 52, r = (12 + t * t * 144) * Math.min(1, width / 500);
      const x = foot + side * (t * 42 + Math.sin(t * 7 - time * 3) * 13);
      const y = ground * (1 - t);
      ctx.beginPath();
      ctx.ellipse(x, y, r, ground / 62 + r * .12, -.1 * side, 0, Math.PI * 2);
      ctx.fillStyle = j % 3 ? '#324863af' : '#52637abf';
      ctx.fill();
      const a = j * .6 + time * 8;
      line('#c5d6e8aa', 2, x + r * Math.cos(a), y, x + r * Math.cos(a + 1), y - 5);
    }
  }
}

function precipitation(kind, time) {
  const sand = kind === 'sand', snowing = kind === 'snow', hail = kind === 'hail';
  const color = { rain: '#aeeaff', acid: '#dfff72', hail: '#f4ffff', snow: '#fff', sand: '#ffda8b' }[kind];
  const speed = snowing ? 70 : sand ? 25 : hail ? 660 : 530;
  const drift = (sand ? hazard.direction * 590 : snowing ? 20 : 100) + (sand ? 0 : gust * 95);
  const count = Math.min(350, width * ground / (hail ? 4100 : 1400));
  for (let i = 0; i < count; i++) {
    const age = (time * speed * (1 + i % 6 * .08) + i * 139.3 + kind.length * 31) % ground;
    const offset = i * 197.1 + (sand ? time : age / speed) * drift + (snowing ? 9 * Math.sin(i + time * 2) : 0);
    const x = (offset % width + width) % width;
    if (hail || snowing) {
      if (hail) circle(x, age + 1, 4, '#4283ac');
      circle(x, age, hail ? 3.5 : 1 + i % 3, color);
    } else {
      line(color, i % 3 ? 1.2 : 2, x, age, x + drift * .024, age + speed * .024);
    }
  }
}

function foreground(time) {
  for (const kind of hazard.kinds) {
    if (['rain', 'acid', 'sand', 'hail', 'snow'].includes(kind)) precipitation(kind, time);
  }
  if (hazard.water) {
    const y = ground - hazard.water * H * scale;
    const water = ctx.createLinearGradient(0, y, 0, ground);
    water.addColorStop(0, '#4edfff88');
    water.addColorStop(1, '#146399db');
    box(0, y, width, ground - y, water);
    for (let x = 0; x < width; x += 16) {
      const a = x * .06 + time * 5;
      line('#d6ffff', 4, x, y + 3 * Math.sin(a), x + 16, y + 3 * Math.sin(a + .96));
      if (ground - y > 18) box(x + 7 * Math.cos(a), y + 8 + (x * .71 % (ground - y - 13)), 11, 2, '#c3ffff99');
    }
  }
}

function background(time) {
  const [skyTop, horizon, leaves, shade] = landscapes[season];
  const sky = ctx.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, skyTop);
  sky.addColorStop(1, horizon);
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
    circle(x, h - 4, r, leaves);
    circle(x + 18, h, r * .68, shade);
  }
  ctx.restore();

  if (hazard) skyEffects(time);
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
  if (tilt || active('drought')) {
    const x = center + Math.sign(tilt || 1) * 96 * scale;
    line(ink, 5, x - 45, ground, x - 19, ground + 9, x, ground + 3, x + 21, ground + 14, x + 50, ground);
  }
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
  } else if (p.kind === 'branch') {
    line('#683f31', 9, -23, 8, 24, -6);
    line('#683f31', 5, -12, 4, -2, -11);
    circle(-3, -10, 10, '#388365');
    circle(11, -7, 12, '#64a05d');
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

function drawFire(f) {
  const time = hazard.t, size = Math.min(1, f.burning);
  for (let n = 0; n < 9; n++) {
    const age = (time * .74 + n * .17) % 1;
    ctx.globalAlpha = (1 - age) * size * .65;
    circle(-78 + n * 17 + age * gust * 83, -70 - age * 122, 12 + age * 23, '#453f4a');
  }
  ctx.globalAlpha = 1;
  for (let n = 0; n < 11; n++) {
    const x = -106 + n * 21, h = (54 + 20 * Math.sin(time * 11 + n * 4)) * size;
    const bend = 15 * gust + Math.sin(time * 8 + n) * 8;
    for (const [k, color] of [[1, '#e7421c'], [.76, '#ff951f'], [.47, '#fff278']]) {
      ctx.beginPath();
      ctx.moveTo(x - 16 * k, -12);
      ctx.quadraticCurveTo(x - 13, -12 - h * k * .5, x + bend, -12 - h * k);
      ctx.lineTo(x + 16 * k, -12);
      ctx.fillStyle = color;
      ctx.fill();
    }
  }
  if (f.gear.sprinklers) {
    for (const x of [-80, 0, 80]) {
      box(x - 6, -114, 12, 6, '#eb784b', 2);
      for (let n = -4; n <= 4; n++) {
        const t = (time * 2 + n * n * .37) % 1;
        const y = -108 + t * 90;
        line('#bbfaff', 2, x + n * t * 10, y, x + n * (t + .1) * 10, y + 8);
      }
    }
  }
}

function drawShutter(p) {
  const left = -p.w / 2, top = -p.h / 2;
  const height = hazard?.shutters ? Math.min(1, hazard.t * 4) * p.h : 0;
  if (height) {
    box(left, top, p.w, height, '#49718a', 2);
    for (let y = 3; y < height; y += 7) box(left + 1, top + y, p.w - 2, 2, '#91c0ce');
    box(left, top + height - 3, p.w, 4, '#ffc264', 1);
  }
  box(left - 2, top - 4, p.w + 4, 8, '#337e8b', 2);
  box(left + 1, top - 2, (p.w - 2) * p.shutter / shutterStrength, 3, '#90ffd9');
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
    if (p.shutter) drawShutter(p);
    ctx.restore();
  }
  if (f.gear.heating) {
    const x = f.type === 'panel' && f.gear.ac ? -53 : -123;
    line(ink, 7, x, -11, x, -33, x + 12, -33, x + 12, -11);
    line('#ff9144', 3, x, -11, x, -33, x + 12, -33, x + 12, -11);
  }
  if (!i && house.pumps) {
    line(ink, 9, -124, -13, -150, -13, -150, -5);
    line('#59cae3', 5, -124, -13, -150, -13, -150, -5);
    box(-141, -28, 22, 23, '#318cb3', 2);
    circle(-130, -17, 7, ink);
    circle(-130, -17, 4, active('flood') ? '#75ffd0' : '#b5e9ff');
  }
  const health = f.hp / f.mat.hp;
  if (health < .9) line(ink, 2.5, -43, -113, -36, -99, -42, -89, -35, -81);
  if (health < .7) line(ink, 3, 115, -114, 97, -85, 110, -74, 101, -54, 114, -46);
  if (health < .4) line(ink, 3, -82, -8, -71, -27, -77, -34, -58, -57, -61, -70);
  if (f.wet) box(-128, -114, 256, 105, '#1269bb25');
  if (f.flooded) box(-128, -37, 256, 29, '#26539066');
  if (f.scorched) box(-128, -114, 256, 106, '#311b1e66');
  if (f.blackout) {
    box(-128, -114, 256, 106, '#0f1f3a90');
    line('#ffcb58', 6, 8, -87, -5, -64, 7, -64, -6, -40);
    line('#ff725b', 4, -17, -83, 17, -43);
  }
  if (f.clogged) {
    for (let j = 0; j < 3; j++) box(65, -38 + j * 7, 34, 5, '#bb873a');
  }
  if (active('frost') || active('acid')) {
    const ice = active('frost');
    const color = ice ? '#dcffff' : '#dafa69';
    for (let n = 0; n < 18; n++) {
      const x = -125 + n * 14, length = (8 + n * 43 % 26) * Math.min(1, hazard.t / 3);
      line(color, ice ? 4 : 2, x, -115, x, -115 + length);
      if (ice) line(color, 2, x, -115, x, -108 + length);
    }
    if (ice && f.wet && health < .9) line('#aeeaff', 2, -43, -113, -36, -99, -42, -89, -35, -81);
  }
  if (i === floors.length - 1 + (preview ? 1 : 0)) {
    if (house.reinforced) {
      box(-138, -129, 276, 13, '#32617d', 3);
      box(-135, -127, 270, 3, '#a3e6ee');
      for (let x = -127; x < 138; x += 23) circle(x, -120, 2, '#ffcb58');
    }
    if (f.roof) line(ink, 4, -86, -124, -78, -119, -85, -113);
    if (house.solar) {
      for (const x of [-80, -24]) {
        box(x + 21, -137, 8, 10, ink);
        box(x, -157, 50, 22, '#356eb1', 3);
        for (let j = 1; j < 5; j++) box(x + j * 10, -155, 1, 18, '#bce6ff');
        box(x + 2, -147, 46, 1, '#bce6ff');
      }
    }
    if (snow) {
      const depth = 4 + snow * 13;
      box(-134, -124 - depth, 268, depth, '#e4faff', 2);
      for (let x = -126; x < 128; x += 15) circle(x, -121 - depth, 8, '#fff');
    }
    if (house.rod) {
      line(ink, 4, 94, -124, 94, -158);
      circle(94, -158, 5, '#f0802c');
    }
  }
  if (f.burning) drawFire(f);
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
  ctx.rotate(tilt);
  box(-144 + base, -7, 288, 10, '#889ba6', 3);
  if (house.foundation) {
    box(-151 + base, -6, 302, 14, '#526b80', 3);
    for (let x = -140; x <= 140; x += 20) line('#a2bed1', 4, base + x, 5, base + x + 7, -4);
  }
  if (house.dampers) {
    for (const x of [-106, -45, 45, 106]) {
      box(x + base - 14, -5, 28, 13, ink);
      for (let y = -3; y < 8; y += 4) box(x + base - 11, y, 22, 2, '#ffb64f');
    }
  }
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
  if (hazard && hazard.flash > hazard.t) {
    const x = hazard.boltX + (floors[hazard.target]?.x || 0), y = hazard.boltY - hazard.target * H;
    const path = [x, y];
    for (let j = 1; y - (j - 1) * 45 > -ground / scale; j++) {
      path.push(x + Math.sin(j * 87 + hazard.flash) * 34 + j * 6, y - j * 45);
    }
    ctx.globalAlpha = Math.min(1, (hazard.flash - hazard.t) * 5);
    line('#765aff88', 16, ...path);
    line('#fffabd', 5, ...path);
  }
  ctx.restore();
  if (hazard) {
    foreground(time);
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
