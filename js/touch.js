// Phone and tablet controls. The car accelerates by itself; the left thumb steers, the right thumb brakes, drifts and uses nitro.
export let touch = matchMedia('(hover: none) and (pointer: coarse)').matches;
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
export function setupTouch(keys, press) {
  const pad = document.createElement('div'); pad.id = 'pad'; pad.hidden = true;
  pad.innerHTML = `<div class="steer"><button data-k="left" aria-label="Steer left">${svg('M16 3 6 12l10 9')}</button><button data-k="right" aria-label="Steer right">${svg('m8 3 10 9L8 21')}</button></div>
    <div class="feet"><button data-k="nitro">Nitro</button><button data-k="hand">Drift</button><button data-k="down">Brake</button></div>
    <div class="top"><button data-p="KeyR">Reset</button><button data-p="KeyC">Camera</button><button data-p="KeyP">Pause</button></div>`;
  document.body.append(pad);
  const held = new Map(), turn = document.createElement('div'); turn.id = 'turn'; turn.innerHTML = `<div>${svg('M4 8h16v9H4zM8 3h3M8 3l2-2M8 3l2 2')}<p>Turn the screen sideways to play</p></div>`; document.body.append(turn);
  const show = () => { const on = new Set(held.values()); for (const b of pad.querySelectorAll('[data-k]')) { const k = b.dataset.k; b.classList.toggle('down', on.has(k)); on.has(k) ? keys.add(k) : keys.delete(k); } };
  const at = (e) => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('#pad [data-k]')?.dataset.k;
  pad.addEventListener('pointerdown', (e) => { e.preventDefault(); const p = e.target.closest('[data-p]'); if (p) return press(p.dataset.p); const k = at(e); if (k) { e.target.releasePointerCapture?.(e.pointerId); held.set(e.pointerId, k); show(); } });
  addEventListener('pointermove', (e) => { if (held.has(e.pointerId)) { const k = at(e); if (k && held.get(e.pointerId) !== k) { held.set(e.pointerId, k); show(); } } }); // slide the thumb from left to right without lifting it
  for (const t of ['pointerup', 'pointercancel']) addEventListener(t, (e) => { if (held.delete(e.pointerId)) show(); });
  pad.addEventListener('contextmenu', (e) => e.preventDefault());
  const on = () => { touch = true; document.documentElement.classList.add('touch'); }; if (touch) on(); else addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') on(); });
  return { visible(v) { v = v && touch; if (pad.hidden === v) { pad.hidden = !v; if (!v) { held.clear(); show(); } } } };
}
