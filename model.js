import * as THREE from 'three';
import { OrbitControls } from './vendor/controls/OrbitControls.js';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';

const viewport = document.querySelector('#viewport');
const status = document.querySelector('#model-status');
const summary = document.querySelector('#level-description');
const sectionToggle = document.querySelector('#section-toggle');
const levelButtons = [...document.querySelectorAll('[data-level]')];
const viewButtons = [...document.querySelectorAll('[data-view]')];
const controlsButtons = [...levelButtons, ...viewButtons];
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

const RU = document.documentElement.lang === 'ru';
const TXT = RU ? {
  house: 'Дом целиком.', upper: 'Верхний этаж.', ground: 'Первый этаж.', lower: 'Нижний уровень.',
  cut: ' Стены срезаны, видна планировка.', canvas: 'Модель дома. Для поворота перетащите её, для увеличения используйте кнопки.',
  lost: 'Графический контекст недоступен. Перезагрузите страницу для 3D-просмотра.', fail: '3D-просмотр недоступен. Можно скачать модель или посмотреть планы ниже.'
} : {
  house: 'Whole house.', upper: 'Upper floor.', ground: 'Ground floor.', lower: 'Lower level.',
  cut: ' Walls cut away to show the layout.', canvas: 'House model. Drag to rotate, use the buttons to zoom.',
  lost: 'Graphics context lost. Reload the page for the 3D view.', fail: '3D view is not available. You can download the model or see the plans below.'
};
const stages = {
  house: { target: [-11.4, 1.6, 2.2], direction: [-.85, .72, -1], span: 27, description: TXT.house },
  upper: { target: [-11.6, 4.2, 3], direction: [-.46, 1.5, .61], span: 19.5, floor: 3.2, description: TXT.upper },
  ground: { target: [-11.1, 1.1, 2.25], direction: [-.46, 1.5, .61], span: 20.5, floor: .1, description: TXT.ground },
  lower: { target: [-11.5, -1.9, 1.4], direction: [-.46, 1.5, .61], span: 20.5, floor: -2.95, description: TXT.lower }
};
const cutHeight = 1.2;

function makeScene(container, model) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.65));
  renderer.setClearColor(0, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  container.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 250);
  scene.add(model, new THREE.HemisphereLight('#fff8e0', '#7c9485', 2.25));
  const sun = new THREE.DirectionalLight('#fff4de', 2.75);
  sun.position.set(-18, 30, 18);
  scene.add(sun);
  const fill = new THREE.DirectionalLight('#dde9f0', .75);
  fill.position.set(14, 8, -16);
  scene.add(fill);

  let span = 32;
  function render() {
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (!width || !height) return;
    if (renderer.domElement.clientWidth !== width || renderer.domElement.clientHeight !== height || !renderer.domElement.style.width) {
      renderer.setSize(width, height);
    }
    const aspect = width / height;
    const halfHeight = span / (2 * Math.min(aspect, 1.42));
    camera.left = -halfHeight * aspect;
    camera.right = halfHeight * aspect;
    camera.top = halfHeight;
    camera.bottom = -halfHeight;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  const resize = new ResizeObserver(render);
  resize.observe(container);
  return {
    renderer, camera, render,
    setSpan(value) { span = value; }
  };
}

function setLook(camera, target, direction) {
  camera.position.copy(direction).normalize().multiplyScalar(44).add(target);
  camera.lookAt(target);
}

