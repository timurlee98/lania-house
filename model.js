import * as THREE from 'three';
import { OrbitControls } from './vendor/controls/OrbitControls.js';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { RoomEnvironment } from './vendor/environments/RoomEnvironment.js';

// Lania House — 3D model told as a scroll story: house and garden, then each level cut at 1.3 m with filled wall sections.
// The site (storey "site") is cut with the house but has no section fill; plants and street (cats "plants", "street") show only in the uncut views.
// Frame: x = model x (east), y = height (0 = ground floor level), z = -model y (south).

const viewport = document.querySelector('#viewport');
const story = document.querySelector('#story');
const status = document.querySelector('#model-status');
const steps = [...document.querySelectorAll('.story-step')];
const pills = [...document.querySelectorAll('[data-level]')];
const freeToggle = document.querySelector('#free-toggle');
const viewButtons = [...document.querySelectorAll('[data-view]')];
const viewActions = document.querySelector('.view-actions');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
const RU = document.documentElement.lang === 'ru';
const TXT = RU ? {
  canvas: 'Модель дома в Ланье', free: 'Покрутить модель', back: 'Вернуться к рассказу',
  lost: 'Графический контекст недоступен. Перезагрузите страницу для 3D-просмотра.', fail: '3D-просмотр недоступен. Ниже — планы и кадры дома.'
} : {
  canvas: 'Model of the Lania House', free: 'Explore in 3D', back: 'Back to the story',
  lost: 'Graphics context lost. Reload the page for the 3D view.', fail: '3D view is not available. See the plans and views below.'
};

const CUT_ABOVE_FLOOR = 1.3;
const STAGES = {
  house:  { target: [-6.5, -1.6, 2.6],  dir: [0.62, 0.66, -0.86], radius: 16.5, narrow: 12.5, cut: null },
  upper:  { target: [-11.6, 3.4, 2.6],  dir: [0.42, 1.25, 0.80],  radius: 8.2, cut: 3.20 + CUT_ABOVE_FLOOR },
  ground: { target: [-11.6, 0.3, 2.9],  dir: [0.42, 1.25, 0.80],  radius: 9.4, cut: 0.10 + CUT_ABOVE_FLOOR },
  lower:  { target: [-11.4, -2.9, 1.8], dir: [0.42, 1.25, 0.80],  radius: 9.4, cut: -2.95 + CUT_ABOVE_FLOOR }
};
const ORDER = ['house', 'upper', 'ground', 'lower'];
const FOV = 30;

function catOf(object) {
  for (let o = object; o; o = o.parent) if (o.userData && o.userData.cat) return o.userData;
  return {};
}

