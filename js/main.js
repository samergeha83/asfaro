import { touch, wheel, setupTouch } from './touch.js';
import * as THREE from 'three';
import { TRACKS } from './tracks.js';
import { buildTrack, Race, DRIVERS } from './sim.js';
import { makeCarMesh, poseCar, dropCarMesh, lift } from './car.js';
import { buildCity } from './city.js';
import { THEMES } from './themes.js';
import { CARS, COLORS, carById, pickRivals, PLACE_POINTS } from './cars.js';
import { Career, drawWeather, weatherText, TOP } from './career.js';
import { LAND, MAP_W, MAP_H, pin } from './worldmap.js';
import { detail, removeDetail } from './detail.js';
import { Effects } from './fx.js';
import { Post } from './post.js';
import { Rain } from './rain.js';
import { wet } from './wet.js';
import { shine, updateShine } from './shine.js';
import { mood } from './night.js';
import { Showroom } from './showroom.js';
import { Sound } from './audio.js';
import { film, playIntro } from './intro.js';
import { ACTIONS, Controls } from './controls.js';
import { PACKS, SHOW } from './credits.js';

const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const store = { get(k, d) { try { return localStorage.getItem('car-racing.' + k) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('car-racing.' + k, v); } catch { /* private window */ } } };
const fmt = (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`, ord = (n) => n + (['', 'st', 'nd', 'rd'][n] || 'th');
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k.startsWith('aria-') || k === 'style' ? e.setAttribute(k, v) : (e[k] = v); e.append(...kids); return e; };
const CITY = Object.keys(TRACKS), hex = (c) => '#' + c.toString(16).padStart(6, '0'), photo = (id) => `img/${id}.jpg`;
const career = new Career(store, CITY);

const renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.15;
let ratio = Math.min(devicePixelRatio || 1, 1.5);
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(62, 1, 0.3, 5000);
renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false; // sun shadows are drawn once per city
let T, world, city = null, weather, meshes = [];
const fx = new Effects(scene), sound = new Sound();
const beam = new THREE.SpotLight(0xffeed6, 90, 95, 0.36, 1, 1.15); scene.add(beam, beam.target); // your headlights
const rain = new Rain(scene), post = new Post(renderer, scene, camera, DRIVERS.length + 1);
function resize() { const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); post.resize(w * ratio, h * ratio); }
addEventListener('resize', resize); resize();

let mode = 'menu', race, camMode = +store.get('camera', 0) || 0, time = 0, acc = 0, shake = 0, wrong = 0, msgT = 0, endT = 0, gear = 1, resetCool = 0;
sound.setMuted(store.get('muted', '0') === '1');
// motion blur: on unless you switched it off, or your computer asks for less motion
post.motion = store.get('motion', matchMedia('(prefers-reduced-motion: reduce)').matches ? '0' : '1') === '1';
function motion(flip) { if (flip) { post.motion = !post.motion; store.set('motion', +post.motion); } document.querySelectorAll('.mblur').forEach((b) => { b.textContent = `Motion blur ${post.motion ? 'on' : 'off'}`; b.setAttribute('aria-pressed', post.motion); }); }
document.querySelectorAll('.mblur').forEach((b) => b.addEventListener('click', () => motion(true))); motion(false);
const cam = { p: new THREE.Vector3(), l: new THREE.Vector3(), h: 0, fov: 62, snap: true };
const prev = [];

// ---------- input ----------
const VIEWS = ['Near', 'Far', 'Bonnet', 'Bumper', 'High'];
const keys = new Set(), controls = new Controls(store), HOLD = ['up', 'down', 'left', 'right', 'nitro', 'hand'];
const ACT = { // what the other buttons do, from the keyboard or from the phone buttons
  camera() { camMode = (camMode + 1) % VIEWS.length; store.set('camera', camMode); cam.snap = true; pad.view(VIEWS[camMode]); if (mode === 'race') say('Camera: ' + VIEWS[camMode], 'note', 0.9); },
  sound() { mute(); if (mode === 'race') say(sound.muted ? 'Sound off' : 'Sound on', 'note', 0.9); },
  blur() { motion(true); if (mode === 'race') say(`Motion blur ${post.motion ? 'on' : 'off'}`, '', 1); },
  pause() { if (mode === 'race') pause(true); else if (mode === 'pause' && screen === 'pause') pause(false); },
  reset() { if (mode === 'race' && race.phase === 'race' && time > resetCool) { race.reset(); cam.snap = true; resetCool = time + 2; } },
};
let asking = null; // the key you are changing in Settings
addEventListener('keydown', (e) => { if (!asking) return; e.preventDefault(); e.stopImmediatePropagation(); if (e.repeat) return; const { a, slot } = asking;
  if (e.code === 'Escape') { asking = null; return drawKeys(`${ACTIONS.find((x) => x[0] === a)[1]} was not changed.`); }
  const r = controls.set(a, slot, e.code, e.key); if (!r) return drawKeys(`${e.key} cannot be used. Press another key.`);
  asking = null; const title = (k) => ACTIONS.find((x) => x[0] === k)[1]; drawKeys(`${title(a)} is now ${controls.name(e.code)}.${r.other ? ` ${title(r.other)} uses ${controls.text(r.other)}.` : ''}`); $('keys').querySelector(`[data-a=${a}][data-s="${slot}"]`)?.focus(); hints(); }, true);
addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT') { if (e.code === 'Escape') e.target.blur(); return; }
  const act = controls.action(e.code), button = e.target.tagName === 'BUTTON' && ['Space', 'Enter'].includes(e.code);
  if (HOLD.includes(act)) { keys.add(act); if (mode === 'race' || e.code.startsWith('Arrow')) e.preventDefault(); }
  if (screen === 'shop' && /^(Arrow(Left|Right)|Key[AD])$/.test(e.code)) step(/Right|D$/.test(e.code) ? 1 : -1); // hold the key to walk on
  if (screen === 'menu' && !introOn && /^Arrow(Left|Right)$/.test(e.code)) { const i = tabs.indexOf(document.activeElement); tabs[i < 0 ? 0 : (i + (e.code === 'ArrowRight' ? 1 : 3)) % 4].focus(); sound.tick(); }
  if (e.repeat) return;
  if (e.code === 'Escape') { if (['settings', 'bank'].includes(screen)) return back(); if (['wmap', 'shop', 'tour', 'credits'].includes(screen)) return toMenu(); return ACT.pause(); }
  if (ACT[act] && !(button && mode !== 'race') && (mode === 'race' || act !== 'camera')) { if (mode === 'race') e.preventDefault(); ACT[act](); return; }
  if (e.code === 'Enter' && !['BUTTON', 'INPUT'].includes(e.target.tagName)) { if (mode === 'pause' && screen === 'pause') pause(false); else if (mode === 'results') $('again').click(); }
});
addEventListener('keyup', (e) => { const a = controls.action(e.code); if (HOLD.includes(a)) keys.delete(a); });
addEventListener('blur', () => { keys.clear(); if (mode === 'race' && !race.player.finish) pause(true); });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'race' && !race.player.finish) pause(true); });
const pad = setupTouch(keys, (name) => ACT[name](), store);
pad.view(VIEWS[camMode]);
const input = () => ({ steer: wheel.v || keys.has('right') - keys.has('left'), throttle: +(keys.has('up') || touch && !keys.has('down') && (keys.has('nitro') || keys.has('hand'))), // on a phone, drift and nitro keep the gas on, so one thumb is enough
  brake: +keys.has('down'), hand: keys.has('hand'), nitro: keys.has('nitro') });
function sounds() { document.querySelectorAll('.snd').forEach((b) => { b.textContent = sound.muted ? 'Sound off' : 'Sound on'; b.setAttribute('aria-pressed', !sound.muted); }); }
function mute() { sound.setMuted(!sound.muted); store.set('muted', +sound.muted); sounds(); }

// ---------- circuits ----------
const wait = () => new Promise((f) => { let done = false; const go = () => { if (!done) { done = true; f(); } }; requestAnimationFrame(() => setTimeout(go, 0)); setTimeout(go, 120); }); // let the browser show the loading picture first
let loading = false, introOn = true;
function light(w) { post.weather(w.night, w.rain); renderer.toneMappingExposure = w.night ? 1.35 : w.rain ? 1.05 : 0.92; }
async function loadCity(id, w, quiet = false) {
  if (city === id && w.night === weather.night && w.rain === weather.rain) { weather = w; return; }
  loading = true; $('card').hidden = quiet; $('cardPic').src = photo(id); $('cardName').textContent = TRACKS[id].name; $('cardInfo').textContent = `${TRACKS[id].country}. ${weatherText(w)}.`; await wait();
  const old = world; if (old) scene.remove(old.root); city = id; weather = w; T = buildTrack(TRACKS[id]); world = buildCity(scene, renderer, T, id, w);
  light(w); rain.mesh.visible = w.rain; fx.wet = w.rain; fx.bright = w.night ? 1 : w.rain ? 1.35 : 2.6; beam.intensity = w.night ? 150 : w.rain ? 18 : 0; renderer.shadowMap.needsUpdate = true;
  drawMap(); old?.dispose(); prev.length = 0; loading = false; $('card').hidden = true; last = performance.now(); warm = frames = slow = 0;
}
// ---------- screens ----------
let screen = 'menu', event = { type: 'single', city: 'dubai' };
function show(id) { screen = id; for (const s of ['signup', 'menu', 'credits', 'wmap', 'shop', 'tour', 'pause', 'settings', 'bank', 'results']) $(s).hidden = s !== id; $('hud').hidden = !(id === null || id === 'pause'); $('purse').hidden = !['menu', 'wmap', 'shop', 'tour', 'bank', 'results'].includes(id); $('gearb').hidden = id !== null; purse(); const b = id && $(id)?.querySelector('.go:not([disabled])'); if (b) b.focus({ preventScroll: true }); }
function purse() { if (career.p) $('purse').replaceChildren(el('span', { textContent: career.p.name }), el('b', { textContent: `${career.p.points} points` })); }
function setCars(playerCar, rivals) { // seven rivals in cars close to yours, then you
  const want = [...DRIVERS.map((d, i) => [d.color, rivals[i].style]), [playerCar.color, playerCar.style]];
  want.forEach(([c, s], i) => { if (meshes[i]?.userData.key === c + s) return; if (meshes[i]) dropCarMesh(meshes[i]); const m = makeCarMesh(c, s); m.userData.key = c + s; m.traverse((o) => { if (o.isMesh) o.receiveShadow = true; }); meshes[i] = m; scene.add(m); }); }
let rivals = pickRivals('starter', DRIVERS.length);
function newRace(grid = 8) { const car = career.car; setCars(car, rivals); race = new Race(T, { playerColor: car.color, playerSpec: car.spec, rivals, grid, name: career.p?.name || 'You' }); prev.length = 0; fx.clear(); acc = 0; wrong = 0; shake = 0; $('msg').className = ''; $('lights').className = ''; }
function start() { sound.start(); newRace(event.type === 'tour' ? career.challenge.grid : 8); mode = 'race'; endT = 0; cam.snap = true; show(null); document.activeElement?.blur?.(); }
async function go(type, id) { // a new race: new weather and new rivals
  if (loading) return; if (type === 'tour') { if (!career.challenge) career.newChallenge(); id = career.nextCity; } sound.start(); event = { type, city: id }; rivals = pickRivals(career.p.car, DRIVERS.length); mode = 'load'; show('none'); await loadCity(id, drawWeather()); start(); }
function idle() { newRace(); race.phase = 'race'; race.player.finish = 0.01; mode = 'menu'; cam.snap = true; }
function toMenu() { if (loading) return; leaveShop(); idle(); if (!career.p) { show('signup'); $('pname').focus(); return; }
  const c = career.challenge; $('tourline').textContent = c ? `Next: ${TRACKS[career.nextCity].name}, city ${c.stage + 1} of ${c.order.length}` : 'Thirteen cities, random order'; show('menu'); }
function pause(on) { mode = on ? 'pause' : 'race'; if (!on) sound.start(); show(on ? 'pause' : null); if (!on) document.activeElement?.blur?.(); }
function say(text, cls = '', t = 1.6) { $('msg').textContent = text; $('msg').className = 'on ' + cls; msgT = t; }
function results() {
  mode = 'results'; const r = race.results().sort((a, b) => a.time - b.time), p = r.findIndex((x) => x.you) + 1, me = r[p - 1], name = TRACKS[city].name, tour = event.type === 'tour';
  const out = career.finish({ city, place: p, best: me.best, challenge: tour }); $('rtitle').textContent = out.done ? 'World tour complete' : p === 1 ? `You won in ${name}` : `You finished ${ord(p)}`;
  $('rsub').textContent = tour ? (out.done ? 'You raced through every city. A new tour will have a new order.' : out.advanced ? `Next stop is ${TRACKS[career.nextCity].name}. You start there in ${ord(p)} place.` : `Finish in the first ${TOP} to reach the next city. You race ${name} again.`)
    : p === 1 ? 'Fastest of eight. Your points can buy a quicker car in the shop.' : `${(me.time - r[p - 2].time).toFixed(2)} s behind ${r[p - 2].name}. ${p <= 3 ? 'Drift the tight corners to fill your nitro sooner.' : 'Brake before the red arrows, then accelerate out of the corner.'}`;
  $('rgain').textContent = `+${out.gained} points`; $('rbest').textContent = `Your best lap ${fmt(me.best)}${out.record ? ', a new record' : `, record ${fmt(out.old)}`}`;
  $('again').textContent = tour ? (out.done ? 'New tour' : out.advanced ? `Go to ${TRACKS[career.nextCity].name}` : 'Try again') : 'Race again';
  $('rows').replaceChildren(...r.map((x, i) => { const tr = el('tr', { className: x.you ? 'you' : '' }); [i + 1, x.name, (x.est ? '~' : '') + fmt(x.time), x.best ? fmt(x.best) : '', PLACE_POINTS[i]].forEach((v) => tr.append(el('td', { textContent: v }))); tr.children[1].style.setProperty('--c', hex(x.color)); tr.children[1].className = 'n'; return tr; }));
  show('results');
}
// world map: pins, one card per circuit, and the details of the one you picked
let picked = 'dubai';
const outline = (id) => { const t = buildTrack(TRACKS[id]), x0 = Math.min(...t.x), x1 = Math.max(...t.x), z0 = Math.min(...t.z), z1 = Math.max(...t.z), s = Math.min(116 / (x1 - x0), 76 / (z1 - z0)); let d = ''; for (let i = 0; i < t.n; i += 6) d += `${d ? 'L' : 'M'}${(60 + (t.x[i] - (x0 + x1) / 2) * s).toFixed(1)} ${(40 + (t.z[i] - (z0 + z1) / 2) * s).toFixed(1)}`; return { d: d + 'Z', km: (t.L / 1000).toFixed(1) }; };
const shapes = Object.fromEntries(CITY.map((id) => [id, outline(id)])), NS = 'http://www.w3.org/2000/svg', svg = (tag, a) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(a)) e.setAttribute(k, v); return e; };
{ const m = $('world'); m.setAttribute('viewBox', `0 0 ${MAP_W} ${MAP_H}`); const clip = svg('clipPath', { id: 'edge' }); clip.append(svg('rect', { width: MAP_W, height: MAP_H })); m.append(clip, svg('path', { d: LAND, class: 'land', 'clip-path': 'url(#edge)' }));
  const LABEL = { tokyo: [-9, 4, 'end'], london: [-9, 0, 'end'], paris: [9, 8, 'start'], melbourne: [-9, 4, 'end'], cairo: [-9, 12, 'end'], beirut: [8, -5, 'start'], bata: [-9, 4, 'end'], madrid: [-9, 4, 'end'], istanbul: [9, -3, 'start'], tyre: [9, 8, 'start'] }, NUDGE = { beirut: [2, -3], tyre: [1, 10] }; // Beirut and Tyre are neighbours, their pins would cover each other
  for (const id of CITY) { const [nx, ny] = NUDGE[id] || [0, 0], [px, py] = pin(TRACKS[id].lon, TRACKS[id].lat), x = px + nx, y = py + ny, g = svg('g', { class: 'pin', 'data-city': id }), [dx, dy, a] = LABEL[id] || [9, 4, 'start']; g.append(svg('circle', { cx: x, cy: y, r: 14, class: 'hit' }), svg('circle', { cx: x, cy: y, r: 5 })); const t = svg('text', { x: x + dx, y: y + dy, 'text-anchor': a }); t.textContent = TRACKS[id].name; g.append(t); g.addEventListener('click', () => choose(id)); m.append(g); }
  $('cards').append(...CITY.map((id) => { const b = el('button', { className: 'pic', onclick: () => choose(id), ondblclick: () => go('single', id) }, el('img', { src: photo(id), alt: '', width: 640, height: 360 }), el('span', { textContent: TRACKS[id].name })); b.dataset.city = id; return b; })); }
function choose(id) { picked = id; const t = TRACKS[id]; document.querySelectorAll('#cards [data-city]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.city === id)); document.querySelectorAll('.pin').forEach((g) => { g.classList.toggle('on', g.dataset.city === id); if (g.dataset.city === id) g.parentNode.append(g); }); document.querySelector(`#cards [data-city=${id}]`).scrollIntoView({ block: 'nearest', inline: 'center' });
  $('cpic').src = photo(id); $('cpic').alt = `The ${t.name} circuit`; $('cname').textContent = t.name; $('ccountry').textContent = t.ease ? `${t.country}, the easiest circuit` : t.country; $('cblurb').textContent = THEMES[id].blurb; $('cline').setAttribute('d', shapes[id].d); $('cfacts').textContent = `${shapes[id].km} km, ${t.laps} laps${career.p?.best[id] ? `. Your best lap ${fmt(career.p.best[id])}` : ''}`; $('crace').textContent = `Race in ${t.name}`; }
