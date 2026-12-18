/**
 * Конверт в WebGL: бумага с волокнами, карман с клапанами, красная подкладка,
 * клапан на петле, сургучная печать. Свет и мягкие тени — настоящие, поэтому
 * открытие выглядит одинаково в любом браузере.
 *
 * Сценарий после open(), секунды:
 *   0–0.4  печать отрывается и падает;
 *   0.3–1.2 клапан откидывается назад на петле;
 *   1.1–2.1 сложенный лист поднимается из кармана;
 *   2.0–2.9 конверт уходит вниз, лист летит к центру экрана;
 * дальше лист подхватывает DOM-версия (Letter.tsx) и раскрывает его.
 */
import * as THREE from 'three';
import { makeCanvas, verifyGl } from './types';

const R = Math.random;
const W = 2.2, H = 1.45;          // конверт
const V = 0.62;                   // глубина выреза кармана от верха
const FH = 0.86;                  // высота клапана
export const ENV_HANDOFF = 2.55;  // с этого момента лист показывает DOM
export const ENV_END = 2.95;

const ease = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x));
const easeOut = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.pow(1 - x, 3));
const easeIn = (x: number) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * x);
const seg = (t: number, a: number, b: number) => (t - a) / (b - a);

function paper(w: number, h: number, base: [number, number, number], fibers = 1) {
  const c = makeCanvas(w, h), g = c.getContext('2d')!;
  g.fillStyle = `rgb(${base.join(',')})`; g.fillRect(0, 0, w, h);
  for (let i = 0; i < (w * h) / 90 * fibers; i++) {
    g.fillStyle = R() < 0.5 ? `rgba(120,95,60,${R() * 0.06})` : `rgba(255,255,255,${R() * 0.12})`;
    g.fillRect(R() * w, R() * h, 1 + R() * 10, 1);
  }
  return { c, g };
}

function tex(c: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Лицевая сторона кармана: боковые и нижний клапаны с тенями по сгибам. */
function pocketTex() {
  const w = 1100, h = Math.round(w * H / W), { c, g } = paper(w, h, [242, 233, 214]);
  const vy = h * V / H;
  // боковые клапаны чуть темнее, нижний — светлее и с тенью по краю
  g.fillStyle = 'rgba(150,120,80,.08)';
  g.beginPath(); g.moveTo(0, 0); g.lineTo(w * 0.47, vy + h * 0.06); g.lineTo(0, h); g.fill();
  g.beginPath(); g.moveTo(w, 0); g.lineTo(w * 0.53, vy + h * 0.06); g.lineTo(w, h); g.fill();
  g.save();
  g.shadowColor = 'rgba(90,65,30,.28)'; g.shadowBlur = 14; g.shadowOffsetY = -3;
  g.fillStyle = 'rgb(246,239,224)';
  g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(w * 0.25, h * 0.62, w * 0.5, vy - h * 0.02); g.quadraticCurveTo(w * 0.75, h * 0.62, w, h); g.closePath(); g.fill();
  g.restore();
  // повторно зерно поверх нижнего клапана
  for (let i = 0; i < 3000; i++) { g.fillStyle = `rgba(120,95,60,${R() * 0.05})`; g.fillRect(R() * w, h * 0.45 + R() * h * 0.55, 1 + R() * 8, 1); }
  g.strokeStyle = 'rgba(120,90,50,.25)'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(0, h); g.quadraticCurveTo(w * 0.25, h * 0.62, w * 0.5, vy - h * 0.02); g.quadraticCurveTo(w * 0.75, h * 0.62, w, h); g.stroke();
  // кромка выреза
  g.strokeStyle = 'rgba(120,90,50,.3)'; g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(w / 2, vy); g.lineTo(w, 0); g.stroke();
  return tex(c);
}

function liningTex() {
  const s = 512, c = makeCanvas(s, s), g = c.getContext('2d')!;
  g.fillStyle = '#7a1f18'; g.fillRect(0, 0, s, s);
  g.strokeStyle = 'rgba(232,190,110,.55)'; g.lineWidth = 3;
  for (let i = -s; i < 2 * s; i += 22) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + s, s); g.stroke(); }
  const t = tex(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  return t;
}

function flapTex() {
  const w = 1100, h = Math.round(w * FH / W), { c, g } = paper(w, h, [244, 236, 219]);
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, 'rgba(255,255,255,.15)'); gr.addColorStop(1, 'rgba(150,120,80,.1)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  return tex(c);
}