function build(model) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0, 0);
  renderer.localClippingEnabled = true;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  viewport.append(renderer.domElement);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-label', TXT.canvas);
  canvas.setAttribute('role', 'img');

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  scene.add(new THREE.HemisphereLight('#fff6e6', '#a7a08f', 0.9));
  const sun = new THREE.DirectionalLight('#fff1dc', 2.4);
  sun.position.set(-18, 34, 22);
  sun.target.position.set(-6, -2, 3);
  sun.castShadow = true;
  const big = Math.min(window.innerWidth, window.innerHeight) > 700;
  sun.shadow.mapSize.set(big ? 4096 : 2048, big ? 4096 : 2048);
  Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 24, bottom: -24, near: 5, far: 110 });
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun, sun.target);

  // section plane: keeps y <= constant; the dark section fill ("cap") is precomputed per level in the model
  const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1000);
  const caps = {};
  const meshes = [], plants = [];
  model.traverse(o => { if (o.isMesh) meshes.push(o); });
  const capMaterial = new THREE.MeshBasicMaterial({ color: '#2c2723', side: THREE.DoubleSide });
  for (const o of meshes) {
    const { cat, storey } = catOf(o);
    if (cat === 'cap') {
      o.material = capMaterial;
      o.visible = false;
      o.renderOrder = 2;
      caps[storey] = o;
      continue;
    }
    o.geometry.computeVertexNormals();
    const mat = o.material;
    if (cat === 'plants' || cat === 'street') plants.push(o);
    mat.clippingPlanes = [plane];
    mat.clipShadows = true;
    mat.side = THREE.DoubleSide;
    mat.flatShading = true;
    if (cat === 'glass') {
      Object.assign(mat, { transparent: true, opacity: 0.22, depthWrite: false, roughness: 0.05, metalness: 0 });
      mat.color.set('#cfe0e3');
    } else {
      mat.roughness = cat === 'railings' ? 0.45 : 0.88;
      mat.metalness = cat === 'railings' ? 0.25 : 0;
      o.castShadow = true;
      o.receiveShadow = true;
    }
    mat.needsUpdate = true;
  }
  scene.add(model);

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.5, 400);
  const orbit = new OrbitControls(camera, canvas);
  orbit.enabled = false;
  orbit.enableDamping = false;
  orbit.minDistance = 6;
  orbit.maxDistance = 90;
  orbit.maxPolarAngle = Math.PI * 0.82;

  let offsetX = 0; // eslint-disable-line prefer-const
  function size() {
    const w = viewport.clientWidth, h = viewport.clientHeight;
    if (!w || !h) return false;
    if (canvas.width !== Math.round(w * renderer.getPixelRatio()) || canvas.height !== Math.round(h * renderer.getPixelRatio())) renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // leave room for the story text on wide screens: shift the picture right
    // wide screens: picture right of the story text; narrow screens: picture above the text card
    offsetX = w > 900 && !orbit.enabled ? -Math.min(w * 0.17, 300) : 0;
    const offsetY = w <= 900 && !orbit.enabled ? h * 0.12 : 0;
    if (offsetX || offsetY) camera.setViewOffset(w, h, offsetX, offsetY, w, h); else camera.clearViewOffset();
    camera.updateProjectionMatrix();
    return true;
  }
  let pending = false;
  function render() {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; if (size()) renderer.render(scene, camera); });
  }
  new ResizeObserver(() => { fitCurrent(false); }).observe(viewport);
  orbit.addEventListener('change', render);

  function setCut(key) {
    const h = STAGES[key].cut;
    const on = h !== null && h !== undefined;
    plane.constant = on ? h : 1000;
    for (const [k, c] of Object.entries(caps)) c.visible = on && k === key;
    for (const p of plants) p.visible = !on;
  }

  function poseFor(key) {
    const st = STAGES[key];
    const w = viewport.clientWidth || 1, h = viewport.clientHeight || 1;
    const aspect = w / h;
    const vfov = THREE.MathUtils.degToRad(FOV);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * aspect);
    const wide = w > 900;
    const radius = !wide && st.narrow ? st.narrow : st.radius; // phones: the whole plot would be too small
    const dist = (wide ? 1 : 1.12) * radius / Math.sin(Math.min(vfov * (wide ? 1 : 0.62), hfov * (wide ? 0.62 : 1)) / 2);
    const target = new THREE.Vector3(...st.target);
    const pos = new THREE.Vector3(...st.dir).normalize().multiplyScalar(dist).add(target);
    return { target, pos, cut: st.cut };
  }

  let current = 'house', anim = 0;
  function go(key, animate = true) {
    current = key;
    pills.forEach(p => p.setAttribute('aria-pressed', String(p.dataset.level === key)));
    const to = poseFor(key);
    const from = { target: orbit.target.clone(), pos: camera.position.clone() };
    cancelAnimationFrame(anim);
    setCut(key);
    const dur = animate && !reducedMotion.matches ? 900 : 0;
    const t0 = performance.now();
    const step = now => {
      const p = dur ? Math.min((now - t0) / dur, 1) : 1;
      const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      orbit.target.lerpVectors(from.target, to.target, e);
      camera.position.lerpVectors(from.pos, to.pos, e);
      camera.lookAt(orbit.target);
      render();
      if (p < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }
  function fitCurrent(animate) { if (!orbit.enabled) go(current, animate); else render(); }

  // scroll story
  function activeStep() {
    let k = steps[0]?.dataset.step || 'house';
    const mid = window.innerHeight * 0.55;
    for (const s of steps) if (s.getBoundingClientRect().top < mid) k = s.dataset.step;
    return k;
  }
  let ticking = false;
  window.addEventListener('scroll', () => {
    if (ticking || orbit.enabled) return;
    ticking = true;
    requestAnimationFrame(() => { ticking = false; const k = activeStep(); if (k !== current) go(k); });
  }, { passive: true });
  pills.forEach(p => p.addEventListener('click', () => {
    if (orbit.enabled) { go(p.dataset.level); return; }
    const s = steps.find(x => x.dataset.step === p.dataset.level);
    if (s) s.scrollIntoView({ behavior: reducedMotion.matches ? 'auto' : 'smooth', block: 'center' });
  }));

  function setFree(on) {
    orbit.enabled = on;
    story.classList.toggle('is-free', on);
    freeToggle.setAttribute('aria-pressed', String(on));
    freeToggle.textContent = on ? TXT.back : TXT.free;
    viewActions.hidden = !on;
    size();
    if (!on) go(activeStep());
    else render();
  }
  freeToggle.addEventListener('click', () => setFree(!orbit.enabled));
  viewButtons.forEach(b => b.addEventListener('click', () => {
    const a = b.dataset.view;
    if (a === 'reset') { go(current); return; }
    const off = camera.position.clone().sub(orbit.target);
    if (a === 'rotate-left' || a === 'rotate-right') off.applyAxisAngle(new THREE.Vector3(0, 1, 0), (a === 'rotate-left' ? -1 : 1) * Math.PI / 6);
    if (a === 'zoom-in') off.multiplyScalar(1 / 1.25);
    if (a === 'zoom-out') off.multiplyScalar(1.25);
    camera.position.copy(orbit.target).add(off);
    orbit.update();
    render();
  }));

  canvas.addEventListener('webglcontextlost', ev => { ev.preventDefault(); viewport.classList.remove('is-ready'); status.textContent = TXT.lost; });
  canvas.addEventListener('webglcontextrestored', () => { viewport.classList.add('is-ready'); status.textContent = ''; render(); });

  size();
  current = activeStep();
  go(current, false);
  pills.forEach(p => { p.disabled = false; });
  freeToggle.disabled = false;
  viewport.classList.add('is-ready');
  status.textContent = '';
  // tests: look from a model-frame camera point at a target (x east, y up, z = -north)
  const look = (p, t) => { cancelAnimationFrame(anim); camera.position.set(...p); orbit.target.set(...t); camera.lookAt(orbit.target); render(); };
  window.__lania = { go, setFree, render, look };
}

try {
  const gltf = await new GLTFLoader().loadAsync('assets/lania-house.glb?v=4.1');
  build(gltf.scene);
} catch (error) {
  status.textContent = TXT.fail;
  console.error(error);
}