// challenge
function openTour() { if (!career.challenge) career.newChallenge(); const c = career.challenge, next = career.nextCity;
  $('stops').replaceChildren(...c.order.map((id, i) => { const li = el('li', { className: i < c.stage ? 'done' : i === c.stage ? 'now' : '' }, el('img', { src: photo(id), alt: '', width: 640, height: 360 }), el('b', { textContent: TRACKS[id].name }), el('span', { textContent: i < c.stage ? 'Passed' : i === c.stage ? `You start ${ord(c.grid)}` : '' })); return li; }));
  $('tstart').textContent = `Race in ${TRACKS[next].name}`; show('tour'); }
// shop: one stand per car, the arrows walk from stand to stand
let look = 'starter', hall = null, tried = {}, sure = false; // tried = colours you looked at on cars you do not own yet
const paintNow = (id) => (career.owns(id) ? career.paintOf(id) : tried[id] || carById(id).paint);
function openShop() {
  hall ||= new Showroom(renderer); look = career.p.car; tried = {}; sure = false; for (const c of CARS) hall.paint(c.id, paintNow(c.id), true); hall.look(look, true); post.scene = hall.scene; mood.night.value = 0; mood.rain.value = 0; post.weather(false, false); renderer.toneMappingExposure = 1; keys.clear(); show('shop'); shop(); $('next').focus({ preventScroll: true });
}
function leaveShop() { if (post.scene === scene) return; post.scene = scene; mood.night.value = +weather.night; mood.rain.value = +weather.rain; light(weather); }
function step(d) { sure = false; const i = CARS.findIndex((c) => c.id === look); look = CARS[(i + d + CARS.length) % CARS.length].id; hall.look(look); sound.beep(d > 0 ? 620 : 520, 0.05); shop(); }
function choosePaint(id) { sure = false; if (career.owns(look)) career.repaint(look, id); else tried[look] = id; hall.paint(look, id); shop(); }
$('mcred').onclick = () => show('credits'); $('clist').append(...CARS.filter((c) => c.credit).map((c) => el('p', {}, el('b', { textContent: c.name }), ...c.credit.map((x) => (typeof x === 'string' ? x : el('a', { href: x[1], target: '_blank', rel: 'noopener', textContent: x[0] })))))); // the makers of the 3D models we use
$('swatches').append(...COLORS.map((k) => { const b = el('button', { onclick: () => choosePaint(k.id), title: k.name, style: `--c:${hex(k.hex)}`, 'aria-label': k.name }); b.dataset.paint = k.id; return b; }));
$('prev').onclick = () => step(-1); $('next').onclick = () => step(1);
function shop() {
  const c = carById(look), own = career.owns(look), used = career.p.car === look, short = c.points - career.p.points, col = paintNow(look); purse();
  $('sname').textContent = c.name; $('stext').textContent = c.text; $('sprice').textContent = used ? 'You drive this car' : own ? 'In your garage' : `${c.points} points`; $('scount').textContent = `Car ${CARS.indexOf(c) + 1} of ${CARS.length}`;
  const lim = { vmax: [62, 88], accel: [10, 17.5], lat: [21, 27.5], brake: [27, 36] }; for (const k in lim) $('b_' + k).style.setProperty('--v', clamp((c.spec[k] - lim[k][0]) / (lim[k][1] - lim[k][0]), 0.05, 1)); $('t_vmax').textContent = `${Math.round(c.spec.vmax * 3.6)} km/h`;
  for (const b of $('swatches').children) b.setAttribute('aria-pressed', b.dataset.paint === col); $('pname2').textContent = COLORS.find((k) => k.id === col).name;
  const b = $('buy'); const q = $('sell'), can = career.canSell(look), worth = career.worth(look); q.hidden = !own; q.disabled = !can; q.classList.toggle('sure', sure); q.textContent = !can ? 'Your only car cannot be sold' : sure ? `Press again to sell for ${worth}` : `Sell for ${worth} points`;
  b.disabled = used || (!own && short > 0); b.textContent = used ? 'Your car now' : own ? 'Drive this car' : short > 0 ? `${short} points to go` : `Buy for ${c.points} points`;
}
$('sell').onclick = () => { if (!sure) { sure = true; return shop(); } sure = false; const color = paintNow(look); if (career.sell(look)) { tried[look] = color; sound.win(true); } shop(); };
$('buy').onclick = () => { sure = false; if (career.owns(look)) career.use(look); else if (career.buy(look, paintNow(look))) sound.win(true); shop(); if ($('buy').disabled) $('next').focus({ preventScroll: true }); };
$('reg').addEventListener('submit', (e) => { e.preventDefault(); const n = $('pname').value.trim(); if (!n) return; career.register(n); sound.start(); toMenu(); });
$('mrace').onclick = () => { const other = CITY.filter((c) => c !== city); go('single', other[(Math.random() * other.length) | 0]); }; // a surprise city, never the one you are standing in
const tabs = [...document.querySelectorAll('.tab')];
tabs.forEach((b) => b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') sound.tick(); }));
$('mtour').onclick = openTour; $('mmap').onclick = () => { choose(picked); show('wmap'); }; $('mshop').onclick = openShop; $('crace').onclick = () => go('single', picked); $('tstart').onclick = () => go('tour');
$('again').onclick = () => (event.type === 'tour' && !career.challenge ? openTour() : go(event.type, event.city)); $('restart').onclick = start; $('resume').onclick = () => pause(false); document.querySelectorAll('.home').forEach((b) => (b.onclick = toMenu)); document.querySelectorAll('.snd').forEach((b) => (b.onclick = mute)); sounds();

// ---------- settings ----------
let from = 'menu'; // the screen you go back to
const back = () => { asking = null; if (from === 'shop') openShop(); else if (from === 'pause') show('pause'); else toMenu(); };
function openSettings() { if (screen !== 'settings') from = screen; $('newname').value = career.p.name; $('nameok').textContent = ''; drawKeys(''); drawPad(''); show('settings'); }
function drawKeys(note) { $('keynote').textContent = note || 'Choose a button, then press the new key.'; $('keys').replaceChildren(...ACTIONS.map(([a, title]) => el('div', { className: 'keyrow' }, el('span', { textContent: title }), ...[0, 1].map((s) => { const code = controls.keys[a][s], on = asking?.a === a && asking.slot === s;
  const b = el('button', { className: on ? 'ask' : code ? '' : 'none', textContent: on ? 'Press a key' : controls.name(code) || 'Add', 'aria-label': `${title}: ${controls.name(code) || 'no second key'}. Change`, onclick: () => { asking = { a, slot: s }; drawKeys('Press the new key, or Esc to keep the old one.'); } }); b.dataset.a = a; b.dataset.s = s; return b; })))); }
$('keyreset').onclick = () => { asking = null; controls.reset(); drawKeys('All keys are back to the usual ones.'); hints(); };
const PADS = { hand: 'Drift', nitro: 'Nitro', down: 'Brake', up: 'Gas' }; let lifted = -1; // phone: tap two buttons to swap them
function drawPad(note) { const L = pad.layout(); $('padnote').textContent = note || 'Tap two buttons to swap their places.'; $('sidebtn').textContent = `Steering wheel on the ${L.flip ? 'right' : 'left'}`;
  $('padkeys').replaceChildren(...L.order.map((k, i) => el('button', { textContent: PADS[k], 'aria-pressed': i === lifted, onclick: () => { if (lifted < 0) { lifted = i; return drawPad(`Now tap the button that changes place with ${PADS[k]}.`); } const o = [...L.order], a = o[lifted], b = o[i]; [o[lifted], o[i]] = [b, a]; const same = lifted === i; lifted = -1; pad.layout({ order: o }); drawPad(same ? '' : `${PADS[a]} and ${PADS[b]} changed places.`); } }))); }
$('sidebtn').onclick = () => { pad.layout({ flip: !pad.layout().flip }); drawPad(''); }; $('padreset').onclick = () => { lifted = -1; pad.layout({ flip: false, order: Object.keys(PADS) }); drawPad('The buttons are back in their usual places.'); };
$('rename').addEventListener('submit', (e) => { e.preventDefault(); const ok = career.rename($('newname').value); if (ok && race) race.player.name = career.p.name; $('newname').value = career.p.name; $('nameok').textContent = ok ? 'Saved' : 'Write a name first'; $('newname').blur(); });
function hints() { const t = (a) => controls.text(a), four = ['up', 'left', 'down', 'right'].map(t), drive = four.join() === 'Arrow up,Arrow left,Arrow down,Arrow right' ? 'Arrows' : four.map((x) => x.replace('Arrow ', '')).join(', ');
  $('hints').replaceChildren(...[[drive, 'Drive'], [t('hand'), 'Drift, which fills your nitro'], [t('nitro'), 'Nitro'], [t('camera'), 'Camera'], [t('reset'), 'Back to road'], [t('pause'), 'Pause']].map(([k, v]) => el('div', {}, el('dt', { textContent: k }), el('dd', { textContent: v })))); $('nkey').textContent = ` (${t('nitro')})`; }
hints();
// ---------- buy credits ----------
function openBank() { from = screen; if (screen === 'shop') leaveShop(); $('banknote').textContent = 'Prices are in US dollars. If you are under 18, ask a parent first.';
  $('packs').replaceChildren(...PACKS.map((k) => { const car = k.car && carById(k.car), own = car && career.owns(k.car); return el('li', {}, ...(car ? [el('img', { src: `img/pack-${k.car}.webp`, alt: '', width: 480, height: 270 })] : []), el('b', { textContent: k.points.toLocaleString('en') }), el('span', { textContent: car ? `points and the ${car.name}` : 'points' }),
    el('button', { textContent: own ? 'You have this car' : `$${k.usd}`, disabled: !!own, 'aria-label': `Buy ${k.points} points${car ? ` and the ${car.name}` : ''} for ${k.usd} dollars`, onclick: () => pay(k) })); })); show('bank'); }
function pay(k) { if (!k.link) { $('banknote').textContent = 'Payment is not open yet. Nothing was charged.'; return; } window.open(k.link, '_blank', 'noopener'); }
document.querySelectorAll('.toset').forEach((b) => (b.onclick = openSettings)); document.querySelectorAll('.tobank').forEach((b) => { b.onclick = openBank; b.hidden = !SHOW; }); document.querySelectorAll('.back').forEach((b) => (b.onclick = back)); $('gearb').onclick = () => { $('gearb').blur(); ACT.pause(); };

// ---------- minimap ----------
const mapC = $('map'), mk = mapC.getContext('2d'), base = document.createElement('canvas'); let mapF;
function drawMap() { const x0 = Math.min(...T.x), x1 = Math.max(...T.x), z0 = Math.min(...T.z), z1 = Math.max(...T.z), W = mapC.width, H = mapC.height, s = Math.min((W - 28) / (x1 - x0), (H - 28) / (z1 - z0));
  mapF = (x, z) => [W / 2 + (x - (x0 + x1) / 2) * s, H / 2 + (z - (z0 + z1) / 2) * s]; base.width = W; base.height = H; const b = base.getContext('2d'); b.lineJoin = 'round';
  for (const [w, c] of [[13, 'rgba(43,14,28,.75)'], [7, '#fff3df']]) { b.lineWidth = w; b.strokeStyle = c; b.beginPath(); for (let i = 0; i <= T.n; i += 4) b.lineTo(...mapF(T.x[T.at(i)], T.z[T.at(i)])); b.closePath(); b.stroke(); }
  const [sx, sz] = mapF(T.x[0], T.z[0]); b.fillStyle = '#e4002b'; b.fillRect(sx - 2, sz - 8, 4, 16); }

// ---------- HUD ----------
const setT = (id, v) => { const e = $(id); if (e.textContent !== v) e.textContent = v; };
let hudT = 0;
function hud(dt) {
  const p = race.player, kmh = Math.abs(p.speed) * 3.6;
  setT('kmh', String(Math.round(kmh))); setT('gear', p.speed < -0.5 ? 'R' : String(gear)); $('dial').style.setProperty('--v', clamp(kmh / 320, 0, 1)); $('nitro').style.setProperty('--n', p.nitro); $('nitro').classList.toggle('hot', p.boosting); if (touch) pad.nitro(p.nitro, p.boosting);
  if ((hudT -= dt) > 0) return; hudT = 0.1;
  const pos = race.place(); setT('pos', String(pos)); setT('posS', ord(pos).slice(-2)); setT('lap', `Lap ${clamp(p.lap, 1, race.laps)} of ${race.laps}`); setT('time', fmt(race.phase === 'count' ? 0 : p.finish || race.time));
  setT('best', p.laps.length ? `Best ${fmt(Math.min(...p.laps))}` : `This lap ${fmt(race.phase === 'count' ? 0 : race.time - p.lapStart)}`);
  const a = race.order[pos - 2], b = race.order[pos], gap = (c) => (Math.abs(c.prog - p.prog) / Math.max(25, p.speed)).toFixed(1);
  setT('ahead', a ? `${a.name} is ${gap(a)} s ahead` : b ? `${b.name} is ${gap(b)} s behind` : ''); $('draft').hidden = !p.draft;
  mk.clearRect(0, 0, mapC.width, mapC.height); mk.drawImage(base, 0, 0);
  for (const c of race.cars) { const [x, y] = mapF(c.x, c.z), me = c === p; mk.beginPath(); mk.arc(x, y, me ? 9 : 6, 0, 7); mk.fillStyle = '#' + c.color.toString(16).padStart(6, '0'); mk.fill(); mk.lineWidth = me ? 3.5 : 2; mk.strokeStyle = me ? '#fff' : '#2b0e1c'; mk.stroke(); }
}

// ---------- camera ----------
const v3 = new THREE.Vector3(), eye = () => lift(carById(career.p?.car).style);
function moveCamera(c, dt) {
  const shot = window.game?.photo; if (shot) { camera.position.set(...shot.p); camera.lookAt(...shot.l); camera.fov = shot.fov || 50; camera.updateProjectionMatrix(); cam.p.copy(camera.position); cam.l.set(...shot.l); cam.fov = camera.fov; cam.cut = true; return; } // used to take the circuit pictures
  if (mode === 'intro') film.shoot({ ...c, tall: eye() }, cam);
  else if (mode === 'menu' || mode === 'results' || c.finish) { // slow showcase orbit
    const a = time * 0.16 + 2.2; cam.p.set(c.x + Math.sin(a) * 9, c.y + 2.3, c.z + Math.cos(a) * 9); cam.l.set(c.x, c.y + 0.9, c.z); cam.fov = 50;
    if (mode === 'menu') { // walk around your car: beside the text when you sign up, above the tabs in the menu
      const b = time * 0.14 + 0.75, up = screen === 'menu', w = !up && innerWidth / innerHeight > 1.2 ? 1.5 : 0, s = Math.sin(b), k = Math.cos(b); cam.p.set(c.x + s * 6.1, c.y + 1.45 + Math.sin(time * 0.11) * 0.35, c.z + k * 6.1); cam.l.set(c.x - k * w, c.y + (up ? 0.42 : 0.72), c.z + s * w); cam.fov = up ? 48 : 44; }
  } else {
    const vel = Math.abs(c.speed) > 5 ? Math.atan2(c.vx * Math.sign(c.speed), c.vz * Math.sign(c.speed)) : c.h; let want = c.h + Math.atan2(Math.sin(vel - c.h), Math.cos(vel - c.h)) * 0.55;
    if (cam.snap) cam.h = want; cam.h += Math.atan2(Math.sin(want - cam.h), Math.cos(want - cam.h)) * (1 - Math.exp(-dt * 7));
    const s = Math.sin(cam.h), k = Math.cos(cam.h), sp = clamp(c.speed / 85, 0, 1);
    if (camMode === 3) { const f = Math.sin(c.h), g = Math.cos(c.h); cam.p.set(c.x + f * 2.45, c.y + 0.62 + eye(), c.z + g * 2.45); cam.l.set(c.x + f * 20, c.y + 0.75 + eye() + c.slope * 18, c.z + g * 20); }
    else if (camMode === 4) { cam.p.set(c.x - s * 13, c.y + 11 - c.slope * 7, c.z - k * 13); cam.l.set(c.x + s * 9, c.y + c.slope * 9, c.z + k * 9); }
    else if (camMode === 2) { const f = Math.sin(c.h), g = Math.cos(c.h); cam.p.set(c.x + f * 1.2, c.y + 1.16 + eye() * 1.3, c.z + g * 1.2); cam.l.set(c.x + f * 20, c.y + 0.9 + eye() + c.slope * 18, c.z + g * 20); }
    else { const D = [6.6, 9.6][camMode] + (c.boosting ? 0.9 : 0) - sp * 0.5, H = [2.35, 3.7][camMode]; cam.p.set(c.x - s * D, c.y + H - c.slope * D * 0.6, c.z - k * D); cam.l.set(c.x + s * 7, c.y + 1.15 + c.slope * 7, c.z + k * 7); }
    const intro = race.phase === 'count' ? clamp((race.count - 2.4) / 1.2, 0, 1) : 0; if (intro) { const e = intro * intro * (3 - 2 * intro); cam.p.x += e * 20; cam.p.y += e * 9; cam.p.z += e * 6; }
    const f = (camMode === 2 || camMode === 3 ? 72 : 60) + sp * sp * 16 + (c.boosting ? 8 : 0); cam.fov += (f - cam.fov) * (cam.snap ? 1 : 1 - Math.exp(-dt * 5));
  }
  cam.cut = cam.snap; cam.snap = false; shake = Math.max(0, shake - dt * 2.2);
  const q = shake * shake * 0.35 + (mode === 'race' && c.speed > 62 ? 0.008 : 0);
  camera.position.copy(cam.p).add(v3.set((Math.random() - 0.5) * q, (Math.random() - 0.5) * q, (Math.random() - 0.5) * q)); camera.lookAt(cam.l); if (camera.fov !== cam.fov) { camera.fov = cam.fov; camera.updateProjectionMatrix(); }
}

// ---------- main loop ----------
const STEP = 1 / 120, camV = new THREE.Vector3(), camP = new THREE.Vector3(); let carView;
const setPx = (h) => { const px = h * 0.5 / Math.tan(camera.fov * Math.PI / 360); world.glow.uniforms.px.value = px; for (const m of meshes) m.userData.halo.uniforms.px.value = px; };
function interpolate(c, i, f) { const p = prev[i]; if (!p) return c; const dh = Math.atan2(Math.sin(c.h - p.h), Math.cos(c.h - p.h)); return { ...c, x: p.x + (c.x - p.x) * f, y: p.y + (c.y - p.y) * f, z: p.z + (c.z - p.z) * f, h: p.h + dh * f, trackH: T.h[c.i] }; }
let last = performance.now(), slow = 0, frames = 0, warm = 0;
function frame() {
  if (loading || !world || !race) return;
  pad.visible(mode === 'race' && !race.player.finish);
  const now = performance.now(), raw = (now - last) / 1000; let dt = clamp(raw, 0, 0.1); last = now; time += dt;
  if (mode === 'intro' && film.on) { if (film.next()) { cam.snap = true; prev.length = 0; acc = 0; } dt *= film.pace; }
  if (screen === 'shop') { hall.update(dt, camera, cam); fx.update(0, innerHeight * ratio); sound.car(race.player, 0, 0, false); post.render(carView || race.player, meshes, cam, dt, (h) => hall.setPx(h, cam.fov)); return; }
  if (mode !== 'pause') {
    acc += dt; const inp = input();
    while (acc >= STEP) {
      race.cars.forEach((c, i) => (prev[i] = { x: c.x, y: c.y, z: c.z, h: c.h })); 
      if (mode !== 'menu' && film.pace + (mode !== 'intro')) { race.step(STEP, inp); const p = race.player; if (p.wall > 1.5 || p.hit > 1.5) { const v = Math.max(p.wall, p.hit); if (shake < 0.4 && !p.finish) sound.thump(v); if (mode !== 'intro') shake = Math.min(1, Math.max(shake, v * 0.09)); } race.cars.forEach((c) => fx.car(c, T.hw, STEP, Math.hypot(c.x - camera.position.x, c.z - camera.position.z) < 90)); }
      acc -= STEP;
    }
    for (const e of race.events.splice(0)) { if (mode === 'intro') continue;
      if (e.type === 'count') { $('lights').className = 'on l' + e.n; if (e.n) sound.beep(440); else { sound.beep(880, 0.5); say('Go!', 'go', 1); setTimeout(() => ($('lights').className = ''), 700); } }
      if (e.type === 'lap' && mode === 'race') { if (race.player.lap <= race.laps) say(`${e.final ? 'Final lap' : 'Lap ' + race.player.lap}  ${fmt(e.t)}`, '', 2.2); sound.beep(660, 0.15); }
      if (e.type === 'finish' && e.car === race.player && mode === 'race') { const p = race.place(); say(p === 1 ? 'You win!' : `Finished ${ord(p)}`, 'go', 3); sound.win(p <= 3); endT = 3.2; }
    }
    const f = acc / STEP, views = race.cars.map((c, i) => interpolate(c, i, f)); views.forEach((c, i) => { c.trackH = T.h[c.i]; poseCar(meshes[i], c, dt); });
    const p = views[views.length - 1]; moveCamera(p, dt); detail.speed.value = mode === 'race' || mode === 'intro' ? clamp((Math.abs(p.speed) - 12) / 45, 0, 1) : 0; world.update(time, p, dt); { const s = Math.sin(p.h), k = Math.cos(p.h); beam.position.set(p.x + s * 2.1, p.y + 1.25, p.z + k * 2.1); beam.target.position.set(p.x + s * 22, p.y + p.slope * 20 - 0.2, p.z + k * 22); }
    const px = innerHeight * ratio * 0.5 / Math.tan(camera.fov * Math.PI / 360); if (dt > 0) camV.lerp(v3.copy(cam.p).sub(camP).divideScalar(dt).clampLength(0, 100), cam.cut ? 0 : 1 - Math.exp(-dt * 10)); camP.copy(cam.p); rain.update(time, camera, camV, px); wet.time.value = time; updateShine(world, p.x, p.z); carView = p;
    fx.update(dt, innerHeight * ratio);
    // gearbox is only for sound and display
    const lim = [0, 17, 29, 42, 56, 70, 99]; if (p.speed > lim[gear] && gear < 6) gear++; else if (gear > 1 && p.speed < lim[gear - 1] - 4) gear--;
    const rpm = race.phase === 'count' ? (keys.has('up') ? 0.75 : 0.12) : clamp(0.25 + 0.75 * (Math.abs(p.speed) - lim[gear - 1] * 0.75) / ((gear === 6 ? 88 : lim[gear]) - lim[gear - 1] * 0.75), 0.1, 1.05); sound.car(p, rpm, +inp.throttle, mode === 'race');
    if (mode === 'race') {
      hud(dt); const back = Math.cos(p.h - T.h[p.i]) < -0.3; wrong = back && race.phase === 'race' && !p.finish ? wrong + dt : 0; if (wrong > 0.8) say(touch ? 'Wrong way' : 'Wrong way: press ' + controls.text('reset'), 'bad', 0.4);
      if (endT && (endT -= dt) <= 0) { endT = 0; results(); }
    }
    if (msgT > 0 && (msgT -= dt) <= 0) $('msg').className = '';
  } else sound.car(race.player, 0, 0, false);
  post.render(carView, meshes, cam, mode === 'pause' ? 0 : dt, setPx);
  // lower the resolution a little on slower computers
  if (mode === 'race' && ++warm > 60) { frames++; slow += raw; if (frames === 90) { const f = slow / 90; if (f > 1 / 42 && ratio > 0.7) { ratio = Math.max(0.7, ratio * 0.85); if (ratio < 0.85) { removeDetail(); post.low = true; } resize(); } frames = slow = 0; } }
}
renderer.setAnimationLoop(frame);
const opening = { night: true, rain: Math.random() < 0.6 }; // the film is at its best with the lights on
loadCity(career.p && career.nextCity || CITY[(Math.random() * CITY.length) | 0], opening, true).then(async () => { toMenu(); window.game.ready = true;
  const roll = (f) => { newRace(3); race.player.finish = 0.01; mode = 'intro'; cam.snap = true; show('none'); f.begin(race, T, $('intro')); };
  await playIntro($('intro'), sound, { roll, done() { introOn = false; toMenu(); } }); });
window.game = { career, film, controls, openBank, openSettings, get racing() { return !['menu', 'results', 'intro'].includes(mode); }, get hall() { return hall; }, get look() { return look; }, finishTest: () => results(), loadCity, start, go, newRace, get cars() { return meshes; }, get city() { return city; }, get weather() { return weather; }, set event(e) { event = e; }, set mode(m) { mode = m; }, show,  post, rain, wet, shine, fx, setPx, beam, get world() { return world; }, get T() { return T; }, detail, removeDetail, get race() { return race; }, get mode() { return mode; }, renderer, scene, camera, cam };
