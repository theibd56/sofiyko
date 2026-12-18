/**
 * Настоящая 3D-коробка для сцены льда: крафтовый картон со скруглёнными рёбрами,
 * скотч, наклейка, штемпель. Рисуется в отдельный буфер с прозрачным фоном
 * (со сглаживанием), а шейдер льда берёт этот буфер как текстуру коробки.
 */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { makeCanvas, verifyGl } from './types';

const R = Math.random;
const DIM = { w: 1.5, h: 1.05, d: 1.15 };

function kraft(w: number, h: number, shade = 1): { c: HTMLCanvasElement; g: CanvasRenderingContext2D } {
  const c = makeCanvas(w, h), g = c.getContext('2d')!;
  const base = g.createLinearGradient(0, 0, w, h);
  base.addColorStop(0, `rgb(${206 * shade},${164 * shade},${112 * shade})`);
  base.addColorStop(1, `rgb(${186 * shade},${144 * shade},${96 * shade})`);
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  // волокна картона
  for (let i = 0; i < (w * h) / 180; i++) {
    g.fillStyle = R() < 0.5 ? `rgba(90,55,20,${R() * 0.09})` : `rgba(255,230,190,${R() * 0.07})`;
    g.fillRect(R() * w, R() * h, 1 + R() * 26, 1 + (R() < 0.1 ? 1 : 0));
  }
  // пятна и потёртости
  for (let i = 0; i < 14; i++) {
    const x = R() * w, y = R() * h, r = 20 + R() * 70;
    const sp = g.createRadialGradient(x, y, 0, x, y, r);
    sp.addColorStop(0, `rgba(110,70,30,${0.04 + R() * 0.05})`); sp.addColorStop(1, 'rgba(110,70,30,0)');
    g.fillStyle = sp; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // края темнее: картон затёрт по рёбрам
  const e = g.createLinearGradient(0, 0, 0, h);
  e.addColorStop(0, 'rgba(80,50,20,.16)'); e.addColorStop(0.08, 'rgba(80,50,20,0)');
  e.addColorStop(0.92, 'rgba(80,50,20,0)'); e.addColorStop(1, 'rgba(80,50,20,.2)');
  g.fillStyle = e; g.fillRect(0, 0, w, h);
  const e2 = g.createLinearGradient(0, 0, w, 0);
  e2.addColorStop(0, 'rgba(80,50,20,.14)'); e2.addColorStop(0.06, 'rgba(80,50,20,0)');
  e2.addColorStop(0.94, 'rgba(80,50,20,0)'); e2.addColorStop(1, 'rgba(80,50,20,.14)');
  g.fillStyle = e2; g.fillRect(0, 0, w, h);
  return { c, g };
}

function tape(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const t = g.createLinearGradient(x, y, x + w, y + h);
  t.addColorStop(0, 'rgba(238,214,160,.62)'); t.addColorStop(0.5, 'rgba(250,232,190,.5)'); t.addColorStop(1, 'rgba(232,206,150,.62)');
  g.fillStyle = t; g.fillRect(x, y, w, h);
  g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, y, w, Math.max(2, h * 0.08));
}

