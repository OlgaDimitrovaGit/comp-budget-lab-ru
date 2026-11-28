// "How the work goes": the four hero cubes fall onto the steps one by one and stay there.
// Numbers and text stay put the whole time: only the cubes move (owner, 21.11).
// The hero camera is almost orthographic (focal ~10 000 px for a cube ~180 px wide), so an orthographic
// camera with the same rest rotation, colour grids and shader gives the same cube at a smaller size.
import * as THREE from '../vendor/three/three.module.js';
import { HERO_DATA as DATA } from './hero-data.js';
import { buildCubeGeometry, SIGNS, colourAtlas, maskAtlas, texture, CUBE_VERTEX, CUBE_FRAGMENT } from './cube-kit.js';

const END = 2.75;
/* Same spin axes as the hero; start offsets are the hero flights scaled to the smaller cube. */
const FLIGHTS = [
  { from: [229, -288], axis: [0.5, 0.8, 0.3] },
  { from: [217, -284], axis: [-0.4, 0.7, 0.6] },
  { from: [173, -271], axis: [0.7, 0.4, -0.6] },
  { from: [112, -358], axis: [0.3, -0.8, 0.5] },
];
const startAt = (i) => 0.25 + 0.25 * i;

const smooth = (a, b, x) => {
  const k = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return k * k * (3 - 2 * k);
};

/* Remaining share of the flight: fast entry, long braking, exactly zero at the end (as in hero.js). */
function flightLeft(time, t0) {
  const rate = 3.4;
  const tail = Math.exp(-rate * (END - t0));
  return Math.max(0, (Math.exp(-rate * (time - t0)) - tail) / (1 - tail));
}

function createScene(canvas, slots) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  const camera = new THREE.OrthographicCamera(0, 1, 0, -1, -100, 100);
  const scene = new THREE.Scene();

  const r = DATA.rotation;
  const restMatrix = new THREE.Matrix4().set(
    r[0][0], r[0][1], r[0][2], 0,
    r[1][0], r[1][1], r[1][2], 0,
    r[2][0], r[2][1], r[2][2], 0,
    0, 0, 0, 1,
  );
  const restQuat = new THREE.Quaternion().setFromRotationMatrix(restMatrix);
  const restNormal = new THREE.Matrix3().setFromMatrix4(restMatrix);
  // Projected width of the unit cube at rest, used to fit the cube to the slot width.
  const spanX = Math.abs(r[0][0]) + Math.abs(r[0][1]) + Math.abs(r[0][2]);

  const geometry = buildCubeGeometry();
  const tile = 256;
  const cubes = FLIGHTS.map((f, i) => {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: texture(colourAtlas(DATA.gradients[i], DATA.gradN, tile), renderer) },
        uMask: { value: texture(maskAtlas(SIGNS[i], tile), renderer) },
        uTexel: { value: new THREE.Vector2(1.6 / (tile * 3), 1.6 / tile) },
        uRest: { value: restNormal },
      },
      vertexShader: CUBE_VERTEX,
      fragmentShader: CUBE_FRAGMENT,
    });
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
    return { mesh, axis: new THREE.Vector3(...f.axis).normalize(), at: { x: 0, y: 0 } };
  });

  const spin = new THREE.Quaternion();

  function measure() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    camera.right = width;
    camera.bottom = -height;
    camera.updateProjectionMatrix();
    const box = canvas.getBoundingClientRect();
    cubes.forEach((cube, i) => {
      const svg = slots[i].querySelector('svg').getBoundingClientRect();
      cube.at.x = svg.left - box.left + svg.width / 2;
      cube.at.y = svg.top - box.top + svg.height / 2;
      cube.mesh.scale.setScalar(svg.width / spanX);
    });
  }

  function draw(time) {
    cubes.forEach((cube, i) => {
      const t0 = startAt(i);
      const started = time >= t0 - 0.25;
      cube.mesh.visible = started;
      if (started) {
        const left = time >= END ? 0 : flightLeft(time, t0);
        cube.mesh.position.set(cube.at.x + FLIGHTS[i].from[0] * left, -(cube.at.y + FLIGHTS[i].from[1] * left), 0);
        spin.setFromAxisAngle(cube.axis, 2.2 * left);
        cube.mesh.quaternion.copy(restQuat).multiply(spin);
      }
      slots[i].style.setProperty('--land', smooth(t0 + 0.2, t0 + 1.2, time).toFixed(3));
    });
    renderer.render(scene, camera);
  }

  return { measure, draw };
}

function start() {
  const stage = document.querySelector('.steps-stage');
  if (!stage) return;
  const list = stage.querySelector('.steps');
  const canvas = stage.querySelector('.steps-canvas');
  const steps = [...list.querySelectorAll('.step')];
  const slots = steps.map((step) => step.querySelector('.step-cube'));
  if (slots.length !== FLIGHTS.length || slots.some((s) => !s)) return;

  const still = window.matchMedia('(prefers-reduced-motion: reduce), (max-width: 760px)').matches
    || !('IntersectionObserver' in window) || !window.gsap;
  const state = { time: 0 };
  steps.forEach((step) => step.setAttribute('data-visible', 'true'));

  let scene = null;
  let failed = false;
  const build = () => {
    if (scene || failed) return scene;
    try {
      scene = createScene(canvas, slots);
      scene.measure();
      scene.draw(state.time);
      list.classList.add('cubes-ready');
    } catch (error) {
      failed = true;
      canvas.remove();
    }
    return scene;
  };
  const paint = () => scene && scene.draw(state.time);

  new ResizeObserver(() => {
    if (!scene) return;
    scene.measure();
    paint();
  }).observe(stage);

  // Without motion the cubes are drawn at rest straight away.
  if (still) {
    state.time = END;
    const near = 'IntersectionObserver' in window && new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      near.disconnect();
      build();
    }, { rootMargin: '400px 0px' });
    if (near) near.observe(stage); else build();
    return;
  }

  const near = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    near.disconnect();
    build();
  }, { rootMargin: '400px 0px' });
  near.observe(stage);

  const go = new IntersectionObserver((entries) => {
    if (!entries.some((e) => e.isIntersecting)) return;
    go.disconnect();
    // If WebGL fails, the static picture cubes stay in their slots.
    if (!build()) return;
    window.gsap.to(state, { time: END, duration: END, ease: 'none', onUpdate: paint });
  }, { rootMargin: '0px 0px -8% 0px' });
  go.observe(list);
}

start();
