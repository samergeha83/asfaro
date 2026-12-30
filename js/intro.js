// The opening: your car rushes in and the name lands on the beat of the sound, 2 seconds in.
import INTRO from './intro-sound.js';
const LENGTH = 4.6;
export async function playIntro(box, sound, done) {
  const line = box.querySelector('#loading'), KINDS = ['pointerdown', 'keydown'];
  const press = () => { let on; const stop = () => KINDS.forEach((t) => removeEventListener(t, on, true)); // one click or key, kept away from the menu underneath
    return { stop, wait: new Promise((f) => { on = (e) => { if (e.type === 'keydown' && ['Shift', 'Control', 'Alt', 'Meta', 'Tab'].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); stop(); f(); }; KINDS.forEach((t) => addEventListener(t, on, true)); }) }; };
  await box.querySelector('.shot').decode?.().catch(() => {});
  line.textContent = matchMedia('(hover: none)').matches ? 'Tap to start' : 'Click or press any key to start'; await press().wait; // browsers allow sound only after a click or a key
  sound.start(); const x = sound.ctx; let src;
  if (x) try { const bytes = Uint8Array.from(atob(INTRO), (c) => c.charCodeAt(0)), buffer = await x.decodeAudioData(bytes.buffer); src = x.createBufferSource(); src.buffer = buffer; src.gain = x.createGain(); src.gain.gain.value = 1.25; src.connect(src.gain).connect(sound.out); src.start(); } catch { /* no sound, the picture still plays */ }
  if (matchMedia('(hover: none)').matches) box.querySelector('#skip').textContent = 'Tap to skip';
  box.classList.add('play');
  const skip = press(); await Promise.race([new Promise((f) => setTimeout(f, LENGTH * 1000)), skip.wait]); skip.stop();
  if (src) src.gain.gain.setTargetAtTime(0, x.currentTime, 0.12);
  box.classList.add('out'); done(); setTimeout(() => box.remove(), 600);
}