function frontTex(): HTMLCanvasElement {
  const W = 768, H = 540, { c, g } = kraft(W, H);
  tape(g, W / 2 - 46, 0, 92, 150); // скотч с крышки на фронт
  // наклейка
  g.save(); g.translate(70, 230); g.rotate(-0.035);
  g.shadowColor = 'rgba(60,35,10,.35)'; g.shadowBlur = 8; g.shadowOffsetY = 3;
  g.fillStyle = '#f4eee2'; g.fillRect(0, 0, 330, 150);
  g.shadowColor = 'transparent';
  g.fillStyle = '#3a2a20'; g.font = '600 30px Inter, sans-serif'; g.fillText('ДАНАНГ → БРАТСК', 20, 48);
  g.font = '500 17px Inter, sans-serif'; g.globalAlpha = 0.7; g.fillText('ПОСЫЛКА · PARCEL', 20, 76); g.globalAlpha = 1;
  for (let x = 20; x < 310; x += 3 + (R() * 4 | 0)) g.fillRect(x, 92, R() < 0.5 ? 2 : 3, 40);
  g.restore();
  // почтовый штемпель
  g.save(); g.translate(560, 340); g.rotate(0.25);
  g.strokeStyle = 'rgba(40,60,120,.55)'; g.fillStyle = 'rgba(40,60,120,.55)'; g.lineWidth = 4;
  g.beginPath(); g.arc(0, 0, 82, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 64, 0, Math.PI * 2); g.stroke();
  g.font = '700 22px Inter, sans-serif'; g.textAlign = 'center'; g.fillText('VIỆT NAM', 0, -12); g.fillText('ĐÀ NẴNG', 0, 22);
  for (let i = 0; i < 4; i++) { g.fillRect(100, -30 + i * 18, 120, 3); }
  g.restore();
  // «хрупкое»
  g.fillStyle = 'rgba(150,40,30,.6)'; g.font = '700 26px Inter, sans-serif'; g.fillText('ХРУПКОЕ', 80, 470);
  return c;
}

function sideTex(): HTMLCanvasElement {
  const W = 600, H = 540, { c, g } = kraft(W, H, 0.97);
  tape(g, 0, 0, W, 70); // скотч вдоль верхнего ребра
  // «этой стороной вверх»
  g.strokeStyle = 'rgba(40,25,15,.55)'; g.fillStyle = 'rgba(40,25,15,.55)'; g.lineWidth = 7;
  for (const x of [250, 330]) {
    g.beginPath(); g.moveTo(x, 330); g.lineTo(x, 215); g.stroke();
    g.beginPath(); g.moveTo(x - 24, 240); g.lineTo(x, 200); g.lineTo(x + 24, 240); g.closePath(); g.fill();
  }
  g.fillRect(222, 345, 136, 6);
  return c;
}

function topTex(): HTMLCanvasElement {
  const W = 768, H = 600, { c, g } = kraft(W, H, 1.04);
  // шов между клапанами и скотч по нему
  tape(g, W / 2 - 46, 0, 92, H);
  g.fillStyle = 'rgba(70,40,15,.35)'; g.fillRect(W / 2 - 1, 0, 2, H);
  return c;
}

function tex(c: HTMLCanvasElement): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function buildBox() {
  const front = tex(frontTex()), side = tex(sideTex()), top = tex(topTex());
  const plain = tex(kraft(256, 256, 0.9).c);
  const m = (map: THREE.Texture) => new THREE.MeshStandardMaterial({ map, roughness: 0.92, metalness: 0 });
  // порядок граней BoxGeometry: +x, -x, +y, -y, +z, -z
  const mats = [m(side), m(plain), m(top), m(plain), m(front), m(plain)];
  const geo = new RoundedBoxGeometry(DIM.w, DIM.h, DIM.d, 4, 0.045);
  const mesh = new THREE.Mesh(geo, mats);
  const scene = new THREE.Scene();
  scene.add(mesh);
  scene.add(new THREE.HemisphereLight(0xe4ecff, 0x6a7896, 1.35));
  const key = new THREE.DirectionalLight(0xfff1dc, 2.1); key.position.set(-2.2, 3.2, 3); scene.add(key);
  const rim = new THREE.DirectionalLight(0xbcd2ff, 0.9); rim.position.set(3, 1, -2); scene.add(rim);
  const dispose = () => {
    geo.dispose();
    mats.forEach((x) => x.dispose());
    [front, side, top, plain].forEach((x) => x.dispose());
  };
  return { scene, mesh, dispose };
}

export interface Box3D { texture: THREE.Texture; render(t: number): void; dispose(): void }

