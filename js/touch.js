// Phone and tablet controls. Left thumb: a steering wheel that turns as far as you turn it. Right thumb: gas, brake, drift and nitro. Top: pause, back to road, camera.
export let touch = matchMedia('(hover: none) and (pointer: coarse)').matches;
export const wheel = { on: false, v: 0 }; // -1 full left, 1 full right
const LOCK = 95, svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`; // degrees of turn for full steering
export const GEAR = 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM10.6 2.5h2.8l.5 2.6 1.9.8 2.2-1.5 2 2-1.5 2.2.8 1.9 2.6.5v2.8l-2.6.5-.8 1.9 1.5 2.2-2 2-2.2-1.5-1.9.8-.5 2.6h-2.8l-.5-2.6-1.9-.8-2.2 1.5-2-2 1.5-2.2-.8-1.9-2.6-.5v-2.8l2.6-.5.8-1.9L4 6.4l2-2 2.2 1.5 1.9-.8z';
const RIM = `<svg viewBox="0 0 200 200" aria-hidden="true"><path class="rim" d="M100 14a86 86 0 0 1 64 143.500q-7 8.5-18 8.500H54q-11 0-18-8.500A86 86 0 0 1 100 14Z"/><path class="stitch" d="M100 25a75 75 0 0 1 56.5 124q-5 6-13 6h-87q-8 0-13-6A75 75 0 0 1 100 25Z"/>
  <path class="spoke" d="M24 84h42l12-14h44l12 14h42v20h-40l-14 24v28H78v-28L64 104H24Z"/><path class="mark" d="M92 7h16v15H92z"/><circle class="hub" cx="100" cy="99" r="19"/></svg>`;
export function setupTouch(keys, press, store) {
  const pad = document.createElement('div'); pad.id = 'pad'; pad.hidden = true;
  pad.innerHTML = `<div class="wheel" role="slider" aria-label="Steering wheel" aria-valuemin="-100" aria-valuemax="100" aria-valuenow="0">${RIM}</div>
    <div class="feet"><button class="small" data-k="hand">Drift</button><button class="small nitro" data-k="nitro">Nitro</button><button class="pedal" data-k="down">Brake</button><button class="pedal gas" data-k="up">Gas</button></div>
    <div class="top"><button data-p="pause" aria-label="Settings and pause">${svg(GEAR)}</button><button data-p="reset" aria-label="Back to road">${svg('M5 5v6h6M5.5 11A7.5 7.5 0 1 1 5 14')}</button><button class="view" data-p="camera" aria-label="Change camera">${svg('M3 7h11v10H3zM14 11l7-4v10l-7-4')}<span></span></button></div>`;
  document.body.append(pad);
  const held = new Map(), turn = document.createElement('div'); turn.id = 'turn'; turn.innerHTML = `<div>${svg('M4 8h16v9H4zM8 3h3M8 3l2-2M8 3l2 2')}<p>Turn the screen sideways to play</p></div>`; document.body.append(turn);
  // ---- the wheel: hold it anywhere and turn. Near the middle, sliding sideways turns it too.
  const el = pad.querySelector('.wheel'), art = el.firstElementChild; let id = null, deg = 0, box, last, back = 0;
  const draw = () => { art.style.transform = `rotate(${deg.toFixed(1)}deg)`; const t = deg / LOCK; wheel.v = Math.sign(t) * Math.abs(t) ** 1.25; el.setAttribute('aria-valuenow', Math.round(wheel.v * 100)); };
  const rest = () => { cancelAnimationFrame(back); let t0 = performance.now(); const f = (t) => { deg *= Math.exp(-(t - t0) / 55); t0 = t; if (Math.abs(deg) < 0.6) deg = 0; draw(); if (deg) back = requestAnimationFrame(f); }; back = requestAnimationFrame(f); };
  const drop = () => { if (id === null) return; id = null; wheel.on = false; el.classList.remove('down'); rest(); };
  el.addEventListener('pointerdown', (e) => { if (id !== null) return; cancelAnimationFrame(back); id = e.pointerId; try { el.setPointerCapture(id); } catch { /* the finger is already gone */ } const r = el.getBoundingClientRect(); box = { x: r.x + r.width / 2, y: r.y + r.height / 2, r: r.width / 2 }; last = [e.clientX, e.clientY]; wheel.on = true; el.classList.add('down'); });
  el.addEventListener('pointermove', (e) => { if (e.pointerId !== id) return;
    const ax = last[0] - box.x, ay = last[1] - box.y, bx = e.clientX - box.x, by = e.clientY - box.y, k = Math.min(1, Math.max(0, (Math.min(Math.hypot(ax, ay), Math.hypot(bx, by)) / box.r - 0.3) / 0.25));
    const arc = Math.atan2(ax * by - ay * bx, ax * bx + ay * by) * 180 / Math.PI, slide = (bx - ax) / box.r * 75;
    deg = Math.max(-LOCK, Math.min(LOCK, deg + arc * k + slide * (1 - k))); last = [e.clientX, e.clientY]; draw(); });
  for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, (e) => e.pointerId === id && drop());
  // ---- the buttons: the thumb can slide from one to the next without lifting
  const show = () => { const on = new Set(held.values()); for (const b of pad.querySelectorAll('[data-k]')) { const k = b.dataset.k; b.classList.toggle('down', on.has(k)); on.has(k) ? keys.add(k) : keys.delete(k); } };
  const at = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#pad [data-k]')?.dataset.k;
  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); if (e.target.closest('.wheel')) return; const p = e.target.closest('[data-p]'); if (p) return press(p.dataset.p); const k = at(e); if (k) { held.set(e.pointerId, k); show(); if (e.target.hasPointerCapture?.(e.pointerId)) e.target.releasePointerCapture(e.pointerId); } });
  addEventListener('pointermove', (e) => { if (held.has(e.pointerId)) { const k = at(e); if (k && held.get(e.pointerId) !== k) { held.set(e.pointerId, k); show(); } } });
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => { if (held.delete(e.pointerId)) show(); });
  pad.addEventListener('contextmenu', (e) => e.preventDefault());
  const on = () => { touch = true; document.documentElement.classList.add('touch'); }; if (touch) on(); else addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') on(); });
  const name = pad.querySelector('.view span'), fuel = pad.querySelector('.nitro');
  // ---- your own arrangement: which side the wheel is on and which button sits where
  const ORDER = ['hand', 'nitro', 'down', 'up'], feet = pad.querySelector('.feet'); let L = { flip: false, order: ORDER };
  try { const s = JSON.parse(store.get('pad', 'null')); if (s && [...s.order].sort().join() === [...ORDER].sort().join()) L = { flip: !!s.flip, order: s.order }; } catch { /* the usual places */ }
  const arrange = () => { pad.classList.toggle('flip', L.flip); feet.append(...L.order.map((k) => feet.querySelector(`[data-k=${k}]`))); }; arrange();
  return { layout(change) { if (change) { L = { ...L, ...change }; store.set('pad', JSON.stringify(L)); arrange(); } return L; }, view(t) { name.textContent = t; }, nitro(n, hot) { fuel.style.setProperty('--n', n); fuel.classList.toggle('hot', hot); },
    visible(v) { v = v && touch; if (pad.hidden === v) { pad.hidden = !v; if (!v) { held.clear(); show(); drop(); } } } };
}
