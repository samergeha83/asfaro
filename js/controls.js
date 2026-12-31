// Which key does what. Every action has up to two keys; the player can change them in Settings. No graphics here, so it can be tested on its own.
export const ACTIONS = [['up', 'Accelerate'], ['down', 'Brake and reverse'], ['left', 'Steer left'], ['right', 'Steer right'], ['nitro', 'Nitro'], ['hand', 'Drift'], ['camera', 'Change camera'], ['reset', 'Back to road'], ['pause', 'Pause and settings'], ['sound', 'Sound on or off'], ['blur', 'Motion blur']];
const DEFAULT = { up: ['ArrowUp', 'KeyW'], down: ['ArrowDown', 'KeyS'], left: ['ArrowLeft', 'KeyA'], right: ['ArrowRight', 'KeyD'], nitro: ['ShiftLeft', 'KeyN'], hand: ['Space', ''], camera: ['KeyC', ''], reset: ['KeyR', ''], pause: ['KeyP', ''], sound: ['KeyM', ''], blur: ['KeyB', ''] };
const RESERVED = ['Escape', 'Enter', 'NumpadEnter', 'Tab', 'MetaLeft', 'MetaRight', 'ContextMenu', 'CapsLock']; // Escape always pauses, Enter always presses the red button
const NAMES = { ArrowUp: 'Arrow up', ArrowDown: 'Arrow down', ArrowLeft: 'Arrow left', ArrowRight: 'Arrow right', Space: 'Space', ShiftLeft: 'Shift', ShiftRight: 'Right Shift', ControlLeft: 'Ctrl', ControlRight: 'Right Ctrl', AltLeft: 'Alt', AltRight: 'Right Alt', Backspace: 'Backspace' };
const copy = () => Object.fromEntries(Object.entries(DEFAULT).map(([k, v]) => [k, [...v]]));
export class Controls {
  constructor(store) { this.store = store; this.keys = copy(); this.labels = {};
    try { const s = JSON.parse(store.get('keys', 'null')); if (s?.keys) { const seen = new Set(); for (const [a] of ACTIONS) if (Array.isArray(s.keys[a])) this.keys[a] = [0, 1].map((i) => { const c = s.keys[a][i]; if (typeof c !== 'string' || !c || seen.has(c) || RESERVED.includes(c)) return ''; seen.add(c); return c; }); if (s.labels && typeof s.labels === 'object') this.labels = s.labels; if (ACTIONS.some(([a]) => !this.keys[a].some(Boolean))) this.keys = copy(); } } catch { /* unreadable: the usual keys */ }
    this.index(); }
  index() { this.map = {}; for (const [a, list] of Object.entries(this.keys)) for (const c of list) if (c) this.map[c] = a; if (!this.map.ShiftRight && this.map.ShiftLeft) this.map.ShiftRight = this.map.ShiftLeft; }
  action(code) { return this.map[code]; }
  name(code) { return !code ? '' : NAMES[code] || String(this.labels[code] || code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'Num ')).slice(0, 12); } // the letter printed on the player's own keyboard, once we have seen it
  text(a) { return this.name(this.keys[a].find(Boolean)); }
  // Gives a key to an action. If the key was busy, the other action loses it, or gets the old key when it would have none left.
  set(action, slot, code, label) {
    if (RESERVED.includes(code) || !code) return null;
    if (label && label.length === 1 && label !== ' ') this.labels[code] = label.toUpperCase();
    const mine = this.keys[action], old = mine[slot], same = mine.indexOf(code); let other = null;
    if (same >= 0) { mine[same] = old; mine[slot] = code; }
    else { for (const [a, list] of Object.entries(this.keys)) { const i = list.indexOf(code); if (i >= 0) { list[i] = list[1 - i] ? '' : old || ''; other = a; if (!list.some(Boolean)) { list[i] = this.free(code); } if (!list[0]) list.reverse(); } } mine[slot] = code; }
    if (!mine[0]) mine.reverse(); this.save(); return { other };
  }
  free(but) { const used = new Set(Object.values(this.keys).flat()); return ['KeyE', 'KeyQ', 'KeyF', 'KeyG', 'KeyX', 'KeyZ', 'KeyT', 'KeyV', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'KeyU', 'KeyI', 'KeyO', 'KeyY', 'Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5', 'Digit6'].find((c) => c !== but && !used.has(c)); }
  reset() { this.keys = copy(); this.save(); }
  save() { this.index(); this.store.set('keys', JSON.stringify({ keys: this.keys, labels: this.labels })); }
}
