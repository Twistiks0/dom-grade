'use strict';

const $ = id => document.getElementById(id);
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const W = 260, H = 124, step = 1 / 120;
const ink = '#20354a';
const materials = {
  wood: { name: 'Дерево', hp: 100, price: 100, mass: 1, rent: 8, upkeep: 1, capacity: 4, comfort: 20, color: '#edb777',
    unlock: 0, need: [10, 25], wind: 0, quake: 10, impact: 0, rain: 0, fire: 0, flood: 0, frost: 5 },
  brick: { name: 'Кирпич', hp: 220, price: 280, mass: 1.55, rent: 11, upkeep: 3, capacity: 6, comfort: 40, color: '#de7655',
    unlock: 2, need: [25, 45], wind: 15, quake: 5, impact: 15, rain: 20, fire: 45, flood: 15, frost: 25 },
  panel: { name: 'Панелька', hp: 400, price: 680, mass: 1.85, rent: 15, upkeep: 5, capacity: 8, comfort: 60, color: '#b8c8d3',
    unlock: 6, need: [40, 60], wind: 30, quake: 25, impact: 35, rain: 40, fire: 60, flood: 30, frost: 45 },
  monolith: { name: 'Монолит', hp: 700, price: 1600, mass: 2.1, rent: 20, upkeep: 8, capacity: 10, comfort: 80, color: '#fff0d4',
    unlock: 12, need: [55, 80], wind: 50, quake: 50, impact: 55, rain: 65, fire: 70, flood: 60, frost: 70 },
  smart: { name: 'Умный дом', hp: 1200, price: 3600, mass: 2.25, rent: 27, upkeep: 12, capacity: 12, comfort: 100, color: '#34546a',
    unlock: 20, need: [70, 95], wind: 70, quake: 75, impact: 75, rain: 90, fire: 85, flood: 80, frost: 90 }
};
const levels = Object.keys(materials);
const equipment = {
  shutters: ['Защитные ставни', 30, 'При граде, ветре и торнадо принимают 80% урона окнам до поломки.'],
  heating: ['Отопление', 40, 'Зимой +15% комфорта и нет штрафа за холод. Защищает жильцов и трубы от мороза.'],
  ac: ['Кондиционер', 35, 'Летом +15% комфорта вместо −15%. Спасает от жары, но может сорваться.'],
  sprinklers: ['Пожаротушение', 0, 'Автоматически тушит огонь на 70% быстрее. Шанс распространения вдвое ниже.'],
  pumps: ['Водооткачивающие насосы', 65, 'Вода поднимается вдвое медленнее. Этажи сохнут вдвое быстрее.'],
  foundation: ['Укрепление фундамента', 150, 'Прочность +50%, допустимая нагрузка +30%. Вдвое меньше риск просадки.'],
  dampers: ['Сейсмические амортизаторы', 120, 'Раскачивание при землетрясении −50%, при ветре −25%. Меньше трещин.'],
  reinforced: ['Усиленная крыша', 100, 'Вдвое прочнее. Выдерживает на 75% больше снега. Риск протечки −80%.'],
  rod: ['Громоотвод', 40, 'Отводит 95% ударов молнии в землю.'],
  solar: ['Солнечные панели', 125, 'Снижают счёт за электричество на 40%, летом на 60%.']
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
  ['#539ed9', '#ffe8c8', '#8cc875', '#307d78', '#839fc0', '#526d96'],
  ['#308ccd', '#fff1b6', '#76bd5b', '#26726a', '#7cacbd', '#456e91'],
  ['#866da9', '#ffcc84', '#f6944d', '#a74252', '#bd8293', '#715677'],
  ['#4967aa', '#ffd6bd', '#effaff', '#80b4d7', '#869ccc', '#4b6191']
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
let inside = false, cutaway = 0, sceneTime = 0, residentId = 0;
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const active = kind => hazard?.kinds.includes(kind);
const pick = list => list[Math.floor(Math.random() * list.length)];

let audio, master, noise, ambience;
let muted = false;

// Safari разрешает запустить звук только после действия игрока.
document.addEventListener('click', e => {
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio || !e.target.closest('button')) return;
  if (!audio) {
    audio = new Audio();
    master = audio.createGain();
    master.gain.value = .55;
    master.connect(audio.destination);
    noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (audio.state !== 'running') audio.resume().catch(() => {});
  if (e.target.closest('#sound')) {
    muted = !muted;
    $('sound').setAttribute('aria-pressed', !muted);
    master.gain.setTargetAtTime(muted ? 0 : .55, audio.currentTime, .008);
  }
  if (!muted) {
    if (e.target.closest('#view')) sound(490, 1800, .18, .24, true);
    sound(540, 330, .07, .12);
  }
}, true);

document.addEventListener('visibilitychange', () => {
  if (!audio) return;
  if (document.hidden) audio.suspend().catch(() => {});
  else audio.resume().catch(() => {});
});

function sound(from, to, duration, level, noisy = false, delay = 0, output = master) {
  if (!audio || muted) return;
  const start = audio.currentTime + delay, end = start + duration;
  const source = noisy ? audio.createBufferSource() : audio.createOscillator();
  const filter = noisy ? audio.createBiquadFilter() : source;
  if (noisy) {
    source.buffer = noise;
    source.loop = true;
    source.connect(filter);
    filter.type = 'bandpass';
    filter.Q.value = 1.2;
  } else source.type = 'triangle';
  filter.frequency.setValueAtTime(from, start);
  filter.frequency.exponentialRampToValueAtTime(to, end);
  const gain = audio.createGain();
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(level, start + Math.min(.09, duration * .06));
  gain.gain.exponentialRampToValueAtTime(.0001, end);
  filter.connect(gain).connect(output);
  if (noisy) source.start(start, start % 2);
  else source.start(start);
  source.stop(end);
}

function construction(f) {
  f.built = performance.now() / 1000;
  sound(210, 62, .2, .34);
  sound(1300, 250, .19, .43, true);
  sound(340, 140, .15, .16, false, .105);
}

function startWeather() {
  if (!audio) return;
  ambience = audio.createGain();
  ambience.connect(master);
  hazard.nextSound = 0;
}

function weatherSounds() {
  if (!ambience || muted || hazard.t < hazard.nextSound) return;
  const t = hazard.t;
  hazard.nextSound = t + .32;
  const rumble = active('quake') || active('slide');
  const rain = active('rain') || active('acid') || active('hail');
  const wind = active('wind') || active('sand') || active('tornado');
  const burning = floors.some(f => f.burning);
  const frequency = rain ? 3600 : active('flood') ? 740 : wind ? 430 + Math.abs(gust) * 540 : 900;
  const level = rain ? .09 : wind || active('flood') ? .21 : .038;
  sound(frequency, frequency * .54, 2, level, true, 0, ambience);
  if (rumble) sound(110 + 40 * Math.sin(t * 7), 55, 1.4, .64, true, 0, ambience);
  if (active('hail') || burning) {
    for (let i = 0; i < 3; i++) {
      const n = Math.sin(i * 83 + t * 31);
      sound((burning ? 2400 : 680) + n * 180, 160, .08, .27, true, i * .1 + .04 * (1 + n), ambience);
    }
  }
}

function stopWeather() {
  if (!ambience) return;
  ambience.gain.setTargetAtTime(0, audio.currentTime, .03);
  ambience = null;
}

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
  return { hp: 100, patience: 100, need: Math.floor(need), look: residentId++ % 5 };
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
  residentId = 0;
  stopWeather();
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
  const budget = houseBudget();
  $('projection').innerHTML = '<h3>Прогноз на событие</h3>' +
    lineItem('Аренда с учётом сезона', signed(budget.income)) +
    lineItem('Содержание и услуги', signed(-budget.expenses)) +
    lineItem('Итого без бонусов', signed(budget.net)) +
    '<p>При нынешнем составе и здоровье жильцов. Урон и штрафы заранее неизвестны.</p>';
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

function solarDiscount() {
  return house.solar ? (climate.summer ? 60 : 40) : 0;
}

// Прогноз и расчёт после события используют одни тарифы. Улучшение чинит проводку.
function floorBudget(f, i, mat = f.mat) {
  const people = f.residents.length;
  const blackout = mat === f.mat && f.blackout;
  const rent = round(f.residents.reduce((sum, r) => sum + mat.rent * healthState(r).rate, 0) * (blackout ? .5 : 1));
  const income = round(rent * (climate.summer ? 1.2 : 1));
  const electricity = blackout ? 0 : round(people * (1 + climate.electricity / 100) * (1 - solarDiscount() / 100));
  const heating = f.gear.heating || mat === materials.smart ? climate.cold * people : 0;
  const lift = i ? 2 : 0;
  const expenses = round(mat.upkeep + electricity + heating + lift);
  return { people, rent, income, upkeep: mat.upkeep, electricity, heating, lift, expenses, net: round(income - expenses) };
}

function houseBudget(payments = floors.map((f, i) => floorBudget(f, i))) {
  const sum = key => round(payments.reduce((total, p) => total + p[key], 0));
  const income = sum('income'), expenses = sum('expenses');
  return { rent: sum('rent'), income, upkeep: sum('upkeep'), electricity: sum('electricity'),
    heating: sum('heating'), lift: sum('lift'), expenses, net: round(income - expenses) };
}

function showResidents(f) {
  const top = f === floors.at(-1);
  const states = [f.flooded ? 'Затопление' : f.wet && 'Сырость', f.scorched && 'Следы пожара',
    f.blackout && 'Нет света · аренда −50%', f.clogged && 'Забита вентиляция', top && f.roof && 'Течёт крыша',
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

function deliveryCost() {
  return round(15 * floors.length * (floors.length - 1) * (1 + climate.build / 100));
}

function buildCost(mat) {
  return round(mat.price * (1 + climate.build / 100) + deliveryCost());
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
  // Базовый ремонт оборудования не дороже замены сломанной детали.
  const shutterRate = Math.min(2, equipment.shutters[1] / 3 * 100 / f.mat.price);
  const acRate = Math.min(5, equipment.ac[1] * 100 / f.mat.price);
  for (const p of f.parts) {
    if (p.shutter === 0) add('Защитные ставни', shutterRate, p, 'shutter');
    if (!p.loose) continue;
    if (p.kind === 'window') add('Окно', 1, p);
    if (p.kind === 'balcony') add('Балкон', 3, p);
    if (p.kind === 'ac') add('Проводка кондиционера', acRate, p);
    if (p.kind === 'dish') add('Спутниковая тарелка', 3, p);
  }
  if (f.hp < f.startHp) {
    const health = f.hp / f.mat.hp;
    const rate = 30 * (f.startHp - f.hp) / f.mat.hp;
    const structure = f.repairs.find(job => job.name === 'Восстановление прочности');
    if (structure) structure.rate += rate;
    else add('Восстановление прочности', rate);
    if (health < .4) add('Часть стены', 8);
    if (top && health < (house.reinforced ? .4 : .7)) f.roof = true;
    if (health < .5) add('Несущая конструкция', 12);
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
  if (!f.repairs.length) return 0;
  return Math.max(.01, round(Math.min(f.mat.price * .7, repairRate(f) * repairUnit(f))));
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
  if (price === cost) return replaceFloor(f.type, cost);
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
  construction(f);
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
    $('hint').textContent = 'Этаж ' + (floors.length + 1) + ' · ' + preview.mat.name + ' · Жители ' + preview.residents.length + '/' + preview.mat.capacity +
      '\nЗа событие без бонусов ' + signed(floorBudget(preview, floors.length).net);
  } else if (f) {
    showResidents(f);
    const cost = repairCost(f);
    $('hint').textContent = 'Этаж ' + (selected + 1) + ' · ' + f.mat.name + ' · Прочность ' + Math.ceil(f.hp) + '/' + f.mat.hp;
    $('repair').textContent = cost ? 'Ремонт · ' + cash(cost) : 'Целый этаж';
    $('repair').disabled = !cost;
    const next = upgrade(f);
    $('earnings').textContent = 'Без бонусов ' + signed(floorBudget(f, selected).net) +
      (next ? ' · После улучшения ' + signed(floorBudget(f, selected, next.mat).net) : '');
    $('upgrade').hidden = !next;
    if (next) {
      const locked = eventCount < next.mat.unlock;
      $('upgradeName').textContent = next.mat.name;
      $('upgradeInfo').textContent = locked ? 'События ' + eventCount + '/' + next.mat.unlock : 'Улучшить · ' + cash(next.cost);
      $('upgrade').disabled = locked || money < next.cost;
    }
  } else {
    const hint = anomaly ? anomalies[anomaly][0] : message || 'Нажми на этаж';
    $('hint').textContent = hint + ' · Прогноз без бонусов ' + signed(houseBudget().net);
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
  const count = floors.length + (preview ? 1 : 0);
  const roof = house.rod || house.solar ? 40 : snow ? snow * 13 + 9 : 25;
  const room = ground - top - (hazard || preview || !population() ? 14 : 68);
  scale = Math.min(2.15, (width - left - 84) / (W + 2 * lean * count * H), room / (count * H + roof));
  scale = Math.max(.05, scale);
  center = Math.max(width / 2, left + 42 + W * scale / 2);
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
  const above = (count * H + roof) * scale + 54;
  Object.assign(add.style, {
    left: center - 79 + 'px', top: ground - above + 'px', width: '158px', height: '44px',
    transformOrigin: '50% ' + above + 'px'
  });
  add.id = 'add';
  add.setAttribute('aria-label', 'Новый этаж');
  add.innerHTML = '<b>+</b> Новый этаж';
}

for (const button of $('view').children) {
  button.onclick = () => {
    inside = button.id === 'inside';
    $('inside').setAttribute('aria-pressed', inside);
    $('outside').setAttribute('aria-pressed', !inside);
    dirty = true;
  };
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
        construction(f);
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
  $('progress').textContent = 'Этаж ' + (floors.length + 1) + ' · Бюджет ' + cash(money) +
    (deliveryCost() ? ' · В цене подъём материалов ' + cash(deliveryCost()) : ' · Подъём материалов бесплатно');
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
      <small>Аренда ${cash(mat.rent)} с человека</small>
      <small>Содержание ${cash(mat.upkeep)} за этаж</small></span>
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
  construction(preview);
  home();
};
function restoreFloor(i, type) {
  const old = floors[i];
  if (!i) tilt = 0;
  if (i === floors.length - 1) snow = 0;
  const bonus = type === old.type ? 20 : 30;
  for (const r of old.residents) r.patience = Math.min(100, r.patience + bonus);
  floors[i] = floor(type, old.residents, old.gear);
  return bonus;
}
function replaceFloor(type, cost) {
  const bonus = restoreFloor(selected, type);
  construction(floors[selected]);
  money = round(money - cost);
  home(floors[selected].residents.length ? 'Терпение жильцов этажа +' + bonus : 'Этаж восстановлен');
}
function totalRepairs() {
  return round(floors.reduce((sum, f) => sum + repairCost(f), 0));
}
$('repairAll').onclick = () => {
  const cost = totalRepairs();
  if (!cost || cost > money || !population()) return;
  for (const [i, f] of floors.entries()) if (repairCost(f)) restoreFloor(i, f.type);
  money = round(money - cost);
  construction(floors.at(-1));
  $('report').close();
  home('Ремонт · ' + signed(-cost));
};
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
  startWeather();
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
  hazard.fine += f.mat.rent * 2;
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
  for (const [i, f] of floors.entries()) {
    assessDamage(f, i === floors.length - 1);
    payments.push(floorBudget(f, i));
    for (const r of f.residents) r.hp = Math.min(100, r.hp + 15);
    if (!payers) continue;
    const chance = moveInChance(f);
    for (let slot = f.residents.length; slot < f.mat.capacity; slot++) {
      if (Math.random() * 100 >= chance) continue;
      f.residents.push(resident(f.type));
      hazard.arrived++;
    }
  }
  recentDeaths = [recentDeaths[1], hazard.deaths];
  return { payments, payers };
}

function finish() {
  const { payments, payers } = settleResidents();
  const fallen = hazard.floorCount - floors.length;
  const damagedCount = floors.filter(damaged).length;
  const intact = floors.length - damagedCount;
  streak = fallen || damagedCount ? 0 : streak + 1;
  const bonuses = [
    ['Без погибших', hazard.deaths ? 0 : 10],
    ['Без выселений', hazard.left ? 0 : 5],
    ['Без урона · ' + intact + ' из ' + hazard.floorCount, Math.round(15 * intact / hazard.floorCount)],
    ['Серия без повреждений · ' + streak, clamp((streak - 1) * 5, 0, 15)],
    ['Комбинированная катастрофа', hazard.kinds.length > 1 && payers ? 20 : 0]
  ];
  const { rent, income, upkeep, electricity, heating, lift, expenses } = houseBudget(payments);
  const percent = bonuses.reduce((sum, [, rate]) => sum + rate, 0);
  const bonus = round(income * percent / 100);
  const solar = solarDiscount();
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
    (climate.summer ? lineItem('Летняя надбавка · 20%', signed(round(income - rent))) : '') +
    lineItem('Бонусы · ' + percent + '%', signed(bonus)) +
    lineItem('Содержание дома', signed(-expenses)) +
    (hazard.fine ? lineItem('Штраф за гибель · 2 платежа за человека', signed(-hazard.fine)) : '') +
    (net < -before ? lineItem('Сверх бюджета не списано', cash(-before - net)) : '');
  $('breakdown').innerHTML =
    '<h3>Платежи до лечения</h3>' +
    payments.map((p, i) => lineItem('Этаж ' + (i + 1) + ' · ' + p.people + ' чел.', cash(p.rent))).join('') +
    '<h3>Бонусы от ' + cash(income) + '</h3>' +
    bonuses.map(([name, rate]) => lineItem(name, rate ? '+' + rate + '%' : '—')).join('') +
    '<h3>Расходы</h3>' +
    lineItem('Обслуживание этажей', cash(upkeep)) +
    lineItem('Электричество' + (climate.electricity ? ' +' + climate.electricity + '%' : '') +
      (solar ? ' · Панели −' + solar + '%' : ''), cash(electricity)) +
    lineItem('Отопление', cash(heating)) +
    lineItem('Лифт · со второго этажа', cash(lift));
  $('newSeason').hidden = !payers || eventCount % 2 !== 0;
  if (!$('newSeason').hidden) {
    nextSeason();
    $('newSeason').textContent = 'Новый сезон · ' + seasonTitle() + (anomaly ? ' — ' + anomalies[anomaly][1] : '');
  }
  // Ремонт оплачивается уже по тарифу наступившего сезона.
  const cost = totalRepairs();
  $('repairs').hidden = !payers || !cost;
  $('repairAll').disabled = money < cost;
  $('repairAll').textContent = 'Починить весь дом · ' + cash(cost);
  $('remainder').textContent = money >= cost ? 'После ремонта останется ' + cash(money - cost) :
    'Не хватает ' + cash(cost - money) + ' · Можно чинить этажи по частям';
  stopWeather();
  hazard = null;
  sound(payers ? 740 : 200, payers ? 1280 : 55, .28, .12);
  home('Итог события · ' + signed(change));
  $('audit').open = false;
  $('report').showModal();
  $('summary').scrollTop = 0;
}

// Координаты в системе дома. Начало на фундаменте, ось Y направлена вниз.
function release(f, i, p) {
  if (hazard.t >= (hazard.nextBreak || 0)) {
    hazard.nextBreak = hazard.t + .1;
    const glass = p.kind === 'window';
    sound(glass ? 5200 : 670, glass ? 1850 : 95, .28, .38, true);
    sound(glass ? 2100 : 180, glass ? 1670 : 60, .12, .09);
  }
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
  sound(440, 63, 1.15, .95, true);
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
    sound(2500, 100, .24, .38, true);
    sound(245, 60, 1.55, .85, true, .1);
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

function shape(color, ...points) {
  ctx.beginPath();
  ctx.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function glow(x, y, radius, color) {
  const halo = ctx.createRadialGradient(x, y, 0, x, y, radius);
  halo.addColorStop(0, color);
  halo.addColorStop(1, color.slice(0, 7) + '00');
  box(x - radius, y - radius, radius * 2, radius * 2, halo);
}

function skyline(w, h, time) {
  const [, horizon, leaves, shade, far, near] = landscapes[season];
  // Башенный кран над соседней стройкой.
  ctx.save();
  ctx.translate(w * .85, h * .49);
  ctx.globalAlpha = .68;
  line(far, 3, -6, h / 2, -6, 0, 0, -38, 6, 0, 6, h / 2);
  line(far, 2, -141, -7, 0, -38, 63, -7);
  for (let y = 0; y < h * .5; y += 14) line(far, 2, -6, y, 6, y + 7, -6, y + 14);
  for (let x = -155; x < 60; x += 12) line(far, 2, x, 0, x + 6, -8, x + 12, 0);
  box(-156, -9, 219, 2, far);
  box(-156, 0, 219, 3, far);
  box(42, 2, 20, 12, far);
  box(-19, -5, 23, 18, far);
  box(-16, 1, 8, 8, horizon);
  const hook = -104 + Math.sin(time * .65) * 4;
  line(far, 1.5, -108, 2, hook, 54, -102, 2);
  box(hook - 4, 51, 8, 8, far);
  line(far, 2, hook, 58, hook, 64, hook + 4, 64, hook + 5, 61);
  ctx.restore();

  for (let row = 0; row < 3; row++) {
    const size = [42, 66, 94][row], color = row === 2 ? near : far;
    ctx.save();
    ctx.globalAlpha = [.38, .68, .87][row];
    for (let i = 0; i < w / size + 1; i++) {
      const x = i * size - 19, seed = i * 43 + row * 73;
      const roof = h - h * (.22 - row * .065 + seed % 97 * .0016);
      box(x, roof, size - 3, h - roof, color);
      box(x, roof, size * .29, h - roof, '#29356033');
      box(x - 1, roof - 2, size, 4, color);
      box(x + 4, roof - 10, 18, 8, color);
      if (i % 3 === 1) {
        box(x + 16, roof - 39, 2, 32, color);
        box(x + 8, roof - 32, 18, 2, color);
      } else if (row && i % 3 === 0) {
        for (const j of [32, 45]) box(x + j, roof - 16, 3, 16, color);
        box(x + 29, roof - 28, 22, 18, color);
        shape(color, x + 26, roof - 28, x + 40, roof - 37, x + 54, roof - 28);
      }
      if (!row) continue;
      for (let a = 7; a < size - 10; a += 14) {
        for (let y = 10; y < h - roof - 16; y += 17) {
          const lit = (a * 3 + y * i + y + seed) % 13 < 3;
          box(x + a, roof + y, 7, 9, lit ? '#ffe4a3' : '#28375c55');
          box(x + a, roof + y, 7, 2, '#fff3d330');
        }
      }
    }
    ctx.restore();
  }

  for (let i = -1; i <= w / 39 + 1; i++) {
    const x = i * 39, r = 18 + i * 17 % 26;
    circle(x, h - 18, r, shade);
    circle(x + 6, h - 25, r * .8, leaves);
    circle(x - 10, h - 18, r * .7, leaves);
    circle(x + 17, h - 9, r * .63, shade);
    circle(x, h, r * .75, shade);
  }
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side < 0 ? 16 : w - 16, h);
    ctx.scale(-side, 1);
    line(ink, 5, 0, 0, 0, -106, 9, -115, 29, -115);
    box(18, -118, 26, 6, ink);
    box(20, -112, 22, 4, '#ffe296');
    glow(31, -108, 31, '#ffdc7f99');
    for (let x = -10; x < w * .5; x += 32) box(x, -21, 3, 22, ink);
    box(-16, -24, w * .5, 4, ink);
    box(-16, -16, w * .5, 2, ink);
    ctx.restore();
  }
}

function background(time) {
  const [skyTop, horizon, leaves, , far, near] = landscapes[season];
  const sky = ctx.createLinearGradient(0, 0, 0, ground);
  sky.addColorStop(0, skyTop);
  sky.addColorStop(.52, season === 2 ? '#f5907d' : season === 3 ? '#a7bced' : '#8cd7ed');
  sky.addColorStop(.77, horizon);
  box(0, 0, width, ground, sky);
  const unit = Math.min(1.5, width / 460, ground / 456);
  ctx.save();
  ctx.scale(unit, unit);
  const w = width / unit, h = ground / unit;
  if (!active('heat') && !active('sand') && !active('drought')) {
    const x = w * .73, y = h * .28;
    glow(x, y, 186, '#ffeb9bde');
    circle(x, y, 58, '#fff7b736');
    circle(x, y, 41, '#ffffdb');
  }
  for (let i = 0; i < w / 105 + 3; i++) {
    const x = (w * .11 + i * 231 + time * (4 + i % 3) + 160) % (w + 320) - 160;
    const y = h * (.26 + (i * 17 % 41) / 100);
    const s = 1.3 - i % 4 * .2;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.globalAlpha = .85;
    for (const [cx, r] of [[-49, 14], [-19, 28], [13, 21], [36, 11]]) {
      circle(cx, -r * .7, r, '#fff9e6');
      circle(cx - 3, -r * .45, r * .94, horizon);
    }
    box(-76, -6, 154, 11, horizon);
    box(-95, 4, 149, 4, '#fff9e6');
    box(-32, 16, 129, 3, '#fff8dfc9');
    box(67, 3, 29, 2, '#fff8dfc9');
    ctx.restore();
  }
  for (let i = 0; i < 5; i++) {
    const bx = (time * 18 + w * .28 + 29 * i) % (w + 80) - 40;
    const by = h * .36 + Math.sin(i * 5 + time) * 7 - i * 9;
    const wing = 4 * Math.sin(time * 6 + i);
    line(near, 2, bx - 7, by + wing, bx - 3, by - 2, bx, by + 1, bx + 3, by - 2, bx + 7, by + wing);
  }
  skyline(w, h, time);
  for (let i = 0; i < 26; i++) {
    const x = (time * 14 + i * 53 + Math.cos(i + time) * 12 + w) % w;
    const y = (time * (15 + i % 6) + i * 157) % h;
    box(x, y, season === 2 ? 6 : 3, 2.7, season === 2 ? leaves : season === 3 ? '#fff' : '#fffbc389');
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
  if (active('quake') || active('slide')) {
    for (let i = 0; i < 28; i++) {
      const t = (time * 1.8 + i * .29) % 1;
      circle(center + (i % 2 ? 1 : -1) * (110 + t * 80 + i % 5 * 10) * scale, ground - t * 36,
        3 + t * 11, '#ffd3a358');
    }
  }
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

function drawPart(p, lit = false) {
  const x = -p.w / 2, y = -p.h / 2;
  const smart = p.type === 'smart';
  if (p.kind === 'window' && (smart || p.type === 'monolith')) {
    box(x, y, p.w, p.h, smart ? '#1b627d' : '#4b8db0', 3);
    box(x + 2, y + 2, p.w - 4, p.h * .55, lit ? '#ffd896' : smart ? '#36b7bc' : '#8ed6ed');
    for (let j = 0; j < 3; j++) {
      const start = x + j * p.w / 3;
      line('#ceffff88', 5, start + 5, y + 29, start + 15, y + 8);
      if (j) box(start - 1.5, y, 3, p.h, ink);
    }
    box(x, -y - 5, p.w, 5, smart ? '#83fff0' : '#ffcc83', 1.5);
  } else if (p.kind === 'window') {
    box(x, y, p.w, p.h, '#fff5db', 2.5);
    const pane = ctx.createLinearGradient(0, y, 0, -y);
    pane.addColorStop(0, lit ? '#ff9b59' : '#3776a8');
    pane.addColorStop(1, lit ? '#ffedaa' : '#84d6ee');
    box(x + 4, y + 4, p.w - 8, p.h - 8, pane, 1.6);
    if (lit) {
      for (const side of [-1, 1]) {
        const a = (x + 4) * side;
        shape('#bc4c49', a, y + 4, a + side * 12, y + 4, a + side * 4, 3, a + side * 7, -y - 4, a, -y - 4);
        box(a, 2, 5 * side, 2, '#fff0b0');
      }
    } else {
      line('#c4efff99', 5, x + 7, y + 23, x + 17, y + 7);
      line('#c4efff99', 3, 5, y + 22, 15, y + 8);
    }
    box(-2, y + 4, 4, p.h - 8, '#fff5db', 1.3);
    box(x + 3, y + 15, p.w - 6, 3, '#fff5db', 1);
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
      const a = n * Math.PI * 2 / 3 + (climate.summer ? sceneTime * 6 : 0);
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
    box(-127, y + 2, 254, 1.4, wood ? '#ffe2a2' : '#ff996a');
    if (wood) {
      for (let n = 0; n < 6; n++) box((n * 67 + row * 53) % 228 - 120, y + 6 + n % 5, 6 + n * 2, 1, '#b16a3b66');
    }
    for (let j = -129 + row % 2 * (wood ? 45 : 14); j < 127; j += wood ? 93 : 28) {
      box(j, y, 2, 14, wood ? '#bf814d' : '#a84a37');
      if (wood) box(j + 5, y + 7, 2, 2, '#a36640');
    }
  }
  if (wood) {
    for (const x of [-129, -52, 29, 120]) {
      box(x - 4, -114, 7, 105, '#713b4144');
      box(x, -118, 9, 113, '#b7653d', 1.6);
      box(x + 6, -113, 2, 104, '#f6b967');
      for (const y of [-104, -17]) circle(x + 4, y, 1.8, ink);
    }
  } else {
    box(-122, -119, 8, 116, '#889eac', 2);
  }
}

// Поза задаётся в координатах стоп. Локально житель смотрит влево.
const outfits = [
  ['#f69d25', '#b24d28', '#ffcc98', '#493044'],
  ['#24bea7', '#166977', '#af6548', '#281f36'],
  ['#e95255', '#a42d51', '#ffe1af', '#a64235'],
  ['#7e7beb', '#4f498c', '#ec9e6d', '#493857'],
  ['#55a9e3', '#245590', '#f7be88', '#ece7d9']
];

function person(r, pose, t) {
  const [shirt, shadow, skin, hair] = outfits[r.look];
  const sit = pose === 'tv' || pose === 'type';
  const walking = pose === 'walk';
  const duck = pose === 'duck';
  const cold = pose === 'cold';
  const panic = pose === 'panic';
  const beat = Math.sin(t * (walking ? 15 : cold ? 24 : 3.2));
  const hip = (sit ? -16 : duck ? -9 : -21) - (walking ? Math.abs(beat) * 3 : 0);
  const shoulder = hip + (duck ? -9 : -15) + beat;
  const lean = duck ? -5 : walking ? -4 : cold ? beat * 1.8 : 0;
  ctx.save();
  ctx.lineJoin = ctx.lineCap = 'round';
  for (const side of [-1, 1]) {
    const foot = sit || duck ? -10 + 3 * side : side * (walking ? beat * 10 : 5);
    const knee = sit || duck ? foot - 3 : foot * .55 - 2;
    const leg = [side * 3, hip, knee, sit ? hip + 1 : hip * .59, foot, -3];
    line(ink, 7, ...leg);
    line(side === 1 ? '#455478' : '#343754', 3.5, ...leg);
    line(ink, 5, foot, -2, foot - 4, -2);
    line('#fff0cb', 1.4, foot + 1, -1, foot - 5, -1);
  }
  line(ink, 16, 0, hip - 2, lean, shoulder + 1);
  line(shirt, 12, 0, hip - 2, lean, shoulder + 1);
  line(shadow, 4, 4, hip - 1, lean + 4, shoulder + 2);
  line('#ffe9b6', 2, lean - 4, shoulder + 5, lean + 2, shoulder + 5);
  // Голова, причёска и мимика.
  ctx.save();
  ctx.translate(lean - 1, shoulder - 11);
  ctx.rotate(cold ? -.16 : pose === 'tv' ? .13 : -.065 + beat * .035);
  if (r.look === 1 || r.look === 2) {
    circle(8, r.look === 1 ? -7 : 4, 6, ink);
    circle(8, r.look === 1 ? -7 : 4, 4.5, hair);
  }
  circle(0, -1, 10.5, ink);
  circle(0, -1, 9, hair);
  box(-9, -3, 14, 11, skin, 1.7);
  box(-9, -4, 13, 5, skin);
  circle(4, 3, 2.8, skin);
  shape(hair, -9, -4, -7, -7, 7, -6, 6, 1, 3, 2, 0, -4, -5, -2, -4, -5);
  if (r.look === 0) {
    shape(hair, -8, -5, -10, -11, -3, -9, -1, -14, 4, -8, 8, -9, 6, -5);
    line('#8d5351', 1.5, -6, -7, -3, -7);
  }
  if (r.look === 3) {
    line(ink, 5, -11, -5, 6, -5);
    line(shirt, 2, -11, -5, 6, -5);
  }
  if (r.look === 4) {
    box(-9, -3, 8, 6, '#acc7d7', 1.5);
    line(ink, 1, -1, -1, 4, -1);
  }
  if (r.hp < 76) line('#fffbea', 3, -8, -5, 7, -2);
  if (pose === 'sleep' || t % 3.7 < .13 || duck) line(ink, 1.5, -7, 1, -4, 1);
  else box(-6, -1, 2.2, 3.6, ink);
  box(-3, 3, 3, 1.7, '#ec7a65');
  if (panic || cold || walking) circle(-7, 5, 1.5, ink);
  ctx.restore();

  let x = -6, y = hip + 1;
  if (pose === 'tv') {
    x = -17; y = shoulder + 6 + beat * 2;
    line(ink, 4, x - 5, y - 3, x + 3, y);
    circle(x - 5, y - 4, 1, '#ff7153');
  } else if (pose === 'type') {
    x = -19 + beat; y = -29 + 1.3 * Math.sin(t * 15);
  } else if (pose === 'cook') {
    x = -19 + beat * 4; y = -43 + Math.cos(t * 3.2) * 2;
    line(ink, 2.6, x + 1, y - 3, -31 + beat * 4, -33);
  } else if (pose === 'water') {
    x = -15; y = shoulder + 2 + beat * 2;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-.25 + .24 * beat);
    line(ink, 5, -8, 6, -17, -1);
    line('#63c7df', 2, -8, 6, -17, -1);
    box(-12, 0, 13, 10, '#63c7df', 1.8);
    if (beat < .4) {
      for (let j = 0; j < 3; j++) circle(-17 + j, (t * 42 + j * 5) % 14, 1.3, '#c6ffff');
    }
    ctx.restore();
  } else if (pose === 'fight') {
    x = -12; y = -34 + beat * 3;
    box(-14, -30, 9, 18, '#fb5136', 2);
    box(-13, -24, 7, 5, '#fff3b7');
    line(ink, 4, -10, -27, -12, y, -20, y);
    for (let n = 0; n < 9; n++) {
      const k = (t * 2.5 + n * .13) % 1;
      circle(-21 - k * 36, y + k * k * 18 + Math.sin(n * 8) * k * 7, 1.6 + k * 3, '#c4f6ffcf');
    }
  } else if (duck || panic || pose === 'hot') {
    x = duck ? 1 : -8; y = shoulder - 17 + beat;
    if (pose === 'hot') circle(8, shoulder - 11 + t * 11 % 12, 1.8, '#b7f4ff');
  } else if (cold) {
    x = -8; y = shoulder + 1;
  } else if (walking) x = 9 * beat;
  const elbow = panic || duck || pose === 'hot' ? 10 : walking ? x - 2 : x * .38;
  const arm = [lean + 3, shoulder + 3, elbow, shoulder + (duck || panic ? -4 : 10), x, y];
  line(ink, 7, ...arm);
  line(shadow, 4.2, ...arm);
  circle(x, y, 2.6, skin);
  ctx.restore();
}

function plant(x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  for (let i = -2; i < 3; i++) {
    const h = 30 - Math.abs(i * 6);
    line('#285249', 2, 0, -7, i * 5, -h);
    shape(i % 2 ? '#36a477' : '#86cb59', 0, -10, i * 5 - 4, -h + 4, i * 7, -h - 3, i * 5 + 4, -h + 3);
  }
  box(-7, -10, 14, 10, '#c26045', 1.8);
  box(-9, -12, 18, 4, '#ffa963', 1.5);
  ctx.restore();
}

const activities = ['tv', 'cook', 'water', 'type', 'sleep'];
const interiors = [
  ['#ffd087', '#ad5843', '#804537'], ['#9de2cb', '#428790', '#28546d'],
  ['#f5ac99', '#b65868', '#713c55'], ['#9dbceb', '#5a6bab', '#393c73'],
  ['#c7ace5', '#865d9f', '#523b70']
];

function room(action, powered, t) {
  const [wall, trim, dark] = interiors[activities.indexOf(action)];
  box(-50, -96, 100, 91, wall);
  for (let x = -46; x < 50; x += 8) box(x, -96, 2, 60, '#fff3d941');
  box(-50, -36, 100, 27, trim);
  box(-50, -38, 100, 4, dark);
  box(-50, -12, 100, 4, dark);
  // Окно с занавесками и светом на стене.
  box(6, -84, 34, 39, dark, 2);
  box(9, -81, 28, 33, '#78b6db');
  box(9, -64, 28, 16, '#ffd4ad');
  box(13, -60, 6, 12, '#9385ae');
  box(26, -57, 8, 9, '#776f9e');
  box(21, -81, 3, 33, '#fff3d3');
  box(9, -70, 28, 3, '#fff3d3');
  for (const x of [3, 35]) {
    shape(trim, x, -84, x + 10, -84, x + 5, -63, x + 8, -44, x, -44);
    box(x, -63, 6, 2, '#fff0bd');
  }
  box(1, -87, 44, 4, dark);
  shape('#fff2bb33', 9, -46, 37, -46, 12, -9, -27, -9);
  box(-44, 0, 87, 6, trim);
  box(-41, 2, 81, 1, wall);
  if (action === 'cook') {
    for (let x = -44; x < -5; x += 21) {
      box(x, -84, 20, 23, '#fff3c9', 1.8);
      box(x + 2, -66, 16, 4, '#dfab77');
      circle(x + 14, -69, 1.5, dark);
    }
    box(-44, -30, 40, 30, '#ffefc2', 2);
    box(-40, -20, 31, 16, dark, 1.5);
    for (let x = -38; x < -5; x += 8) circle(x, -25, 2, dark);
    line(ink, 3, -37, -37, -5, -37);
    box(-33, -40, 23, 10, '#f26941', 1.8);
    box(-30, -39, 15, 2, '#ffce88');
    if (powered) for (let j = 0; j < 3; j++) {
      const k = (t + j / 3) % 1;
      circle(-26 + j * 5 + Math.sin(k * 6) * 2, -42 - k * 15, 1 + k * 2.4, '#fffbebe0');
    }
  } else {
    box(-43, -83, 27, 21, '#fff0c1', 1.6);
    box(-40, -80, 21, 15, trim);
    circle(-34, -76, 3, '#ffd66e');
    shape(dark, -40, -65, -28, -75, -19, -65);
    if (action === 'water') {
      box(-44, -45, 37, 4, dark);
      plant(-35, -45, .57);
      plant(-21, -45, .43);
      plant(-27, 0, .95);
      plant(-9, 0, .6);
      plant(39, 0, 1.25);
    } else if (action === 'sleep') {
      box(-43, -18, 83, 18, dark, 2);
      box(-42, -24, 80, 12, '#ffe3b4', 2);
      box(12, -30, 25, 7, '#fffbe6', 1.6);
      box(37, -38, 6, 38, trim, 2);
    } else {
      const tv = action === 'tv';
      const y = tv ? -19 : -27;
      for (const x of [-40, -9]) box(x, y, 4, -y, dark, 1);
      box(-44, y - 2, 44, 5, '#ffc281', 1.7);
      box(-30, y - 10, 5, 9, ink);
      box(-43, y - 32, 31, 27, '#505576', 2);
      box(-40, y - 29, 24, 20, !powered ? ink : tv ? '#45e4ed' : '#272e55');
      if (powered) {
        if (tv) {
          shape('#2175ab', -40, -9 + y, -26, -24 + y, -16, -9 + y);
          circle(-29 + Math.sin(t * 3) * 6, y - 22, 4, '#fff083');
        } else {
          for (let j = 0; j < 4; j++) box(-38, y - 26 + j * 4, 6 + (j * 7 + Math.floor(t * 5)) % 13, 1.8, j % 2 ? '#fbd679' : '#60f5dc');
        }
        glow(-24, y - 19, 34, '#79faff66');
      }
      box(1, -18, 33, 17, trim, 2);
      box(23, -35, 13, 34, trim, 2);
      box(0, -18, 25, 5, wall, 1.6);
    }
  }

  line(dark, 2, -4, -98, -4, -83);
  shape(dark, -15, -77, -9, -86, 1, -86, 7, -77);
  if (powered) {
    circle(-4, -77, 3, '#fffbe8');
    glow(-4, -75, 38, '#ffdf76c9');
    shape('#fff4ab38', -13, -77, 5, -77, 27, -17, -39, -17);
  }
}

function interior(f, i, time) {
  const count = f.residents.length;
  const level = levels.indexOf(f.type);
  const first = (i * 2 + level) % activities.length;
  const powered = !f.blackout && count > 0;
  box(-129, -115, 258, 107, '#473654');
  box(-125, -26, 250, 18, level < 2 ? '#c88057' : '#dfba99');
  for (let x = -115; x < 125; x += 16) box(x, -25, 2, 17, '#77385241');
  for (const side of [-1, 1]) {
    const action = activities[(first + (side === 1 ? 1 : 0)) % 5];
    ctx.save();
    ctx.translate(75 * side, -16);
    ctx.scale(-side, 1);
    room(action, powered, time);
    ctx.restore();
    box(25 * side - 3, -114, 6, 105, f.mat.color, 1.8);
  }
  box(-21, -112, 42, 87, '#a56956');
  box(-16, -69, 32, 44, '#72434c', 2);
  box(-13, -65, 26, 36, '#915154');
  circle(8, -47, 2.4, '#ffd871');
  circle(0, -88, 14, ink);
  circle(0, -88, 12, '#ffeab5');
  line(ink, 2, -6, -91, 0, -88, 3, -96);
  line('#c95552', 1.2, 0, -88, 9 * Math.sin(time), -88 - 9 * Math.cos(time));
  if (f.gear.heating) {
    for (let j = -16; j <= 16; j += 8) box(j - 3, -39, 6, 19, '#ffa054', 1.3);
    glow(0, -28, 26, '#ffb859ba');
  }
  box(-127, -114, 254, 7, '#211c393d');
  if (!powered) box(-127, -114, 254, 106, '#17234755');
  if (f.burning) glow(0, -22, 105, '#ff7627c7');

  const water = (hazard?.water || 0) - i;
  const danger = hazard && !active('breeze');
  for (const [j, r] of f.residents.entries()) {
    const t = time + i * 1.3 + j * 2.1 + r.look * .63;
    let x = [-62, 62, 0, -106, 106, -31, 31][j];
    let y = j < 2 ? -16 : -11;
    let size = j < 2 ? 1 : .86;
    let face = x > 0 ? -1 : 1;
    let pose = j < 2 ? activities[(first + j) % 5] : 'idle';
    if (count > 7) {
      // На густонаселённых этажах оставляем место каждому.
      x = (j - (count - 1) / 2) * 233 / count;
      size = Math.min(.86, 8.5 / count);
      face = j % 2 ? -1 : 1;
      pose = 'idle';
    }
    if (danger) {
      const roomX = x;
      if (water > .03) {
        pose = 'walk';
        face = x > 0 ? 1 : -1;
        x *= .8 + .1 * Math.sin(t * 3);
        y -= Math.min(42, water * 95) + 3 * Math.sin(t * 5);
      } else if (f.burning) {
        pose = j < 2 ? 'fight' : 'panic';
        face = x > 0 ? 1 : -1;
      } else if (active('quake') || active('slide')) {
        pose = 'duck';
      } else if (active('frost') || active('snow')) {
        pose = 'cold';
        x *= count <= 4 ? .45 : .9;
      } else if (active('heat') || active('drought')) {
        pose = cooling(f) ? 'idle' : 'hot';
      } else if (active('wind') || active('hail') || active('sand') || active('tornado') || f.blackout || hazard.flash > hazard.t) {
        pose = 'panic';
        x *= count <= 4 ? .62 : .9;
      }
      if (roomX !== x && hazard.t < .65) {
        x = roomX + (x - roomX) * hazard.t / .65;
        pose = 'walk';
        face = roomX > 0 ? 1 : -1;
      }
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(face * size, size);
    if (pose === 'sleep') {
      ctx.translate(-33, -32);
      ctx.rotate(Math.PI / 2);
    }
    person(r, pose, t);
    ctx.restore();
    if (pose === 'sleep') {
      ctx.save();
      ctx.translate(x - 13 * face, y);
      ctx.scale(face, 1);
      box(-41, -42, 51, 30, '#796aaf', 2);
      box(3, -42, 8, 30, '#efe2fc', 1.6);
      for (let n = 0; n < 3; n++) {
        const a = (t * .55 + n / 3) % 1;
        const b = -47 - a * 25;
        line('#fffde5', 1.6, 21, b, 26, b, 21, b + 5, 26, b + 5);
      }
      ctx.restore();
    }
  }
  if (f.wet && (active('rain') || active('acid'))) {
    for (let j = 0; j < 9; j++) {
      const y = -112 + (time * 150 + j * 74) % 91;
      box(-112 + j * 27, y, 1.6, 6, '#beefffca');
    }
  }
}

function drawFire(f) {
  const time = hazard.t, size = Math.min(1, f.burning) * (1 - .5 * cutaway);
  for (let j = 0; j < 19; j++) {
    const k = (time * .83 + j * .23) % 1;
    const x = (j * 83 % 220) - 110 + k * gust * 42;
    box(x, -25 - k * 83, 2, 5, j % 3 ? '#ff8b38' : '#ffe97c');
  }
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

function exterior(f, i, time) {
  facade(f);
  shape('#6736522e', -128, -114, 95, -114, 28, -8, -128, -8);
  box(-129, -114, 258, 8, '#24344844');
  const occupied = f.residents.length > 0;
  for (const p of f.parts) {
    if (p.kind === 'window') {
      box(p.x - p.w / 2 - 3, p.y - p.h / 2 + 5, p.w + 3, p.h + 3, '#4d344c55');
      box(p.x - p.w / 2, p.y - p.h / 2, p.w, p.h, '#344758', 2);
    }
    if (p.kind === 'ac') line(ink, 3, p.x - 15, p.y - 20, p.x - 15, p.y, p.x, p.y);
    if (p.loose) continue;
    ctx.save();
    ctx.translate(p.x + p.dx, p.y);
    ctx.rotate(p.dx * .014);
    if (p.kind === 'balcony' && occupied && !hazard && !f.parts[1].loose) {
      const t = (time + i * 5) % 16;
      if (t < 10) {
        ctx.save();
        ctx.translate(-10 + 20 * Math.sin(t * .31), p.h / 2 - 8);
        ctx.scale(t < 5 ? -.93 : .93, .93);
        person(f.residents[0], 'idle', time);
        ctx.restore();
      }
    }
    drawPart(p, occupied && !f.blackout && p !== f.parts[i % 2 ? 0 : 2]);
    if (p.shutter) drawShutter(p);
    if (p.kind === 'window' && p.strength < p.initialStrength * .45 && !(p.shutter && hazard?.shutters)) {
      line('#efffff', 1.6, -16, -12, -9, -5, -12, 4, -5, 9);
      line('#efffff', 1.2, -9, -5, -2, -7, 5, -11);
    }
    if (occupied && p.kind === 'balcony' && f.type !== 'smart') {
      plant(-p.w / 2 + 11, -p.h / 2 + 9, .74);
      box(-p.w / 2, -p.h / 2 + 1, 23, 9, '#e5734f', 1.8);
      for (let j = 0; j < 3; j++) circle(-p.w / 2 + 5 + j * 6, -p.h / 2 - 7 + j % 2 * 3, 2.7, '#ffe168');
    }
    ctx.restore();
  }
  if (f.type === 'wood' && occupied && !f.gear.ac) {
    line(ink, 1.7, 34, -45, 70, -40, 124, -46);
    for (let j = 0; j < 4; j++) {
      ctx.save();
      ctx.translate(42 + j * 19, -43 + (j === 1 ? 3 : 1));
      ctx.rotate(Math.sin(time * 2.4 + j) * .09 - gust * .43);
      box(0, 0, 13, j % 2 ? 17 : 23, ['#ef5760', '#fff5cb', '#4b98b7', '#ffe8c9'][j], 1.5);
      box(1, 12, 11, 2, j % 2 ? '#fbb661' : '#fff3d4');
      box(2, -3, 3, 6, ink);
      ctx.restore();
    }
  }
  if (f.gear.heating) {
    const x = f.type === 'panel' && f.gear.ac ? -53 : -123;
    line(ink, 7, x, -11, x, -33, x + 12, -33, x + 12, -11);
    line('#ff9144', 3, x, -11, x, -33, x + 12, -33, x + 12, -11);
  }
}

function drawFloor(f, i) {
  ctx.save();
  ctx.translate(f.x, -i * H);
  ctx.transform(1, 0, -(f.strain || 0) / H * .65, 1, 0, 0);
  ctx.translate(-(f.strain || 0) * .65, 0);
  box(-130, -124, W, H, f.mat.color, 3);
  if (cutaway < 1) exterior(f, i, sceneTime);
  if (cutaway > 0) {
    ctx.save();
    const edge = -130 + W * cutaway;
    ctx.beginPath();
    ctx.rect(-129, -115, W * cutaway, 108);
    ctx.clip();
    interior(f, i, sceneTime);
    ctx.restore();
    if (cutaway < 1) box(edge, -114, 3, 106, '#fff3ae');
  }
  box(-134, -124, 268, 10, '#45617c', 3);
  box(-133, -123, 266, 3, '#90bfd1');
  box(-130, -8, 260, 8, '#364962', 2.5);
  box(-129, -7, 258, 2, '#8294a0');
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
    if (!house.solar && !snow && !f.roof) {
      box(-116, -143, 21, 18, '#b9684b', 2.5);
      box(-119, -147, 27, 6, '#53667e', 2);
      box(-115, -135, 19, 2, '#ffc981');
      if (f.residents.length && !f.burning) {
        for (let j = 0; j < 6; j++) {
          const k = (sceneTime * .39 + j / 6) % 1;
          ctx.save();
          ctx.globalAlpha *= .54 * (1 - k);
          circle(-105 + Math.sin(k * 8) * 5 + k * (18 + gust * 60), -150 - k * 58, 4 + k * 11, '#fff9ee');
          ctx.restore();
        }
      }
    }
    if (active('rain') || active('hail') || active('acid')) {
      for (let j = 0; j < 24; j++) {
        const k = (sceneTime * 4 + j * .29) % 1;
        const x = (j * 73 % 245) - 123 + 6 * k;
        const y = -126 - k * (1 - k) * (active('hail') ? 68 : 29);
        circle(x, y, 2 - k, active('acid') ? '#dcff6c' : '#ebffff');
      }
    }
  }
  if (f.burning) drawFire(f);
  const age = sceneTime - f.built;
  if (age >= 0 && age < .62) {
    const k = age / .62;
    ctx.globalAlpha *= 1 - k;
    for (let j = 0; j < 20; j++) {
      const x = (j * 67 % 254 - 127) * (1 + k * .2);
      const y = -13 - k * (1 - k) * (40 + j % 5 * 60);
      line('#fff2ac', 3, x - 4, y, x + 4, y);
      line('#fff2ac', 3, x, y - 4, x, y + 4);
    }
  }
  ctx.restore();
  if (H * scale < 25) return;
  const x = f.x - W / 2 - 22 / scale;
  ctx.save();
  ctx.translate(x, -(i + .5) * H);
  ctx.scale(1 / scale, 1 / scale);
  ctx.font = 'bold 15px Arial';
  ctx.textAlign = 'center';
  box(-16, -16, 34, 30, ink);
  ctx.fillStyle = '#fff6db';
  ctx.fillText(String(i + 1).padStart(2, '0'), 1, 0);
  box(-14, 6, 30, 6, ink);
  box(-13, 7, 28 * health, 4, health > .6 ? '#6fe097' : health > .3 ? '#ffb55a' : '#ff6954');
  ctx.restore();
}

function draw(time) {
  sceneTime = reducedMotion.matches && !hazard ? 0 : time;
  background(sceneTime);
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
    weatherSounds();
    foreground(time);
    $('timer').textContent = Math.ceil(hazard.duration - hazard.t) + ' с';
    $('bar').style.width = (100 - 100 * hazard.t / hazard.duration) + '%';
    $('hint').textContent = 'Оторвано деталей ' + hazard.broken + ' · Ранены ' + hazard.injured.size + ' · Погибли ' + hazard.deaths;
  }
}

let previous = 0, accumulator = 0, lastDraw = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const delta = Math.min(.1, (now - previous) / 1000);
  previous = now;
  const target = inside ? 1 : 0;
  cutaway = reducedMotion.matches ? target : cutaway + clamp(target - cutaway, -delta * 4, delta * 4);
  const moving = hazard || debris.length || floors.some(f => Math.abs(f.v) + Math.abs(f.x) > .01);
  if (moving) {
    accumulator += delta;
    while (accumulator >= step) {
      simulate();
      accumulator -= step;
    }
  } else {
    accumulator = 0;
    // В покое физика спит, для быта и облаков достаточно 24 кадров/с.
    if (!dirty && cutaway === target && (reducedMotion.matches || now - lastDraw < 40)) return;
  }
  draw(now / 1000);
  lastDraw = now;
  dirty = false;
}

window.addEventListener('resize', layout);
restart();
requestAnimationFrame(frame);
