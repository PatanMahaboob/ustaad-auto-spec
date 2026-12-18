import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const $ = id => document.getElementById(id);
const BAYS = 8, GAP = 14, HALF = GAP / 2;
const loader = $('loader'), pct = $('pct');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const finish = msg => {
  if (msg) { $('loadmsg').textContent = msg; setTimeout(() => loader.classList.add('gone'), 2600); }
  else loader.classList.add('gone');
};

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas: $('world'), antialias: true, powerPreference: 'high-performance' });
} catch (e) {
  document.body.classList.add('no3d');
  finish('This device can\u2019t show the 3D studio, so you\u2019re seeing photos instead.');
}

if (renderer) {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const fogC = new THREE.Color('#040405');
  scene.background = fogC;
  scene.fog = new THREE.Fog(fogC, 16, 42);

  // reflections come from a dark studio with hexagon lights overhead, so the paint mirrors them
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envRoom = new THREE.Mesh(new THREE.BoxGeometry(30, 12, 30), new THREE.MeshBasicMaterial({ color: '#060607', side: THREE.BackSide }));
  envRoom.position.y = 5; envScene.add(envRoom);
  const envLight = new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 9, 9) });
  const envHex = (cx, cz, r) => { for (let k = 0; k < 6; k++) { const a1 = k * Math.PI / 3, a2 = a1 + Math.PI / 3; const m = new THREE.Mesh(new THREE.BoxGeometry(r, 0.12, 0.12), envLight); m.position.set(cx + Math.cos(a1 + Math.PI / 6) * r * 0.866, 4.8, cz + Math.sin(a1 + Math.PI / 6) * r * 0.866); m.rotation.y = -(a1 + Math.PI / 6) - Math.PI / 2; envScene.add(m); } };
  for (let i = -2; i <= 2; i++) for (let j = -1; j <= 1; j++) envHex(i * 1.6 + (j % 2 ? 0.8 : 0), j * 1.4, 0.92);
  for (const x of [-9, 9]) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 3, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.6) })); m.position.set(x, 2.5, 0); envScene.add(m); }
  const envFloor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.MeshBasicMaterial({ color: '#1a1a1c' }));
  envFloor.rotation.x = -Math.PI / 2; envScene.add(envFloor);
  scene.environment = pmrem.fromScene(envScene, 0.02).texture;

  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 120);
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(new THREE.Vector2(512, 512), 0.42, 0.25, 1.1);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  /* ---------- the hall ---------- */
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const canvasTex = (w, h, draw, rx = 1, ry = 1) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
    return t;
  };
  // interlocking garage tiles: alternating groove direction, like the studio floor
  const tiles = (a, b, g) => (x, w) => {
    const n = 8, q = w / n;
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      x.fillStyle = (i + j) % 2 ? a : b; x.fillRect(i * q, j * q, q, q);
      x.strokeStyle = g; x.lineWidth = 2.2;
      for (let k = 1; k < 7; k++) {
        const o = k * q / 7; x.beginPath();
        if ((i + j) % 2) { x.moveTo(i * q + 4, j * q + o); x.lineTo(i * q + q - 4, j * q + o); }
        else { x.moveTo(i * q + o, j * q + 4); x.lineTo(i * q + o, j * q + q - 4); }
        x.stroke();
      }
      x.fillStyle = g; x.fillRect(i * q, j * q, q, 2); x.fillRect(i * q, j * q, 2, q);
    }
  };
  const LEN0 = BAYS * GAP + 40;
  const floorTex = canvasTex(512, 512, tiles('#45474b', '#1d1e20', 'rgba(0,0,0,.55)'), 12 / 4, LEN0 / 4);
  const redTex = canvasTex(512, 512, tiles('#d8212b', '#9e141b', 'rgba(40,0,0,.5)'));
  const wallPanels = (x, w, h) => {
    x.fillStyle = '#0d0d0f'; x.fillRect(0, 0, w, h);
    x.fillStyle = '#1a1a1d';
    for (let i = 0; i <= 4; i++) x.fillRect(i * w / 4 - 1, 0, 3, h);
    for (let j = 0; j <= 2; j++) x.fillRect(0, j * h / 2 - 1, w, 3);
  };
  const wallTex = canvasTex(1024, 512, wallPanels, LEN0 / 6, 5 / 3);
  const wallM = new THREE.MeshStandardMaterial({ color: '#ffffff', map: canvasTex(1024, 512, wallPanels, 1, 1.6), roughness: 0.9 });
  const sideM = new THREE.MeshStandardMaterial({ color: '#ffffff', map: wallTex, roughness: 0.9 });
  const floorM = new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: floorTex, roughness: 0.45, clearcoat: 1, clearcoatRoughness: 0.08, transparent: true, opacity: 0.8 });
  const redTileM = new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: redTex, roughness: 0.35, clearcoat: 0.7 });
  const ceilM = new THREE.MeshStandardMaterial({ color: '#030304', roughness: 1 });
  const glowM = new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3, 3), toneMapped: false });
  const stripM = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.6, 1.6, 1.6), toneMapped: false });
  const redM = new THREE.MeshStandardMaterial({ color: '#e0262f', roughness: 0.55, emissive: '#e0262f', emissiveIntensity: 0.35 });
  const discM = new THREE.MeshPhysicalMaterial({ color: '#141416', roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.04, transparent: true, opacity: 0.78 });

  const LEN = BAYS * GAP + 40, W = 12, H = 5;
  const add = (geo, mat, x, y, z, rx = 0, ry = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); scene.add(m); return m; };
  const zMid = -(BAYS * GAP) / 2 + 10;
  add(new THREE.PlaneGeometry(W, LEN), floorM, 0, 0, zMid, -Math.PI / 2);
  add(new THREE.PlaneGeometry(W, LEN), ceilM, 0, H, zMid, Math.PI / 2);
  add(new THREE.PlaneGeometry(LEN, H), sideM, -W / 2, H / 2, zMid, 0, Math.PI / 2);
  add(new THREE.PlaneGeometry(LEN, H), sideM, W / 2, H / 2, zMid, 0, -Math.PI / 2);

  // walls between bays, each with a lit doorway
  const DW = 4.4, DH = 3.4, T = 0.3;
  const frame = new THREE.Group(); scene.add(frame);
  for (let i = 0; i <= BAYS; i++) {
    const z = -i * GAP + HALF;
    if (i === BAYS) { add(new THREE.BoxGeometry(W, H, T), wallM, 0, H / 2, z); continue; }
    const side = (W - DW) / 2;
    add(new THREE.BoxGeometry(side, H, T), wallM, -(DW / 2 + side / 2), H / 2, z);
    add(new THREE.BoxGeometry(side, H, T), wallM, DW / 2 + side / 2, H / 2, z);
    add(new THREE.BoxGeometry(DW, H - DH, T), wallM, 0, DH + (H - DH) / 2, z);
    const bar = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, T + 0.04), stripM); m.position.set(x, y, z); frame.add(m); };
    bar(0.07, DH, -DW / 2, DH / 2); bar(0.07, DH, DW / 2, DH / 2); bar(DW + 0.07, 0.07, 0, DH);
  }

  // hexagon ceiling lights, like the studio's
  const s = 0.95, edges = [];
  const centres = [[0, 0]];
  for (let k = 0; k < 6; k++) { const a = Math.PI / 6 + k * Math.PI / 3; centres.push([Math.cos(a) * s * Math.sqrt(3), Math.sin(a) * s * Math.sqrt(3)]); }
  const hexEdge = new THREE.BoxGeometry(s, 0.075, 0.075);
  const hexes = new THREE.InstancedMesh(hexEdge, glowM, BAYS * 7 * 6);
  const dummy = new THREE.Object3D(); let n = 0;
  for (let b = 0; b < BAYS; b++) for (const [cx, cz] of centres) for (let k = 0; k < 6; k++) {
    const a1 = k * Math.PI / 3, a2 = (k + 1) * Math.PI / 3;
    const x1 = cx + Math.cos(a1) * s, z1 = cz + Math.sin(a1) * s, x2 = cx + Math.cos(a2) * s, z2 = cz + Math.sin(a2) * s;
    dummy.position.set((x1 + x2) / 2, H - 0.25, -b * GAP + (z1 + z2) / 2);
    dummy.rotation.set(0, -Math.atan2(z2 - z1, x2 - x1), 0);
    dummy.updateMatrix(); hexes.setMatrixAt(n++, dummy.matrix);
  }
  scene.add(hexes);

  // turntables with the red ring
  for (let b = 0; b < BAYS; b++) {
    add(new THREE.CylinderGeometry(3.1, 3.1, 0.04, 72), discM, 0, 0.02, -b * GAP);
    add(new THREE.RingGeometry(3.1, 3.22, 96), redM, 0, 0.045, -b * GAP, -Math.PI / 2);
  }

  /* ---------- studio dressing ---------- */
  const redBand = (w, d) => { const t = redTex.clone(); t.repeat.set(w / 4, d / 4); t.needsUpdate = true; return new THREE.MeshPhysicalMaterial({ color: '#ffffff', map: t, roughness: 0.35, clearcoat: 0.7 }); };
  const bandLR = redBand(0.5, 10), bandFB = redBand(9.3, 0.5);
  const cabM = new THREE.MeshStandardMaterial({ color: '#141516', metalness: 0.55, roughness: 0.32 });
  const pegM = new THREE.MeshStandardMaterial({ color: '#1e1f21', roughness: 0.8 });
  const steelM = new THREE.MeshStandardMaterial({ color: '#cfd2d4', metalness: 1, roughness: 0.22 });
  const chromeM = new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 1, roughness: 0.08 });
  const blackM = new THREE.MeshStandardMaterial({ color: '#0d0d0e', roughness: 0.5 });
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  const bottle = new THREE.CylinderGeometry(0.045, 0.05, 0.26, 14);
  const bottles = new THREE.InstancedMesh(bottle, new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 1 }), BAYS * 3 * 14);
  const capG = new THREE.CylinderGeometry(0.025, 0.025, 0.06, 10);
  const caps = new THREE.InstancedMesh(capG, blackM, BAYS * 3 * 14);
  const pal = ['#e0262f', '#f2c200', '#1d5fd1', '#ffffff', '#111111', '#e0262f', '#ff7a1a', '#f4f4f4'].map(c => new THREE.Color(c));
  let bi = 0;
  const signName = k => { const s = document.querySelectorAll('.bay h2')[k]; return s ? s.textContent : ''; };
  const signs = [];
  for (let b = 0; b < BAYS; b++) {
    const c = -b * GAP, back = c - HALF + T / 2;
    // red tile frame round the turntable
    add(new THREE.PlaneGeometry(0.5, 10), bandLR, -4.4, 0.01, c, -Math.PI / 2);
    add(new THREE.PlaneGeometry(0.5, 10), bandLR, 4.4, 0.01, c, -Math.PI / 2);
    add(new THREE.PlaneGeometry(9.3, 0.5), bandFB, 0, 0.011, c - 4.75, -Math.PI / 2);
    add(new THREE.PlaneGeometry(9.3, 0.5), bandFB, 0, 0.011, c + 4.75, -Math.PI / 2);
    // wall light strips and skirting
    for (const sx of [-1, 1]) {
      for (const dz of [-5.6, 5.6]) add(box(0.04, 4.3, 0.06), stripM, sx * (W / 2 - 0.03), 2.35, c + dz);
      add(box(0.06, 0.12, GAP), blackM, sx * (W / 2 - 0.03), 0.06, c);
    }
    // tool wall on the right of the back wall: base cabinets, worktop, pegboard, upper cabinets
    const cx = 4.1, cw = 3.3;
    add(box(cw, 0.9, 0.6), cabM, cx, 0.45, back + 0.3);
    for (let col = 0; col < 3; col++) for (let row = 0; row < 4; row++)
      add(box(0.8, 0.018, 0.02), chromeM, cx - cw / 3 + col * cw / 3, 0.82 - row * 0.2, back + 0.61);
    add(box(cw + 0.06, 0.04, 0.66), steelM, cx, 0.92, back + 0.33);
    add(box(cw, 1.2, 0.03), pegM, cx, 1.55, back + 0.02);
    add(box(cw, 0.7, 0.38), cabM, cx, 2.55, back + 0.19);
    add(box(cw - 0.1, 0.03, 0.02), chromeM, cx, 2.28, back + 0.39);
    add(box(cw - 0.2, 0.03, 0.05), stripM, cx, 2.19, back + 0.3);
    // hanging tools on the pegboard
    for (let k = 0; k < 7; k++) add(box(0.05, 0.32 + (k % 3) * 0.08, 0.03), k % 2 ? steelM : redM, cx - 1.3 + k * 0.42, 1.55, back + 0.05);
    // product shelving on the left of the back wall
    const sx = -4.1;
    for (const px of [-1.6, 1.6]) add(box(0.05, 2.3, 0.45), cabM, sx + px, 1.15, back + 0.23);
    for (let row = 0; row < 3; row++) {
      const y = 0.55 + row * 0.7;
      add(box(3.25, 0.04, 0.45), cabM, sx, y, back + 0.23);
      for (let k = 0; k < 14; k++) {
        const h = 0.8 + ((k * 7 + row * 3 + b) % 5) * 0.12;
        dummy.position.set(sx - 1.45 + k * 0.22, y + 0.02 + 0.13 * h, back + 0.23 + ((k % 2) - 0.5) * 0.12);
        dummy.rotation.set(0, 0, 0); dummy.scale.set(1, h, 1); dummy.updateMatrix();
        bottles.setMatrixAt(bi, dummy.matrix); bottles.setColorAt(bi, pal[(k + row * 3 + b) % pal.length]);
        dummy.position.y = y + 0.02 + 0.26 * h + 0.03; dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        caps.setMatrixAt(bi, dummy.matrix); bi++;
      }
    }
    // rolling tool cart near the left wall
    const tc = add(box(0.9, 0.85, 0.5), cabM, -5.2, 0.5, c - 3.6);
    for (let row = 0; row < 4; row++) add(box(0.6, 0.018, 0.02), chromeM, -5.2 + 0.46, 0.78 - row * 0.17, c - 3.6, 0, Math.PI / 2);
    for (const [ox, oz] of [[-0.38, -0.2], [0.38, -0.2], [-0.38, 0.2], [0.38, 0.2]]) add(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 12), blackM, -5.2 + ox, 0.05, c - 3.6 + oz, Math.PI / 2);
    // bay sign above the doorway
    const sm = new THREE.MeshBasicMaterial({ transparent: true, toneMapped: false });
    const sg = add(new THREE.PlaneGeometry(8, 1), sm, 0, 4.0, back + 0.02);
    signs.push([sm, b]);
  }
  scene.add(bottles, caps);
  new THREE.TextureLoader().load('img/logo-white.png', t => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = maxAniso;
    add(new THREE.PlaneGeometry(5.2, 5.2 * 207 / 834), new THREE.MeshBasicMaterial({ map: t, transparent: true, toneMapped: false, color: new THREE.Color(1.4, 1.4, 1.4) }), 0, 4.2, HALF + T / 2 + 0.02);
    const glow = add(box(5.8, 0.04, 0.04), glowM, 0, 3.55, HALF + T / 2 + 0.05);
  });
  const drawSigns = () => signs.forEach(([m, b]) => {
    m.map = canvasTex(2048, 256, (x, w, h) => {
      x.clearRect(0, 0, w, h);
      x.fillStyle = '#e0262f'; x.font = '600 70px Figtree, sans-serif'; x.textBaseline = 'middle'; x.textAlign = 'right';
      x.fillText('Bay ' + (b + 1), 560, h / 2 + 6);
      x.fillStyle = '#f4f4f2'; x.font = '800 190px "Big Shoulders Display", Impact, sans-serif'; x.textAlign = 'left';
      x.fillText(signName(b), 610, h / 2 + 10);
    });
    m.needsUpdate = true;
  });
  (document.fonts ? document.fonts.load('800 190px "Big Shoulders Display"').catch(() => {}) : Promise.resolve()).then(drawSigns);

  const key = new THREE.PointLight('#ffffff', 55, 13, 2); key.position.set(0, 4.4, 0); scene.add(key);
  const fill = new THREE.PointLight('#ffffff', 14, 12, 2); fill.position.set(3, 1.6, 4); scene.add(fill);
  scene.add(new THREE.HemisphereLight('#ffffff', '#101012', 0.25));

  /* ---------- cars ---------- */
  const PAINT = '#b3101a';
  const gloss = { color: PAINT, metalness: 0.55, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.01 };
  const looks = [
    gloss,
    { color: PAINT, metalness: 0.5, roughness: 0.38, clearcoat: 0.5, clearcoatRoughness: 0.12 },
    { color: PAINT, metalness: 0.5, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.05 },
    gloss,
    { ...gloss, iridescence: 0.35, iridescenceIOR: 1.5 },
    gloss, gloss,
    { color: '#1c2a44', metalness: 0.5, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03 }
  ];
  const P = o => new THREE.MeshPhysicalMaterial(o), S = o => new THREE.MeshStandardMaterial(o);
  const lib = {
    rubber: P({ color: '#121212', roughness: 0.86, metalness: 0 }),
    alloy: P({ color: '#c7cacd', metalness: 1, roughness: 0.26, clearcoat: 0.5, clearcoatRoughness: 0.1 }),
    barrel: S({ color: '#55595d', metalness: 1, roughness: 0.45 }),
    disc: S({ color: '#8e9194', metalness: 1, roughness: 0.34 }),
    nuts: S({ color: '#d9dcdf', metalness: 1, roughness: 0.2 }),
    chrome: S({ color: '#ffffff', metalness: 1, roughness: 0.04 }),
    silver: S({ color: '#d0d3d6', metalness: 1, roughness: 0.22 }),
    glass: P({ color: '#0d1013', metalness: 0, roughness: 0, transparent: true, opacity: 0.5, envMapIntensity: 2.2 }),
    lamp: P({ color: '#ffffff', metalness: 0, roughness: 0, transparent: true, opacity: 0.2, envMapIntensity: 2.5 }),
    tail: P({ color: '#9a0008', roughness: 0.06, transparent: true, opacity: 0.88, emissive: '#5c0006', clearcoat: 1 }),
    led: S({ color: '#ffd9a0', emissive: '#ffb04d', emissiveIntensity: 0.8 }),
    leather: P({ color: '#262629', roughness: 0.55, sheen: 0.5, sheenColor: '#6a6a70', sheenRoughness: 0.6 }),
    leatherRed: P({ color: '#5a1412', roughness: 0.5, sheen: 0.4, sheenColor: '#a04040' }),
    carbon: P({ color: '#151516', metalness: 0.35, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.04 }),
    plastic: S({ color: '#1a1a1b', roughness: 0.62 }),
    black: P({ color: '#0b0b0c', roughness: 0.3, clearcoat: 0.6 }),
    interior: S({ color: '#1f1f21', roughness: 0.75 }),
    interiorLight: S({ color: '#3a3a3d', roughness: 0.7 }),
    carpet: S({ color: '#242425', roughness: 1 }),
    yellow: P({ color: '#f2c200', roughness: 0.28, clearcoat: 1 }),
    metal: S({ color: '#8d9094', metalness: 1, roughness: 0.35 })
  };
  const pick = (o, body) => {
    const mn = o.material && o.material.name, nn = o.name;
    switch (mn) {
      case 'Body_Color': return body;
      case 'Tires': return nn === 'tire' ? lib.rubber : lib.black;
      case 'metal_gray': return nn.startsWith('rim_') ? lib.alloy : nn === 'wheel' ? lib.barrel : nn === 'brake' ? lib.disc : lib.metal;
      case 'Glass_Gray': return lib.glass;
      case 'Projector_Glass': return lib.lamp;
      case 'Taillight_Glass': return lib.tail;
      case 'Turn_Signal_LED': return lib.led;
      case 'metal_chrome': return lib.chrome;
      case 'Leather': return lib.leather;
      case 'Leather_red': return nn === 'trim' ? lib.silver : lib.leatherRed;
      case 'Carbon_Fiber': return lib.carbon;
      case 'plastic_gray': return lib.plastic;
      case 'Interior_dark': return nn === 'nuts' ? lib.nuts : lib.interior;
      case 'Interior_light': return lib.interiorLight;
      case 'Carpet': return lib.carpet;
      case 'Ferrari_Yellow': return lib.yellow;
      default: return o.material;
    }
  };
  const DIRT = { color: new THREE.Color('#5a4e42'), metalness: 0.1, roughness: 0.95, clearcoat: 0 };
  const CLEAN = { color: new THREE.Color(PAINT), metalness: gloss.metalness, roughness: gloss.roughness, clearcoat: 1 };
  const wash = { glass: lib.glass.clone(), alloy: lib.alloy.clone(), rubber: lib.rubber.clone(), lamp: lib.lamp.clone() };
  const cars = [], mirrors = [], bodies = [], wheels = [];
  const L = THREE.MathUtils.lerp, C = c => new THREE.Color(c);

  const setDirt = d => {
    const m = bodies[0]; if (!m) return;
    m.color.copy(CLEAN.color).lerp(DIRT.color, d);
    m.metalness = L(CLEAN.metalness, DIRT.metalness, d);
    m.roughness = L(CLEAN.roughness, DIRT.roughness, d);
    m.clearcoat = L(CLEAN.clearcoat, DIRT.clearcoat, d);
    wash.glass.color.copy(C('#0d1013')).lerp(C('#6f6458'), d); wash.glass.roughness = d * 0.75; wash.glass.opacity = 0.5 + d * 0.42;
    wash.lamp.color.copy(C('#ffffff')).lerp(C('#8c7f70'), d); wash.lamp.opacity = 0.2 + d * 0.6; wash.lamp.roughness = d * 0.8;
    wash.alloy.color.copy(C('#c7cacd')).lerp(C('#5e5246'), d); wash.alloy.roughness = 0.26 + d * 0.6; wash.alloy.clearcoat = 0.5 * (1 - d);
    wash.rubber.color.copy(C('#121212')).lerp(C('#4a4036'), d);
  };
  addEventListener('dirt', e => setDirt(e.detail));
  addEventListener('wrap', e => { if (bodies[7]) bodies[7].color.set(e.detail); });

  const draco = new DRACOLoader().setDecoderPath('vendor/draco/');
  const gl = new GLTFLoader().setDRACOLoader(draco);
  const ao = new THREE.TextureLoader().load('models/car_ao.png');
  const CAR = 'models/car.glb';
  gl.load(CAR, gltf => {
    const base = gltf.scene.children[0];
    for (let b = 0; b < BAYS; b++) {
      const car = base.clone(true);
      const body = P(looks[b]);
      car.traverse(o => {
        if (!o.isMesh) return;
        let m = pick(o, body);
        if (b === 0) m = m === lib.glass ? wash.glass : m === lib.alloy ? wash.alloy : m === lib.rubber ? wash.rubber : m === lib.lamp ? wash.lamp : m;
        o.material = m;
      });
      car.position.set(0, 0, -b * GAP);
      // floor reflection: a mirrored copy under the glossy floor
      const mir = car.clone(true);
      mir.scale.y = -1;
      scene.add(mir);
      const sh = new THREE.Mesh(new THREE.PlaneGeometry(0.655 * 4, 1.3 * 4), new THREE.MeshBasicMaterial({ map: ao, blending: THREE.MultiplyBlending, toneMapped: false, transparent: true, depthWrite: false }));
      sh.rotation.x = -Math.PI / 2; sh.position.y = 0.055; sh.renderOrder = 3; car.add(sh);
      const ws = ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'].map(nm => car.getObjectByName(nm)).filter(Boolean);
      const wm = ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'].map(nm => mir.getObjectByName(nm)).filter(Boolean);
      if (b === 6) ws.forEach(w => {
        const beam = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 7), new THREE.MeshBasicMaterial({ color: '#ff3b43', toneMapped: false }));
        beam.position.set(w.position.x + Math.sign(w.position.x) * 0.16, w.position.y, w.position.z);
        car.add(beam);
      });
      scene.add(car);
      cars.push(car); mirrors.push(mir); bodies.push(body); wheels.push(ws.concat(wm));
    }
    setDirt(1);
    finish();
  }, e => {
    if (e.lengthComputable) pct.textContent = Math.round(e.loaded / e.total * 100) + '%';
    else pct.textContent = (e.loaded / 1048576).toFixed(1) + ' MB';
  }, () => {
    document.body.classList.add('no3d');
    finish('The 3D studio didn\u2019t load, so you\u2019re seeing photos instead.');
  });

  /* ---------- scroll to camera ---------- */
  const intro = $('intro'), bays = [...document.querySelectorAll('.bay')], panels = bays.map(b => b.querySelector('.panel'));
  const now = $('now');
  let target = { te: -1, f: [] }, te = -1, wide = true, visible = true;
  const ease = x => x * x * (3 - 2 * x);
  const read = () => {
    const y = scrollY, vh = innerHeight;
    let t = -1; const f = [];
    bays.forEach((s, k) => {
      const fr = Math.min(1, Math.max(0, (y + vh * 0.2 - s.offsetTop) / s.offsetHeight));
      f[k] = fr;
      if (y + vh * 0.2 >= s.offsetTop) t = k - 1 + ease(Math.min(1, fr / 0.42));
      panels[k].style.opacity = Math.min(1, Math.max(0, (fr - 0.3) / 0.12)) * Math.min(1, Math.max(0, (1 - fr) / 0.08));
    });
    target = { te: t, f };
    const cur = Math.round(Math.max(0, t));
    now.textContent = t < -0.5 ? 'Entrance' : bays[cur].dataset.name;
  };
  const size = () => {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false); composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h);
    camera.aspect = w / h;
    wide = w / h > 1.05;
    camera.fov = wide ? 40 : 58;
    if (wide) camera.setViewOffset(w, h, -w * 0.17, 0, w, h);
    else camera.setViewOffset(w, h, 0, h * 0.16, w, h);
    camera.updateProjectionMatrix();
    read();
  };
  addEventListener('resize', size);
  addEventListener('scroll', read, { passive: true });
  new IntersectionObserver(es => { visible = es[0].isIntersecting; }).observe($('journey'));
  size();

  const clock = new THREE.Clock();
  const frame_ = () => {
    requestAnimationFrame(frame_);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (!visible) return;
    te += (target.te - te) * (still ? 1 : 1 - Math.pow(0.002, dt));
    const dz = wide ? 8.6 : 11;
    camera.position.set(wide ? 1.6 : 0.4, 1.55, -te * GAP + dz);
    camera.lookAt(0, 1.15, -te * GAP);
    key.position.z = -Math.max(0, te) * GAP; fill.position.z = key.position.z + 4;
    cars.forEach((c, k) => {
      c.visible = Math.abs(k - te) < 1.7;
      if (!c.visible) return;
      const f = target.f[k] || 0;
      const goal = -0.7 + f * Math.PI * 1.25;
      c.rotation.y += (goal - c.rotation.y) * (still ? 1 : 1 - Math.pow(0.004, dt));
    });
    mirrors.forEach((m, k) => { m.visible = cars[k].visible; m.rotation.y = cars[k].rotation.y; });
    if (!still) for (const w of wheels[6] || []) w.rotation.x -= dt * 6;
    composer.render();
  };
  frame_();
}
