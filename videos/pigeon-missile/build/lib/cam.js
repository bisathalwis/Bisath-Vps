// Camera keys whose values may be functions of time (tracking a moving subject) — still C1 smooth.
import * as THREE from 'three';
import { hermite } from './core.js';

const val = (x, t) => (typeof x === 'function' ? x(t) : x);
const arr = (v) => (v.isVector3 ? [v.x, v.y, v.z] : v);
export function camAt(keys, t) {
  const ev = keys.map((k) => [k[0], arr(val(k[1], t)), arr(val(k[2], t)), [k[3] ?? 50, 0, 0]]);
  return { pos: hermite(ev, t, 1), look: hermite(ev, t, 2), fov: hermite(ev, t, 3).x };
}
// handheld micro-motion (deterministic)
export function handheld(t, amt = 1) {
  const n = (f, p) => Math.sin(t * f + p) * 0.6 + Math.sin(t * f * 2.3 + p * 1.7) * 0.4;
  return new THREE.Vector3(n(1.3, 0.2), n(1.1, 1.3), n(0.9, 2.1)).multiplyScalar(0.012 * amt);
}
