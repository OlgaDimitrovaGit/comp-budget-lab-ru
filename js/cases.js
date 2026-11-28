import * as THREE from '../vendor/three/three.module.js';

/* "What changed elsewhere" scene: an open box with two coins and a few pieces
   on the floor. Layout pixels of a 1440x900 page, same as the hero. */
const END = 2.6;
const PAGE = { w: 1440, h: 900 };
const FOCAL = 2400;
const SCALE = 0.9;          // whole scene, around PIVOT, to free room for the cards
const PIVOT = [1100, 0];
const S = 270;              // box side
const T = 2.4;              // flap thickness

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => {
  const k = clamp01((x - a) / (b - a));
  return k * k * (3 - 2 * k);
};
const outCubic = (a, b, x) => 1 - (1 - clamp01((x - a) / (b - a))) ** 3;
const outBack = (a, b, x) => {
  const k = clamp01((x - a) / (b - a)) - 1;
  return 1 + 2.2 * k ** 3 + 1.2 * k ** 2;
};
const lerp = (a, b, k) => a + (b - a) * k;

/* Page point -> page point after the scene scale. */
const fit = (x, y) => [PIVOT[0] + (x - PIVOT[0]) * SCALE, PIVOT[1] + (y - PIVOT[1]) * SCALE];

function environment(renderer) {
  const env = new THREE.Scene();
  const sky = new THREE.SphereGeometry(50, 32, 16);
  const colours = [];
  const p = sky.attributes.position;
  const top = new THREE.Color(0.95, 0.95, 0.98);
  const mid = new THREE.Color(0.72, 0.71, 0.8);
  const low = new THREE.Color(0.42, 0.41, 0.48);
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i += 1) {
    const y = p.getY(i) / 50;
    if (y > 0) c.copy(mid).lerp(top, y ** 0.7);
    else c.copy(mid).lerp(low, Math.min(1, -y * 1.8));
    colours.push(c.r, c.g, c.b);
  }
  sky.setAttribute('color', new THREE.Float32BufferAttribute(colours, 3));
  env.add(new THREE.Mesh(sky, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));

  const panel = (w, h, power, pos, look) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    m.material.color.setScalar(power);
    m.position.set(...pos);
    m.lookAt(...look);
    env.add(m);
  };
  panel(30, 18, 3.2, [0, 30, 6], [0, 0, 0]);       // soft box above
  panel(14, 26, 2.4, [-30, 8, 18], [0, 0, 0]);     // key light, front left
  panel(8, 30, 1.8, [32, 6, -8], [0, 0, 0]);       // rim, right
  panel(40, 6, 1.2, [0, -2, 34], [0, 0, 0]);       // low strip in front

  const pmrem = new THREE.PMREMGenerator(renderer);
  const target = pmrem.fromScene(env, 0, 0.1, 100);
  pmrem.dispose();
  return target.texture;
}

/* Raised ring and rouble sign for the coin faces. */
function coinFace() {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, size, size);
  ctx.filter = 'blur(3px)';
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.42, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.translate(size / 2, size / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.scale(2.3, 2.3);
  ctx.translate(-48, -52);
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(38, 88); ctx.lineTo(38, 15); ctx.lineTo(58, 15);
  ctx.arc(58, 36, 21, -Math.PI / 2, Math.PI / 2); ctx.lineTo(20, 57);
  ctx.moveTo(20, 72); ctx.lineTo(62, 72);
  ctx.stroke();
  ctx.restore();
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.NoColorSpace;
  return map;
}

function extruded(shape, depth, bevel = 3) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 4, curveSegments: 64,
  });
  g.center();
  return g;
}

const SHADOW_FRAGMENT = /* glsl */`
  precision highp float;
  uniform vec4 uA[6]; uniform vec2 uB[6];
  varying vec2 vP;
  void main() {
    float a = 0.0;
    for (int i = 0; i < 6; i++) {
      vec2 d = vP - uA[i].xy;
      float cs = cos(uB[i].x), sn = sin(uB[i].x);
      vec2 r = vec2(d.x * cs + d.y * sn, -d.x * sn + d.y * cs) / uA[i].zw;
      a = max(a, uB[i].y * exp(-dot(r, r)));
    }
    gl_FragColor = vec4(0.56, 0.56, 0.64, a);
  }`;

function createScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;

  const fov = THREE.MathUtils.radToDeg(2 * Math.atan(PAGE.h / 2 / FOCAL));
  const camera = new THREE.PerspectiveCamera(fov, PAGE.w / PAGE.h, FOCAL - 900, FOCAL + 900);
  camera.position.set(PAGE.w / 2, -PAGE.h / 2, FOCAL);
  const flatCamera = new THREE.OrthographicCamera(0, PAGE.w, 0, PAGE.h, -10, 10);

  const scene = new THREE.Scene();
  scene.environment = environment(renderer);
  const root = new THREE.Group();
  root.scale.setScalar(SCALE);
  root.position.set(PIVOT[0] * (1 - SCALE), -PIVOT[1] * (1 - SCALE), 0);
  scene.add(root);

  const gold = new THREE.MeshStandardMaterial({ color: 0xf0dcad, metalness: 1, roughness: 0.15 });
  const silver = new THREE.MeshStandardMaterial({ color: 0xdedde9, metalness: 1, roughness: 0.2 });
  const boxOuter = new THREE.MeshStandardMaterial({ color: 0xf1f0f8, metalness: 0.12, roughness: 0.3 });
  const boxInner = new THREE.MeshStandardMaterial({ color: 0xd0cfdf, metalness: 0.2, roughness: 0.35, side: THREE.BackSide });
  const flapInner = new THREE.MeshStandardMaterial({ color: 0xe2e1ee, metalness: 0.15, roughness: 0.32 });

  /* Box: four walls and a bottom, light outside and darker inside; four flaps on hinges. */
  const box = new THREE.Group();
  root.add(box);
  const wall = new THREE.PlaneGeometry(S, S);
  [
    [[0, 0, S / 2], [0, 0, 0]],
    [[0, 0, -S / 2], [0, Math.PI, 0]],
    [[-S / 2, 0, 0], [0, -Math.PI / 2, 0]],
    [[S / 2, 0, 0], [0, Math.PI / 2, 0]],
    [[0, -S / 2, 0], [Math.PI / 2, 0, 0]],
  ].forEach(([pos, rot]) => {
    [boxOuter, boxInner].forEach((mat) => {
      const m = new THREE.Mesh(wall, mat);
      m.position.set(...pos);
      m.rotation.set(...rot);
      box.add(m);
    });
  });
  const flapMats = [boxOuter, boxOuter, boxOuter, flapInner, boxOuter, boxOuter];
  const flap = (pivot, size, offset, axis) => {
    const hinge = new THREE.Group();
    hinge.position.set(...pivot);
    const m = new THREE.Mesh(new THREE.BoxGeometry(...size), flapMats);
    m.position.set(...offset);
    hinge.add(m);
    box.add(hinge);
    return { hinge, axis };
  };
  const back = flap([0, S / 2 + T, -S / 2], [S, T, S * 0.92], [0, T / 2, S * 0.46], 'x');
  const front = flap([0, S / 2 + T, S / 2], [S, T, S * 0.5], [0, T / 2, -S * 0.25], 'x');
  const left = flap([-S / 2, S / 2, 0], [S * 0.5, T, S], [S * 0.25, T / 2, 0], 'z');
  const right = flap([S / 2, S / 2, 0], [S * 0.5, T, S], [-S * 0.25, T / 2, 0], 'z');
  const FLAPS = [
    { f: back, open: -1.9, t: [0.4, 1.15] },
    { f: left, open: 2.8, t: [0.5, 1.25] },
    { f: right, open: -2.75, t: [0.55, 1.3] },
    { f: front, open: 2.25, t: [0.6, 1.35] },
  ];

  /* Coins: face map with the rouble sign, rim plain. */
  const face = coinFace();
  const capGold = gold.clone();
  capGold.bumpMap = face;
  capGold.bumpScale = 2.5;
  const coin = (r) => {
    const holder = new THREE.Group();
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 0.19, 120), [gold, capGold, capGold]);
    m.rotation.x = Math.PI / 2;
    holder.add(m);
    root.add(holder);
    return holder;
  };
  const COINS = [
    { obj: coin(88), to: [915, 250, 70], rot: [0.15, 0.62, -0.32], spin: 3.2, t: [1.0, 2.05] },
    { obj: coin(80), to: [1045, 372, 10], rot: [0.05, -0.55, 0.28], spin: -2.6, t: [1.1, 2.15] },
  ];

  /* Floor pieces. */
  const half = new THREE.Shape();
  half.absarc(0, 0, 36, 0, Math.PI, false);
  half.lineTo(36, 0);
  const gearShape = new THREE.Shape();
  for (let i = 0; i <= 240; i += 1) {
    const a = (i / 240) * Math.PI * 2;
    const rr = 44 + 5 * Math.max(-1, Math.min(1, 2.2 * Math.cos(a * 12)));
    if (i === 0) gearShape.moveTo(rr * Math.cos(a), rr * Math.sin(a));
    else gearShape.lineTo(rr * Math.cos(a), rr * Math.sin(a));
  }
  const segShape = new THREE.Shape();
  segShape.absarc(0, 0, 64, 0, Math.PI, false);
  segShape.lineTo(64, 0);

  const piece = (geometry, mat) => {
    const m = new THREE.Mesh(geometry, mat);
    const holder = new THREE.Group();
    holder.add(m);
    root.add(holder);
    return { holder, m };
  };
  const bar = piece(extruded(half, 150, 3), gold);
  bar.m.rotation.y = Math.PI / 2;
  const gear = piece(extruded(gearShape, 34, 2.5), silver);
  const seg = piece(extruded(segShape, 18, 3), gold);
  const washer = piece(new THREE.CylinderGeometry(66, 66, 17, 96), silver);

  const PIECES = [
    { p: bar, to: [262, 690, 0], rot: [0.32, -0.12, 0], from: [70, 50, 0.6] },
    { p: gear, to: [690, 666, 0], rot: [0.1, -0.85, 0.08], from: [60, 70, -1.2] },
    { p: seg, to: [1252, 672, 0], rot: [0.62, -0.25, 0.42], from: [-50, 70, -0.8] },
    { p: washer, to: [1368, 698, -20], rot: [0.32, 0, 0.02], from: [-40, -260, 1.2] },
  ];

  /* Shadows in page pixels (before the scene scale): x, y, rx, ry, angle, strength. */
  const SHADOWS = [
    [1050, 690, 215, 22, -0.03, 0.34],
    [262, 712, 85, 9, 0, 0.3],
    [688, 708, 52, 8, 0, 0.3],
    [1252, 718, 70, 8, -0.05, 0.3],
    [1368, 718, 72, 8, 0, 0.28],
    [1000, 560, 1, 1, 0, 0],
  ];
  const shadowUniforms = {
    uA: { value: SHADOWS.map(() => new THREE.Vector4()) },
    uB: { value: SHADOWS.map(() => new THREE.Vector2()) },
  };
  const flatScene = new THREE.Scene();
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(6000, 6000), new THREE.ShaderMaterial({
    uniforms: shadowUniforms,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: SHADOW_FRAGMENT,
  }));
  shadow.frustumCulled = false;
  flatScene.add(shadow);
  const setShadow = (i, dx, k) => {
    const s = SHADOWS[i];
    const [x, y] = fit(s[0] + dx, s[1]);
    shadowUniforms.uA.value[i].set(x, y, s[2] * SCALE * lerp(0.7, 1, k), s[3] * SCALE);
    shadowUniforms.uB.value[i].set(s[4], s[5] * k);
  };

  const place = (obj, x, y, z) => obj.position.set(x, -y, z);
  const tmp = new THREE.Vector3();

  function draw(time) {
    /* Box rises, turns and grows; tips towards the viewer while opening. */
    const move = outCubic(0.1, 1.9, time);
    const bx = lerp(1060, 1025, move);
    const by = lerp(650, 530, move);
    place(box, bx, by, 0);
    box.scale.setScalar(lerp(0.74, 1, move));
    const nod = Math.sin(Math.PI * smooth(0.25, 1.5, time)) * 0.12;
    box.rotation.set(lerp(0.2, 0.3, move) + nod, lerp(-0.2, -0.64, move), lerp(0.05, 0, move) - nod * 0.3);
    FLAPS.forEach(({ f, open, t }) => {
      const k = outBack(t[0], t[1], time);
      f.hinge.rotation.set(0, 0, 0);
      f.hinge.rotation[f.axis] = open * k;
    });

    /* Coins come out of the box and spin down to rest. */
    box.updateMatrixWorld();
    tmp.set(0, -S * 0.15, 0);
    box.localToWorld(tmp);
    root.worldToLocal(tmp);
    COINS.forEach(({ obj, to, rot, spin, t }) => {
      const k = outCubic(t[0], t[1], time);
      obj.visible = time > t[0];
      obj.position.set(lerp(tmp.x, to[0], k), lerp(tmp.y, -to[1], k), lerp(tmp.z, to[2], k));
      obj.rotation.set(rot[0] + (1 - k) * 0.6, rot[1] + spin * (1 - k), rot[2]);
      obj.scale.setScalar(lerp(0.8, 1, k));
    });

    /* Floor pieces drift into place. */
    PIECES.forEach(({ p, to, rot, from }) => {
      const k = outCubic(0.05, 2.1, time);
      place(p.holder, to[0] + from[0] * (1 - k), to[1] + from[1] * (1 - k), to[2]);
      p.holder.rotation.set(rot[0], rot[1] + from[2] * (1 - k), rot[2]);
    });

    setShadow(0, bx - 1025, lerp(0.55, 1, move));
    PIECES.forEach((piece_, i) => setShadow(i + 1, piece_.from[0] * (1 - outCubic(0.05, 2.1, time)), smooth(0.2, 1.8, time)));
    setShadow(5, 0, 0);

    renderer.clear();
    renderer.render(flatScene, flatCamera);
    renderer.clearDepth();
    renderer.render(scene, camera);
  }

  /* Shows the page rectangle `view` (layout pixels) so that it covers the canvas. */
  function resize(width, height, view) {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height, false);
    const aspect = width / height;
    let { x, y, w, h } = view;
    if (w / h > aspect) {
      const nw = h * aspect;
      x += w - nw;
      w = nw;
    } else {
      const nh = w / aspect;
      y += (h - nh) / 2;
      h = nh;
    }
    camera.setViewOffset(PAGE.w, PAGE.h, x, y, w, h);
    flatCamera.left = x;
    flatCamera.right = x + w;
    flatCamera.top = y;
    flatCamera.bottom = y + h;
    flatCamera.updateProjectionMatrix();
  }

  return { draw, resize };
}

function start() {
  const section = document.getElementById('cases');
  const canvas = document.getElementById('cases-canvas');
  if (!section || !canvas) return;
  const still = window.matchMedia('(prefers-reduced-motion: reduce), (max-width: 760px)').matches;
  const narrow = window.matchMedia('(max-width: 900px)');
  const state = { time: still ? END : 0 };

  let scene = null;
  const layout = () => {
    if (!scene) return;
    const view = narrow.matches ? { x: 690, y: 30, w: 760, h: 690 } : { x: 0, y: 0, w: PAGE.w, h: PAGE.h };
    scene.resize(canvas.clientWidth, canvas.clientHeight, view);
  };
  try {
    scene = createScene(canvas);
    layout();
  } catch (error) {
    canvas.remove();
    return;
  }
  const paint = () => scene.draw(state.time);
  canvas.addEventListener('webglcontextrestored', paint);
  paint();

  if (!still && window.gsap && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      window.gsap.to(state, { time: END, duration: END, ease: 'none', onUpdate: paint });
    }, { threshold: 0.35 });
    io.observe(section);
  } else if (state.time !== END) {
    state.time = END;
    paint();
  }

  new ResizeObserver(() => {
    layout();
    paint();
  }).observe(canvas);
}

start();
