// Lets several small shader additions live on one standard material.
export function patch(mat, key, fn) {
  const list = (mat.userData.patches ||= []); list.push({ key, fn });
  mat.onBeforeCompile = (s) => { for (const p of list) p.fn(s); };
  mat.customProgramCacheKey = () => list.map((p) => p.key).join('|');
  return mat;
}
export function unpatch(mat, prefix) { const l = mat.userData.patches || []; for (let i = l.length - 1; i >= 0; i--) if (l[i].key.startsWith(prefix)) l.splice(i, 1); mat.needsUpdate = true; }
export const after = (src, chunk, code) => { const k = `#include <${chunk}>`; if (!src.includes(k)) throw new Error('Shader part missing: ' + chunk); return src.replace(k, k + '\n' + code); };
