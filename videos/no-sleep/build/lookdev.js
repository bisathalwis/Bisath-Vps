// Look test for the realistic style (episode 9): ?shot=hero | strike | faces
import * as THREE from 'three';
import { makeHuman, PRESETS, EXPR } from './lib/human.js';
import { makeStormSky, skyEnvironment, makeTerrain, makeGrass, makeRain, makeBolt, makeRod, makeCable, makePhoneOnStand, makeTown, makeFilmComposer, hillHeight, batteryScreen } from './lib/real.js';

const W = 1080, H = 1920;
const Q = new URLSearchParams(location.search), shot = Q.get('shot') || 'hero';
await document.fonts.load('900 60px Inter');

const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1); renderer.setSize(W, H, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.fog = new THREE.FogExp2('#1d232c', 0.0042);
const camera = new THREE.PerspectiveCamera(40, W / H, 0.05, 5000);

// sky + image-based light
const sky = makeStormSky({ town: new THREE.Vector3(0, 0, -1) }); scene.add(sky);
scene.environment = skyEnvironment(renderer, sky); scene.environmentIntensity = 1.0;
// ground, grass, rain, town
const ROD = new THREE.Vector3(-0.95, 0, -1.3), STAND = new THREE.Vector3(0.45, 0, 0.9);
const terrain = makeTerrain(); scene.add(terrain);
const grass = makeGrass({ count: 70000, radius: 15, avoid: [[ROD.x, ROD.z, 0.35]] }); scene.add(grass);
const rain = makeRain(); scene.add(rain);
scene.add(makeTown());
// lights: storm skylight, a cool soft key, a hard cold rim, warm bounce from the town, and the lightning flash
scene.add(new THREE.HemisphereLight('#6f7f9c', '#1e2118', 0.8));
const key = new THREE.DirectionalLight('#a9bcdc', 1.7); key.position.set(5, 7, 6); key.castShadow = true;
key.shadow.mapSize.set(2048, 2048); Object.assign(key.shadow.camera, { left: -6, right: 6, top: 8, bottom: -3, near: 0.5, far: 40 }); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 3;
scene.add(key);
const rim = new THREE.DirectionalLight('#cfd9ff', 1.5); rim.position.set(-4, 5, -7); scene.add(rim);
const warm = new THREE.DirectionalLight('#ffb070', 0.25); warm.position.set(0, 1, -10); scene.add(warm);
const flash = new THREE.PointLight('#c8d4ff', 0, 0, 1.6); scene.add(flash);

// props
const rod = makeRod(); rod.position.copy(ROD); rod.position.y = hillHeight(ROD.x, ROD.z) - 0.05; scene.add(rod);
const stand = makePhoneOnStand(); stand.position.copy(STAND); stand.position.y = hillHeight(STAND.x, STAND.z); stand.rotation.y = -0.5; scene.add(stand);
const plugW = rod.localToWorld(rod.userData.plug.clone()), portW = stand.localToWorld(stand.userData.port.clone());
const gy = (x, z) => hillHeight(x, z) + 0.02;
const mid1 = new THREE.Vector3(-0.75, 0, -0.5), mid2 = new THREE.Vector3(-0.35, 0, 0.6), mid3 = new THREE.Vector3(0.2, 0, 1.05);
scene.add(makeCable([plugW, new THREE.Vector3(plugW.x + 0.15, gy(plugW.x, plugW.z) + 0.05, plugW.z + 0.15), new THREE.Vector3(mid1.x, gy(mid1.x, mid1.z), mid1.z), new THREE.Vector3(mid2.x, gy(mid2.x, mid2.z), mid2.z), new THREE.Vector3(mid3.x, gy(mid3.x, mid3.z) + 0.03, mid3.z), new THREE.Vector3(STAND.x, 0.55, STAND.z), portW]));

// the host: own look unchanged, plus this episode's yellow rubber boots; nothing in hand
const P = { ...PRESETS.host, outfit: { ...PRESETS.host.outfit, boots: '#f2c21a' } };
const host = makeHuman(P, 7); scene.add(host.root);
// realistic light response: skin keeps its colour but loses the cartoon self-glow
host.root.traverse((o) => { if (o.material && o.material.sheen !== undefined && o.material.emissive) o.material.emissive.multiplyScalar(0.25); });
const pose = (o, n = 8) => { for (let i = 0; i < n; i++) { host.update(3.2, o); host.root.updateMatrixWorld(true); } };

// bolts
const farBolt = makeBolt(new THREE.Vector3(-20, 300, -560), new THREE.Vector3(-38, hillHeight(-38, -470) - 1, -470), { seed: 11, width: 0.8, branches: 12 });
const rodTip = rod.localToWorld(rod.userData.tip.clone());
const rodBolt = makeBolt(rodTip.clone().add(new THREE.Vector3(-6, 160, -25)), rodTip, { seed: 5, width: 0.06, branches: 10, halo: 2.2, depth: 9, rough: 0.16 });
scene.add(farBolt, rodBolt);

function setTime(t) {
  grass.userData.uTime.value = t; rain.userData.u.uTime.value = t; sky.userData.u.uTime.value = t;
}
const { comp, bokeh, gtao, finish } = makeFilmComposer(renderer, scene, camera, W, H, { ao: Q.get('ao') !== '0', dof: Q.get('dof') !== '0' });
function render(focus) {
  if (bokeh) { bokeh.uniforms.focus.value = focus; }
  finish.uniforms.uSeed.value = Math.random() * 10;
  comp.render();
}

const out = document.createElement('canvas'); out.width = W; out.height = H; const g = out.getContext('2d');
setTime(3.2);

if (shot === 'hero' || shot === 'strike') {
  const strike = shot === 'strike';
  farBolt.userData.setAlpha(strike ? 0 : 1);
  rodBolt.userData.setAlpha(strike ? 1 : 0);
  const fdir = strike ? rodTip.clone().add(new THREE.Vector3(10, 60, -30)) : new THREE.Vector3(-25, 220, -520);
  sky.userData.u.uFlash.value = strike ? 1.2 : 0.75; sky.userData.u.uFlashDir.value.copy(fdir.clone().normalize());
  rain.userData.u.uFlash.value = strike ? 0.45 : 0.2;
  if (strike) { scene.children.filter((o) => o.isHemisphereLight).forEach((h) => { h.intensity = 2.6; h.color.set('#c4d2ff'); }); }
  flash.position.copy(strike ? rodTip.clone().add(new THREE.Vector3(0.3, 1.5, 0.4)) : new THREE.Vector3(-60, 120, -200));
  flash.intensity = strike ? 900 : 0;
  stand.userData.screen.material.emissiveMap = batteryScreen(strike ? 100 : 3); stand.userData.screen.material.needsUpdate = true;
  const base = { pos: new THREE.Vector3(0, hillHeight(0, 0), 0), yaw: strike ? 0.35 : 0.18 };
  pose({ ...base, expr: EXPR.neutral });
  const hp = host.head.getWorldPosition(new THREE.Vector3());
  pose({ ...base, expr: strike ? EXPR.ohno : EXPR.smug,
    look: strike ? rodTip : new THREE.Vector3(0.7, 1.55, 3.4), turn: strike ? -0.1 : 0, tilt: strike ? 0 : -0.08, nod: strike ? -0.15 : 0.04,
    arms: strike ? { R: { fk: [0.9, 0.5, 1.3, 0], grip: 0.1, spread: 1 }, L: { fk: [0.9, 0.5, 1.3, 0], grip: 0.1, spread: 1 } }
      : { R: { target: hp.clone().add(new THREE.Vector3(0.27, -0.02, 0.2)), pole: hp.clone().add(new THREE.Vector3(0.5, -0.6, -0.1)), point: 1, grip: 0.7 }, L: { fk: [0.06, 0.12, 0.3, 0], grip: 0.35 } } });
  camera.position.set(strike ? 2.2 : 0.6, strike ? 0.7 : 1.0, strike ? 3.4 : 2.7);
  camera.lookAt(strike ? new THREE.Vector3(-0.6, 5.2, -0.9) : new THREE.Vector3(0.05, 1.72, 0));
  camera.fov = strike ? 62 : 48; camera.updateProjectionMatrix();
  render(camera.position.distanceTo(new THREE.Vector3(0, 1.6, 0)));
  g.drawImage(renderer.domElement, 0, 0);
} else {
  // the reaction sheet: six faces the script needs, close up
  farBolt.userData.setAlpha(0); rodBolt.userData.setAlpha(0); sky.userData.u.uFlash.value = 0.4; flash.intensity = 0;
  const list = [['smug', 'n0 "Genius."'], ['excited', 'n3 "Fifty years!"'], ['ohno', 'n12 "Phone: crispy."'], ['nervous', 'n14 "Zero protection."'], ['deadpan', 'n6 "microseconds."'], ['proudChin', 'n17 "Revolutionary."']];
  if (bokeh) bokeh.enabled = false;
  g.fillStyle = '#101216'; g.fillRect(0, 0, W, H);
  list.forEach(([name, label], i) => {
    pose({ pos: new THREE.Vector3(0, hillHeight(0, 0), 0), yaw: 0.25, expr: EXPR[name], look: new THREE.Vector3(0.3, 1.62, 3) });
    const hp = host.head.getWorldPosition(new THREE.Vector3());
    camera.position.copy(hp).add(new THREE.Vector3(0.3, 0.0, 1.05)); camera.lookAt(hp.clone().add(new THREE.Vector3(0, -0.02, 0))); camera.fov = 26; camera.updateProjectionMatrix();
    render(1);
    const cx = i % 2, cy = Math.floor(i / 2), tw = W / 2, th = H / 3;
    const sw = 1000, sh = sw * th / tw;
    g.drawImage(renderer.domElement, (W - sw) / 2, (H - sh) / 2 - 40, sw, sh, cx * tw + 4, cy * th + 4, tw - 8, th - 8);
    g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillRect(cx * tw + 4, cy * th + th - 94, tw - 8, 90);
    g.fillStyle = '#ffd23a'; g.font = '900 38px Inter'; g.fillText(name.toUpperCase(), cx * tw + 26, cy * th + th - 54);
    g.fillStyle = '#ffffff'; g.font = '900 28px Inter'; g.fillText(label, cx * tw + 26, cy * th + th - 18);
  });
}
window.__url = out.toDataURL('image/jpeg', 0.92);