function sealTex() {
  const s = 256, c = makeCanvas(s, s), g = c.getContext('2d')!;
  const r = g.createRadialGradient(s * 0.4, s * 0.35, 4, s / 2, s / 2, s / 2);
  r.addColorStop(0, '#e0574a'); r.addColorStop(0.55, '#a72d25'); r.addColorStop(1, '#6a1510');
  g.fillStyle = r; g.fillRect(0, 0, s, s);
  g.strokeStyle = 'rgba(60,8,5,.5)'; g.lineWidth = 7;
  g.beginPath(); g.arc(s / 2, s / 2, s * 0.3, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(255,200,180,.6)'; g.lineWidth = 8; g.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3;
    g.beginPath(); g.moveTo(s / 2 - Math.cos(a) * s * 0.19, s / 2 - Math.sin(a) * s * 0.19); g.lineTo(s / 2 + Math.cos(a) * s * 0.19, s / 2 + Math.sin(a) * s * 0.19); g.stroke();
  }
  return tex(c);
}

/** Обратная сторона сложенного листа: бумага в линейку просвечивает едва-едва. */
function letterTex(aspect: number) {
  const w = 800, h = Math.round(w / aspect), { c, g } = paper(w, h, [249, 243, 230], 0.6);
  const gr = g.createLinearGradient(0, 0, 0, h);
  gr.addColorStop(0, 'rgba(255,255,255,.25)'); gr.addColorStop(1, 'rgba(160,130,90,.12)');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(140,110,70,.25)'; g.fillRect(0, h - 3, w, 3);
  return tex(c);
}

/** Геометрия по точкам с UV по ограничивающему прямоугольнику. */
function shapeGeo(pts: [number, number][], x0: number, y0: number, w: number, h: number) {
  const sh = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const geo = new THREE.ShapeGeometry(sh, 12);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) - x0) / w, (pos.getY(i) - y0) / h);
  return geo;
}

export interface EnvelopeHandle {
  open(): void;
  setAspect(a: number): void;
  /** Ширина листа на экране (px) в момент передачи DOM — чтобы подхватить без скачка. */
  letterPx(): number;
  dispose(): void;
}