function showViewer(model) {
  const { renderer, camera, render, setSpan } = makeScene(viewport, model);
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-label', TXT.canvas);
  canvas.setAttribute('role', 'img');
  const orbit = new OrbitControls(camera, canvas);
  orbit.enableDamping = false;
  orbit.minZoom = .56;
  orbit.maxZoom = 4;
  orbit.maxPolarAngle = Math.PI * .83;
  orbit.zoomSpeed = .8;
  orbit.addEventListener('change', render);
  canvas.addEventListener('wheel', event => {
    if (!event.ctrlKey && !event.metaKey) event.stopImmediatePropagation();
  }, { capture: true, passive: true });

  const cut = new THREE.Plane(new THREE.Vector3(0, -1, 0));
  let current = 'house';
  let currentSpan = stages.house.span;
  let sectionEnabled = false;
  let change = 0;
  function updateSection() {
    const stage = stages[current];
    sectionToggle.hidden = current === 'house';
    const showSection = sectionEnabled && !sectionToggle.hidden;
    sectionToggle.setAttribute('aria-pressed', String(showSection));
    if (showSection) cut.constant = stage.floor + cutHeight;
    renderer.clippingPlanes = showSection ? [cut] : [];
    summary.textContent = stage.description + (showSection ? TXT.cut : '');
  }

  function switchLevel(key, animate = true) {
    current = key;
    const stage = stages[key];
    levelButtons.forEach(button => button.setAttribute('aria-pressed', String(key === button.dataset.level)));
    for (const layer of model.children) {
      layer.visible = key === 'house' || layer.userData.storey === key;
    }
    updateSection();

    cancelAnimationFrame(change);
    const from = {
      target: orbit.target.clone(), position: camera.position.clone(),
      span: currentSpan
    };
    const target = new THREE.Vector3(...stage.target);
    const position = new THREE.Vector3(...stage.direction).normalize().multiplyScalar(44).add(target);
    const duration = animate && !reducedMotion.matches ? 470 : 0;
    const started = performance.now();
    camera.zoom = 1;
    function frame(time) {
      const progress = duration ? Math.min((time - started) / duration, 1) : 1;
      const eased = 1 - (1 - progress) ** 3;
      orbit.target.lerpVectors(from.target, target, eased);
      camera.position.lerpVectors(from.position, position, eased);
      currentSpan = THREE.MathUtils.lerp(from.span, stage.span, eased);
      setSpan(currentSpan);
      orbit.update();
      render();
      if (progress < 1) change = requestAnimationFrame(frame);
    }
    frame(started);
  }

  function rotate(amount) {
    const offset = camera.position.clone().sub(orbit.target);
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), amount);
    camera.position.copy(orbit.target).add(offset);
    orbit.update();
    render();
  }

  levelButtons.forEach(button => button.addEventListener('click', () => switchLevel(button.dataset.level)));
  sectionToggle.addEventListener('click', () => {
    sectionEnabled = !sectionEnabled;
    updateSection();
    render();
  });
  viewButtons.forEach(button => button.addEventListener('click', () => {
    const action = button.dataset.view;
    if (action === 'reset') switchLevel(current, false);
    if (action === 'rotate-left') rotate(-Math.PI / 6);
    if (action === 'rotate-right') rotate(Math.PI / 6);
    if (action === 'zoom-in' || action === 'zoom-out') {
      camera.zoom = THREE.MathUtils.clamp(camera.zoom * (action === 'zoom-in' ? 1.35 : 1 / 1.35), orbit.minZoom, orbit.maxZoom);
      render();
    }
  }));
  switchLevel('house', false);
  controlsButtons.forEach(button => { button.disabled = false; });
  viewport.classList.add('is-ready');
  status.textContent = '';
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    viewport.classList.remove('is-ready');
    status.textContent = TXT.lost;
    controlsButtons.forEach(button => { button.disabled = true; });
    sectionToggle.disabled = true;
  });
  canvas.addEventListener('webglcontextrestored', () => {
    render();
    viewport.classList.add('is-ready');
    status.textContent = '';
    controlsButtons.forEach(button => { button.disabled = false; });
    sectionToggle.disabled = false;
  });
}

try {
  const { scene: model } = await new GLTFLoader().loadAsync('assets/lania-house.glb?v=3.0');
  model.traverse(object => {
    if (!object.isMesh) return;
    object.material.flatShading = true;
    if (object.userData.layer === 'windows') {
      object.material.color.set('#536c69');
      object.material.roughness = .32;
    }
  });
  showViewer(model);
} catch (error) {
  status.textContent = TXT.fail;
  console.error(error);
}