/** w×h — размер буфера; соотношение сторон совпадает с прямоугольником коробки в шейдере. */
export function createBox3D(renderer: THREE.WebGLRenderer, w: number, h: number): Box3D {
  const rt = new THREE.WebGLRenderTarget(w, h, { samples: 4, type: THREE.UnsignedByteType });
  rt.texture.generateMipmaps = false;
  rt.texture.minFilter = THREE.LinearFilter;
  const { scene, mesh, dispose } = buildBox();
  const cam = new THREE.PerspectiveCamera(26, w / h, 0.1, 50);
  cam.position.set(2.6, 2.0, 6.2);
  cam.lookAt(0, 0, 0);
  const BASE_ROT = -0.5;

  // подгоняем кадр: коробка при любом покачивании целиком в буфере, дном к нижнему краю
  cam.updateMatrixWorld();
  cam.updateProjectionMatrix();
  const box = new THREE.Box2(new THREE.Vector2(Infinity, Infinity), new THREE.Vector2(-Infinity, -Infinity));
  const v = new THREE.Vector3();
  for (const a of [BASE_ROT - 0.08, BASE_ROT, BASE_ROT + 0.08]) {
    mesh.rotation.y = a; mesh.updateMatrixWorld();
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) for (const sz of [-1, 1]) {
      v.set(sx * DIM.w / 2, sy * DIM.h / 2, sz * DIM.d / 2).applyMatrix4(mesh.matrixWorld).project(cam);
      box.expandByPoint(new THREE.Vector2(v.x, v.y));
    }
  }
  const M = 0.03; // поля в NDC
  const s = Math.min((2 - 2 * M) / (box.max.x - box.min.x), (2 - 2 * M) / (box.max.y - box.min.y));
  const tx = -(box.min.x + box.max.x) / 2 * s;
  const ty = -1 + M - box.min.y * s;
  const fit = new THREE.Matrix4().makeTranslation(tx, ty, 0).multiply(new THREE.Matrix4().makeScale(s, s, 1));
  cam.projectionMatrix.premultiply(fit);
  cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();

  return {
    texture: rt.texture,
    render(t) {
      mesh.rotation.y = BASE_ROT + Math.sin(t * 0.45) * 0.07;
      mesh.rotation.x = Math.sin(t * 0.33 + 1) * 0.012;
      const prevTarget = renderer.getRenderTarget();
      const prevAlpha = renderer.getClearAlpha();
      const prevColor = renderer.getClearColor(new THREE.Color());
      renderer.setRenderTarget(rt);
      renderer.setClearColor(0x000000, 0);
      renderer.clear();
      renderer.render(scene, cam);
      renderer.setRenderTarget(prevTarget);
      renderer.setClearColor(prevColor, prevAlpha);
    },
    dispose() {
      rt.dispose(); dispose();
    },
  };
}

export interface BoxView { pose(yaw: number, pitch: number, roll: number): void; dispose(): void }

/**
 * Та же коробка живьём на маленьком прозрачном canvas — для посылки в полёте.
 * Кадр с запасом: коробка может кувыркаться и не обрезается.
 */
export function createBoxView(canvas: HTMLCanvasElement): BoxView {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(canvas.clientWidth || 160, canvas.clientHeight || 160, false);
  renderer.setClearColor(0x000000, 0);
  const { scene, mesh, dispose } = buildBox();
  const cam = new THREE.PerspectiveCamera(24, (canvas.clientWidth || 160) / (canvas.clientHeight || 160), 0.1, 50);
  cam.position.set(0, 1.3, 5.6);
  cam.lookAt(0, 0, 0);
  try { verifyGl(renderer, scene, cam); } catch (e) { dispose(); renderer.dispose(); throw e; }
  return {
    pose(yaw, pitch, roll) {
      mesh.rotation.set(pitch, yaw, roll, 'YXZ');
      renderer.render(scene, cam);
    },
    dispose() { dispose(); renderer.dispose(); renderer.forceContextLoss(); },
  };
}