export function createEnvelope(canvas: HTMLCanvasElement, letterAspect: number, speed = 1): EnvelopeHandle {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100);

  scene.add(new THREE.HemisphereLight(0xfff6ea, 0x4a3a2c, 1.45));
  const key = new THREE.DirectionalLight(0xffead0, 2.3);
  key.position.set(-1.5, 2.6, 3.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -2.5; key.shadow.camera.right = 2.5; key.shadow.camera.top = 2.5; key.shadow.camera.bottom = -2.5;
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.01; key.shadow.radius = 4;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xc8d4ff, 0.35); fill.position.set(2, -1, 2); scene.add(fill);

  const disposables: { dispose(): void }[] = [];
  const keep = <T extends { dispose(): void }>(x: T) => { disposables.push(x); return x; };
  const std = (o: THREE.MeshStandardMaterialParameters) => keep(new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0, ...o }));

  // всё, что улетает вместе с конвертом
  const env = new THREE.Group();
  const root = new THREE.Group();
  root.add(env);
  scene.add(root);

  // подкладка (задняя стенка изнутри)
  const lining = liningTex(); keep(lining);
  const back = new THREE.Mesh(keep(new THREE.PlaneGeometry(W, H)), std({ map: lining, roughness: 0.8 }));
  back.receiveShadow = true;
  env.add(back);
  // тыльная сторона конверта — чтобы при наклоне не просвечивало
  const backOut = new THREE.Mesh(keep(new THREE.PlaneGeometry(W, H)), std({ color: 0xe8dcc3, side: THREE.BackSide }));
  backOut.position.z = -0.002;
  env.add(backOut);

  // карман с V-вырезом
  const pocketGeo = keep(shapeGeo([[-W / 2, H / 2], [0, H / 2 - V], [W / 2, H / 2], [W / 2, -H / 2], [-W / 2, -H / 2]], -W / 2, -H / 2, W, H));
  const pocketMap = keep(pocketTex());
  const pocket = new THREE.Mesh(pocketGeo, std({ map: pocketMap, side: THREE.DoubleSide }));
  // слои разнесены с запасом: на iPhone буфер глубины грубее, близкие слои «просвечивают»
  pocket.position.z = 0.09;
  pocket.castShadow = true; pocket.receiveShadow = true;
  env.add(pocket);

  // клапан на петле вдоль верхнего края
  const hinge = new THREE.Group();
  hinge.position.set(0, H / 2, 0.1);
  env.add(hinge);
  const tip = 0.06;
  const flapPts: [number, number][] = [[-W / 2, 0], [W / 2, 0], [tip, -FH + tip * 0.6], [0, -FH], [-tip, -FH + tip * 0.6]];
  const flapGeo = keep(shapeGeo(flapPts, -W / 2, -FH, W, FH));
  const flapMap = keep(flapTex());
  const flapOut = new THREE.Mesh(flapGeo, std({ map: flapMap, side: THREE.FrontSide }));
  const flapIn = new THREE.Mesh(flapGeo, std({ map: lining, side: THREE.BackSide, roughness: 0.8 }));
  flapOut.castShadow = true; flapOut.receiveShadow = true;
  flapIn.castShadow = true;
  hinge.add(flapOut, flapIn);

  // сургучная печать на кончике клапана
  const sealMap = keep(sealTex());
  const sealMat = std({ map: sealMap, roughness: 0.38, transparent: true });
  const sealSide = std({ color: 0x7d1a13, roughness: 0.45, transparent: true });
  const seal = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.19, 0.2, 0.05, 40)), [sealSide, sealMat, sealSide]);
  seal.rotation.x = Math.PI / 2;
  seal.position.set(0, -FH + 0.06, 0.03);
  seal.castShadow = true;
  hinge.add(seal);

  // сложенный лист
  const lw = W * 0.9;
  let lh = 1, letterY0 = 0;
  const letterMap = keep(letterTex(2));
  const letter = new THREE.Mesh(keep(new THREE.BoxGeometry(1, 1, 0.012)), std({ map: letterMap, roughness: 0.95 }));
  const setAspect = (a: number) => {
    lh = Math.min(lw / a, H - 0.14);
    letterY0 = -H / 2 + 0.07 + lh / 2;
    letter.scale.set(lw, lh, 1);
    letter.position.set(0, letterY0, 0.04);
  };
  setAspect(letterAspect);
  letter.castShadow = true; letter.receiveShadow = true;
  root.add(letter);

  let vw = 1, vh = 1;
  const layout = () => {
    vw = canvas.clientWidth || innerWidth; vh = canvas.clientHeight || innerHeight;
    renderer.setSize(vw, vh, false);
    cam.aspect = vw / vh;
    // конверт занимает ~80% ширины экрана
    const dist = (W / 0.8) / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect);
    cam.position.set(0, 0, dist);
    // узкий диапазон глубины — точнее буфер глубины
    cam.near = Math.max(0.1, dist - 4); cam.far = dist + 4;
    cam.lookAt(0, 0, 0);
    cam.updateProjectionMatrix();
  };
  const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(layout);
  ro?.observe(canvas);
  layout();

  try { verifyGl(renderer, scene, cam); } catch (e) { disposables.forEach((d) => d.dispose()); renderer.dispose(); throw e; }

  let openedAt = -1;
  const t0 = performance.now();
  let raf = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const time = (now - t0) / 1000;
    // появление: конверт поднимается из коробки
    const intro = easeOut(time / 1.1);
    const t = openedAt < 0 ? -1 : (now - openedAt) / 1000 * speed;

    // покой: конверт парит и чуть поворачивается к свету
    const calm = openedAt < 0 ? 1 : 1 - ease(seg(t, 0, 0.6));
    root.position.y = calm * Math.sin(time * 1.2) * 0.04 - (1 - intro) * 1.4;
    root.scale.setScalar(0.7 + 0.3 * intro);
    root.rotation.x = -0.18 * calm + 0.0;
    root.rotation.y = calm * Math.sin(time * 0.7) * 0.12;
    root.rotation.z = calm * Math.sin(time * 0.9 + 1) * 0.02;

    if (t >= 0) {
      // печать отрывается
      const ps = seg(t, 0, 0.45);
      seal.position.z = 0.03 + easeOut(ps) * 0.25;
      seal.position.y = -FH + 0.06 - easeIn(ps) * 0.5;
      seal.rotation.z = ps * 1.2;
      sealMat.opacity = sealSide.opacity = 1 - ease(seg(t, 0.2, 0.45));
      seal.visible = t < 0.45;
      // клапан: вперёд и вверх через петлю, в конце чуть заваливается назад
      const fo = ease(seg(t, 0.3, 1.25));
      hinge.rotation.x = -Math.PI * 1.04 * fo;
      // петля — у задней стенки: открытый клапан уходит за лист, а не режет его полосой
      hinge.position.z = 0.1 - 0.095 * fo;
      // лист поднимается из кармана
      const up = easeOut(seg(t, 1.1, 2.05));
      letter.position.y = letterY0 + up * (H * 0.5 + lh * 0.62 - (letterY0 + H / 2) + 0.1);
      // конверт уходит вниз, лист летит вперёд к центру
      const away = easeIn(seg(t, 2.0, 2.85));
      env.position.y = -away * 3.2;
      env.rotation.z = away * 0.12;
      const fly = ease(seg(t, 2.0, 2.9));
      letter.position.y = letter.position.y * (1 - fly);
      letter.position.z = 0.04 + fly * 0.6;
    }
    renderer.render(scene, cam);
  };
  raf = requestAnimationFrame(frame);

  return {
    open() { if (openedAt < 0) openedAt = performance.now(); },
    setAspect,
    letterPx() {
      const z = 0.64, d = cam.position.z;
      const visW = 2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.aspect * (d - z);
      return (lw / visW) * vw;
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro?.disconnect();
      disposables.forEach((d) => d.dispose());
      // без forceContextLoss: React может пересоздать сцену на том же canvas
      renderer.dispose();
    },
  };
}
