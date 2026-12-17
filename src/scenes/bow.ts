/**
 * Экран 6: коробка с золотым бантом. Перенос spikes/bow/index.html (последняя версия):
 * полая коробка с дном, хвосты ленты на verlet-физике, развязывание, крышка улетает,
 * изнутри свет и искры.
 */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { createSelfHelp } from '../lib/selfHelp';
import { prefersReducedMotion, type Quality, type SceneHandle, verifyGl } from './types';

const V = THREE.Vector3;
const ease = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const R = Math.random;

export interface BowOpts {
  onUntied: () => void;
  onBoxOpen: () => void;
  finaleOnly?: boolean;
  onTouch?: () => void;
  /** через сколько секунд без касаний развязать самому */
  autoUntieAfter?: number;
}
export type BowHandle = SceneHandle & { tailPoint(): { x: number; y: number } | null; isUntied(): boolean };

export async function createBowScene(canvas: HTMLCanvasElement, opts: BowOpts): Promise<BowHandle> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const reduced = prefersReducedMotion();

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.35;

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
  const camBase = new V(0, 3.7, 5.3), camTargetBase = new V(0, 0.78, 0.2);
  const camPos = camBase.clone(), camTarget = camTargetBase.clone();
  let W = 1, H = 1;
  const resize = () => {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    const dist = camBase.distanceTo(camTargetBase);
    camera.fov = THREE.MathUtils.clamp((2 * Math.atan(1.5 / (dist * camera.aspect)) * 180) / Math.PI, 30, 62);
    camera.updateProjectionMatrix();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();

  /* свет */
  const key = new THREE.DirectionalLight(0xffd3a0, 3.1);
  key.position.set(-3, 6.5, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 1, far: 20 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffa860, 2.0); rim.position.set(3.5, 3, -5); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xffe6cc, 0x2a1810, 0.25));
  const inner = new THREE.PointLight(0xffc46a, 0, 7, 1.4); inner.position.set(0, 0.55, 0); scene.add(inner);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.5 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);

  /* текстуры */
  const disposables: { dispose(): void }[] = [envTex, pmrem];
  const canvasTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, srgb = true) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d')!, w, h);
    const t = new THREE.CanvasTexture(c);
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    disposables.push(t);
    return t;
  };
  const kraft = canvasTex(1024, 1024, (g, w, h) => {
    g.fillStyle = '#b48858'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      const x = R() * w, y = R() * h, r = 60 + R() * 200, dark = R() < 0.5;
      const gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, dark ? 'rgba(80,52,25,.13)' : 'rgba(235,195,145,.12)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r);
    }
    for (let i = 0; i < 11000; i++) {
      const x = R() * w, y = R() * h, len = 4 + R() * 18, a = (R() - 0.5) * 0.7 + 0.25;
      g.strokeStyle = R() < 0.5 ? `rgba(70,44,18,${0.07 + R() * 0.18})` : `rgba(240,210,168,${0.05 + R() * 0.14})`;
      g.lineWidth = 0.5 + R() * 0.9;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * len, y + Math.sin(a) * len); g.stroke();
    }
    for (let i = 0; i < 6000; i++) { g.fillStyle = `rgba(45,28,12,${R() * 0.3})`; g.fillRect(R() * w, R() * h, 1.3, 1.3); }
  });
  const satin = canvasTex(512, 64, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y++) { g.fillStyle = `rgba(130,95,40,${0.02 + R() * 0.04})`; g.fillRect(0, y, w, 1); }
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(110,70,20,.5)'); gr.addColorStop(0.07, 'rgba(110,70,20,0)');
    gr.addColorStop(0.93, 'rgba(110,70,20,0)'); gr.addColorStop(1, 'rgba(110,70,20,.5)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const labelTex = canvasTex(512, 256, (g, w, h) => {
    g.fillStyle = '#f2ebde'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#3a2a1e';
    g.font = '600 33px Georgia, serif'; g.fillText('БРАТСК · ДОСТАВЛЕНО', 22, 68);
    g.font = '500 24px monospace'; g.fillText('ДАНАНГ → БРАТСК', 28, 118);
    g.fillText('31·XII·2026  FRAGILE', 28, 152);
    for (let x = 28; x < 480; x += 3 + ((R() * 5) | 0)) g.fillRect(x, 175, 1 + ((R() * 3) | 0), 52);
  });
  const dotTex = canvasTex(64, 64, (g) => {
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,240,1)'); gr.addColorStop(0.25, 'rgba(255,215,140,.8)'); gr.addColorStop(1, 'rgba(255,170,60,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  });

  /* материалы */
  const kraftMat = new THREE.MeshStandardMaterial({ map: kraft, bumpMap: kraft, bumpScale: 1.2, roughness: 0.88 });
  const ribbonMat = new THREE.MeshPhysicalMaterial({
    color: 0xc99335, map: satin, roughness: 0.28, metalness: 0.45,
    sheen: 1, sheenColor: new THREE.Color(0xfff0c4), sheenRoughness: 0.3,
    clearcoat: 0.4, clearcoatRoughness: 0.25, anisotropy: 0.7, side: THREE.DoubleSide,
  });
  const bandMat = ribbonMat.clone(); bandMat.transparent = true;
  disposables.push(kraftMat, ribbonMat, bandMat);

  /* коробка: полое основание с дном и крышка */
  const BASE_H = 1.26, LID_Y0 = 1.12, TOP = 1.422, WALL = 0.045;
  const box = new THREE.Group(); scene.add(box);
  const baseParts: [number, number, number, number, number, number][] = [
    [2, WALL, 2, 0, WALL / 2, 0],
    [2, BASE_H, WALL, 0, BASE_H / 2, 1 - WALL / 2],
    [2, BASE_H, WALL, 0, BASE_H / 2, -1 + WALL / 2],
    [WALL, BASE_H, 2 - 2 * WALL, 1 - WALL / 2, BASE_H / 2, 0],
    [WALL, BASE_H, 2 - 2 * WALL, -1 + WALL / 2, BASE_H / 2, 0],
  ];
  for (const [w, h, d, x, y, z] of baseParts) {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.012), kraftMat);
    m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; box.add(m);
  }
  const innerMat = new THREE.MeshStandardMaterial({ map: kraft, color: 0xa88a66, roughness: 0.9, side: THREE.BackSide });
  disposables.push(innerMat);
  const inner2 = new THREE.Mesh(new THREE.BoxGeometry(2 - 2 * WALL - 0.002, BASE_H - WALL, 2 - 2 * WALL - 0.002), innerMat);
  inner2.position.y = WALL + (BASE_H - WALL) / 2; inner2.receiveShadow = true; box.add(inner2);

  const lidPivot = new THREE.Group(); lidPivot.position.set(0, 1.42, -1.035); box.add(lidPivot);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(2.07, 0.3, 2.07, 3, 0.03), kraftMat);
  lid.position.set(0, -0.15, 1.035); lid.castShadow = lid.receiveShadow = true; lidPivot.add(lid);

  const labelMat = new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.7 });
  disposables.push(labelMat);
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.39), labelMat);
  label.position.set(0.56, 0.5, 1.003); label.rotation.z = -0.04; label.receiveShadow = true; box.add(label);

  const bands: THREE.Mesh[] = [];
  const band = (geo: THREE.BufferGeometry, parent: THREE.Object3D, y: number) => {
    const m = new THREE.Mesh(geo, bandMat); m.position.y = y; m.receiveShadow = true; parent.add(m); bands.push(m);
  };
  band(new THREE.BoxGeometry(2.012, 1.12, 0.32), box, 0.56);
  band(new THREE.BoxGeometry(0.32, 1.12, 2.012), box, 0.56);
  band(new THREE.BoxGeometry(2.084, 0.304, 0.32), lid, 0);
  band(new THREE.BoxGeometry(0.32, 0.304, 2.084), lid, 0);

  const glowMat = new THREE.MeshBasicMaterial({ map: dotTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
  disposables.push(glowMat);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), glowMat);
  glow.rotation.x = -Math.PI / 2; glow.position.y = WALL + 0.01; glow.scale.setScalar(0.72); scene.add(glow);

  /* лента-полоса с параллельным переносом */
  class Strip {
    n: number; w: number; wf: ((t: number) => number) | null = null;
    pos: Float32Array; geo: THREE.BufferGeometry; mesh: THREE.Mesh;
    private T = new V(); private S = new V();
    constructor(n: number, width: number, mat: THREE.Material, uLen = 1) {
      this.n = n; this.w = width;
      const g = new THREE.BufferGeometry();
      this.pos = new Float32Array(n * 6);
      const uv = new Float32Array(n * 4), idx: number[] = [];
      for (let i = 0; i < n; i++) {
        const u = (i / (n - 1)) * uLen;
        uv.set([u, 0, u, 1], i * 4);
        if (i < n - 1) { const a = 2 * i; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
      }
      g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setIndex(idx);
      this.geo = g;
      this.mesh = new THREE.Mesh(g, mat);
      this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false;
    }
    update(pts: THREE.Vector3[], side0: THREE.Vector3) {
      const T = this.T, S = this.S.copy(side0), n = this.n;
      for (let i = 0; i < n; i++) {
        if (i < n - 1) T.subVectors(pts[i + 1], pts[i]); else T.subVectors(pts[i], pts[i - 1]);
        if (T.lengthSq() < 1e-10) continue;
        T.normalize();
        const prev = S.clone();
        S.addScaledVector(T, -S.dot(T));
        if (S.lengthSq() < 1e-8) S.copy(prev); else S.normalize();
        const hw = this.w * 0.5 * (this.wf ? this.wf(i / (n - 1)) : 1), p = pts[i], o = i * 6;
        this.pos[o] = p.x - S.x * hw; this.pos[o + 1] = p.y - S.y * hw; this.pos[o + 2] = p.z - S.z * hw;
        this.pos[o + 3] = p.x + S.x * hw; this.pos[o + 4] = p.y + S.y * hw; this.pos[o + 5] = p.z + S.z * hw;
      }
      this.geo.attributes.position.needsUpdate = true;
      this.geo.computeVertexNormals();
      this.geo.computeBoundingSphere();
    }
  }

  /* узел и петли */
  const knotC = new V(0, TOP + 0.085, 0);
  const knot = new Strip(26, 0.23, ribbonMat, 1);
  {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i < 26; i++) { const a = (i / 25) * Math.PI * 2; pts.push(new V(0, Math.sin(a) * 0.085, Math.cos(a) * 0.11)); }
    knot.update(pts, new V(1, 0, 0));
    knot.mesh.position.copy(knotC); scene.add(knot.mesh);
  }
  const LN = 44;
  const loops = [-1, 1].map((sign) => {
    const s = new Strip(LN, 0.3, ribbonMat, 3) as Strip & { sign: number; pts: THREE.Vector3[]; yaw: number; scale: number };
    s.sign = sign; s.pts = Array.from({ length: LN }, () => new V());
    s.yaw = sign < 0 ? 0.32 : 0.16; s.scale = 1;
    scene.add(s.mesh);
    return s;
  });
  const sway = { z: 0, vz: 0, x: 0, vx: 0 };
  const swayQ = new THREE.Quaternion(), swayE = new THREE.Euler();
  const updateLoops = (time: number) => {
    swayE.set(sway.x, 0, sway.z); swayQ.setFromEuler(swayE);
    for (const s of loops) {
      s.mesh.visible = s.scale > 0.02;
      if (!s.mesh.visible) continue;
      const L = 0.8 * s.scale, Hh = 0.78 * s.scale, tilt = 0.5 + Math.sin(time * 1.1 + s.sign) * 0.015;
      const ct = Math.cos(tilt), st = Math.sin(tilt), cy = Math.cos(s.yaw), sy = Math.sin(s.yaw);
      for (let i = 0; i < LN; i++) {
        const th = (i / (LN - 1)) * Math.PI * 2, k = (1 - Math.cos(th)) / 2;
        const x = L * k, y = Hh * 0.5 * Math.sin(th) * (0.3 + 0.7 * k);
        const xr = x * ct - y * st, yr = x * st + y * ct + 0.015;
        s.pts[i].set(s.sign * xr * cy, yr, -xr * sy).applyQuaternion(swayQ).add(knotC);
      }
      s.update(s.pts, new V(0, 0, 1));
    }
    knot.mesh.quaternion.copy(swayQ);
  };

  /* столкновения ленты: лента никогда не попадает внутрь коробки */
  let lidOn = true;
  const pushOut = (p: THREE.Vector3, x0: number, x1: number, y0: number, y1: number, z0: number, z1: number, sides = false) => {
    const e = 0.008;
    if (p.x < x0 - e || p.x > x1 + e || p.y < y0 - e || p.y > y1 + e || p.z < z0 - e || p.z > z1 + e) return false;
    const d = [p.x - (x0 - e), x1 + e - p.x, p.y - (y0 - e), y1 + e - p.y, p.z - (z0 - e), z1 + e - p.z];
    const ids = sides ? [0, 1, 4, 5] : [0, 1, 2, 3, 4, 5];
    let m = ids[0]; for (const i of ids) if (d[i] < d[m]) m = i;
    if (m === 0) p.x = x0 - e; else if (m === 1) p.x = x1 + e;
    else if (m === 2) p.y = y0 - e; else if (m === 3) p.y = y1 + e;
    else if (m === 4) p.z = z0 - e; else p.z = z1 + e;
    return true;
  };
  const collide = (p: THREE.Vector3) => {
    let hit = false;
    if (lidOn) hit = pushOut(p, -1.042, 1.042, LID_Y0, TOP, -1.042, 1.042) || hit;
    hit = pushOut(p, -1.006, 1.006, 0, BASE_H, -1.006, 1.006, !lidOn) || hit;
    if (p.y < 0.006) { p.y = 0.006; hit = true; }
    return hit;
  };

  /* хвосты: verlet */
  const STEP = 1 / 60, TN = 28;
  class Tail {
    sign: number; len = 2.25; rest0: number; extra = 0; pinned = true; grab = -1; target = new V();
    anchorOff: THREE.Vector3; anchor: THREE.Vector3; p: THREE.Vector3[] = []; q: THREE.Vector3[] = []; strip: Strip;
    constructor(sign: number) {
      this.sign = sign; this.rest0 = this.len / (TN - 1);
      this.anchorOff = new V(sign * 0.06, -0.075, 0.075);
      this.anchor = knotC.clone().add(this.anchorOff);
      const d = new V(sign * 0.5, 0, 1).normalize();
      for (let i = 0; i < TN; i++) {
        const v = this.anchor.clone().addScaledVector(d, this.rest0 * i); v.y = TOP + 0.006;
        this.p.push(v); this.q.push(v.clone());
      }
      this.strip = new Strip(TN, 0.22, ribbonMat, 5);
      this.strip.wf = (t) => (t > 0.985 ? 0.55 : 1);
      scene.add(this.strip.mesh);
    }
    step(dt: number, time: number, g: THREE.Vector3) {
      const { p, q } = this, n = TN, damp = 0.985;
      if (this.pinned) this.anchor.copy(this.anchorOff).applyQuaternion(swayQ).add(knotC);
      for (let i = 0; i < n; i++) {
        if (i === 0 && this.pinned) continue;
        if (i === this.grab) continue;
        const P = p[i], Q = q[i];
        const vx = (P.x - Q.x) * damp, vy = (P.y - Q.y) * damp, vz = (P.z - Q.z) * damp;
        Q.copy(P);
        const wind = Math.sin(time * 1.3 + i * 0.25) * 0.25 * (i / n);
        P.x += vx + (g.x + wind) * dt * dt; P.y += vy + g.y * dt * dt; P.z += vz + g.z * dt * dt;
      }
      if (this.grab >= 0) { const Gp = p[this.grab]; q[this.grab].copy(Gp); Gp.lerp(this.target, 0.55); }
      const rest = this.rest0 * (1 + this.extra);
      const tmp = new V();
      for (let it = 0; it < 14; it++) {
        if (this.pinned) p[0].copy(this.anchor);
        for (let i = 0; i < n - 1; i++) {
          const a = p[i], b = p[i + 1];
          tmp.subVectors(b, a); const d = tmp.length() || 1e-6, diff = (d - rest) / d;
          const wa = (i === 0 && this.pinned) || i === this.grab ? 0 : 1;
          const wb = i + 1 === this.grab ? 0 : 1;
          const sum = wa + wb; if (!sum) continue;
          a.addScaledVector(tmp, (diff * wa) / sum); b.addScaledVector(tmp, (-diff * wb) / sum);
        }
        for (let i = 0; i < n - 2; i++) {
          const a = p[i], c = p[i + 2];
          tmp.subVectors(c, a); const d = tmp.length() || 1e-6, want = rest * 1.94;
          if (d < want) {
            const diff = ((d - want) / d) * 0.35;
            const wa = (i === 0 && this.pinned) || i === this.grab ? 0 : 1, wc = i + 2 === this.grab ? 0 : 1;
            a.addScaledVector(tmp, diff * wa * 0.5); c.addScaledVector(tmp, -diff * wc * 0.5);
          }
        }
        for (let i = 0; i < n; i++) if (collide(p[i])) q[i].lerp(p[i], 0.22);
      }
    }
    render() { this.strip.update(this.p, this.side()); }
    side() {
      const t = new V().subVectors(this.p[1], this.p[0]).normalize();
      const s = new V().crossVectors(t, new V(0, 1, 0));
      return s.lengthSq() < 1e-6 ? new V(1, 0, 0) : s.normalize();
    }
  }
  const tails = [new Tail(-1), new Tail(1)];
  const G = new V(0, -6, 0);
  for (let i = 0; i < 240; i++) tails.forEach((t) => t.step(STEP, i * STEP, G));

  /* искры */
  const SP = reduced ? 130 : 520;
  const spPos = new Float32Array(SP * 3), spCol = new Float32Array(SP * 3);
  const spVel = new Float32Array(SP * 3), spLife = new Float32Array(SP), spMax = new Float32Array(SP);
  const spGeo = new THREE.BufferGeometry();
  spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3));
  spGeo.setAttribute('color', new THREE.BufferAttribute(spCol, 3));
  const spMat = new THREE.PointsMaterial({ size: 0.085, map: dotTex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  disposables.push(spGeo, spMat);
  const sparks = new THREE.Points(spGeo, spMat);
  sparks.frustumCulled = false; scene.add(sparks);
  let spCursor = 0;
  const emit = (k: number) => {
    for (let j = 0; j < k; j++) {
      const i = spCursor++ % SP, o = i * 3;
      spPos[o] = (R() - 0.5) * 1.6; spPos[o + 1] = 0.2 + R() * 0.8; spPos[o + 2] = (R() - 0.5) * 1.6;
      spVel[o] = (R() - 0.5) * 0.9; spVel[o + 1] = 1.1 + R() * 2.4; spVel[o + 2] = (R() - 0.5) * 0.9;
      spMax[i] = spLife[i] = 1.4 + R() * 1.8;
    }
  };
  const updateSparks = (dt: number, time: number) => {
    for (let i = 0; i < SP; i++) {
      const o = i * 3;
      if (spLife[i] <= 0) { spCol[o] = spCol[o + 1] = spCol[o + 2] = 0; continue; }
      spLife[i] -= dt;
      spVel[o] *= 0.99; spVel[o + 1] = spVel[o + 1] * 0.985 - 0.15 * dt; spVel[o + 2] *= 0.99;
      spVel[o] += Math.sin(time * 2 + i) * 0.4 * dt;
      spPos[o] += spVel[o] * dt; spPos[o + 1] += spVel[o + 1] * dt; spPos[o + 2] += spVel[o + 2] * dt;
      const f = clamp01(spLife[i] / spMax[i]) * (0.6 + 0.4 * Math.sin(time * 18 + i * 7));
      spCol[o] = f; spCol[o + 1] = f * 0.82; spCol[o + 2] = f * 0.5;
    }
    spGeo.attributes.position.needsUpdate = true; spGeo.attributes.color.needsUpdate = true;
  };

  /* касания */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane();
  let grab: { t: Tail; i: number; start: THREE.Vector3 } | null = null;
  let pull = 0, pullSide = 1, untieT = -1, boxOpenSent = false;
  const setNdc = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / W) * 2 - 1, -((e.clientY - r.top) / H) * 2 + 1);
    ray.setFromCamera(ndc, camera);
  };
  const screenOf = (v: THREE.Vector3): [number, number] => {
    const s = v.clone().project(camera);
    return [((s.x + 1) / 2) * W, ((1 - s.y) / 2) * H];
  };
  const pickTail = (e: PointerEvent) => {
    const hits = ray.intersectObjects(tails.map((t) => t.strip.mesh));
    let best: { t: Tail; i: number } | null = null;
    if (hits.length) {
      const t = tails.find((tt) => tt.strip.mesh === hits[0].object)!;
      let bi = 8, bd = Infinity;
      for (let i = 8; i < TN; i++) { const d = t.p[i].distanceTo(hits[0].point); if (d < bd) { bd = d; bi = i; } }
      best = { t, i: bi };
    } else {
      const r = canvas.getBoundingClientRect();
      let bd = 80;
      for (const t of tails) for (let i = 8; i < TN; i++) {
        const [x, y] = screenOf(t.p[i]); const d = Math.hypot(x - (e.clientX - r.left), y - (e.clientY - r.top));
        if (d < bd) { bd = d; best = { t, i }; }
      }
    }
    return best;
  };
  const untie = () => {
    if (untieT >= 0) return;
    untieT = 0;
    if ('vibrate' in navigator) try { navigator.vibrate(15); } catch { /* iOS */ }
    opts.onUntied();
  };
  const onDown = (e: PointerEvent) => {
    setNdc(e);
    if (untieT >= 0) return;
    const hit = pickTail(e);
    if (hit) {
      help.progress(); opts.onTouch?.();
      try { canvas.setPointerCapture(e.pointerId); } catch { /* синтетика */ }
      const { t, i } = hit;
      const n = new V(); camera.getWorldDirection(n).negate();
      plane.setFromNormalAndCoplanarPoint(n, t.p[i]);
      grab = { t, i, start: t.p[i].clone() }; t.grab = i; t.target.copy(t.p[i]); pullSide = t.sign;
    } else {
      sway.vz += (R() - 0.5) * 2.2; sway.vx += (R() - 0.5) * 1.2;
      tails.forEach((t) => { for (let i = 4; i < TN; i++) t.q[i].x -= (R() - 0.5) * 0.02; });
    }
  };
  const onMove = (e: PointerEvent) => {
    if (!grab) return;
    help.progress(); opts.onTouch?.(); setNdc(e);
    const hitP = new V();
    if (!ray.ray.intersectPlane(plane, hitP)) return;
    hitP.y = Math.max(hitP.y, 0.03);
    grab.t.target.copy(hitP);
    if (untieT < 0) {
      pull = clamp01(hitP.distanceTo(grab.start) / 1.6);
      if (pull >= 0.999) untie();
    }
  };
  const release = () => {
    if (!grab) return;
    grab.t.grab = -1; grab = null;
    if (untieT < 0 && pull > 0.45) untie();
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);

  /* шаг симуляции */
  let acc = 0, time = 0;
  const help = createSelfHelp(opts.autoUntieAfter ?? 20);
  const update = (dt: number, withSparks: boolean) => {
    time += dt;
    if (untieT < 0 && !grab && help.tick(dt)) untie();
    sway.vz += (-40 * sway.z - 4.5 * sway.vz) * dt;
    sway.vx += (-40 * sway.x - 4.5 * sway.vx) * dt;
    sway.z += sway.vz * dt; sway.x += sway.vx * dt;

    if (!grab && untieT < 0) pull += (0 - pull) * Math.min(1, dt * 5);
    if (untieT < 0) {
      for (const s of loops) s.scale = 1 - (s.sign === pullSide ? 0.82 : 0.3) * pull;
      for (const t of tails) t.extra = t.sign === pullSide ? pull * 0.7 : pull * 0.15;
      const ks = 1 - 0.22 * pull; knot.mesh.scale.set(ks, ks, ks);
    } else {
      untieT += dt; const u = untieT;
      const k = 1 - ease(u / 0.45);
      for (const s of loops) s.scale = Math.min(s.scale, k);
      knot.mesh.scale.setScalar(Math.max(0.001, 0.78 * k));
      knot.mesh.visible = k > 0.02;
      if (u > 0.12 && tails[0].pinned) tails.forEach((t) => {
        t.pinned = false; t.extra = 0.2;
        for (let i = 0; i < TN; i++) { t.q[i].x -= t.sign * (0.026 * (1 - i / TN) + 0.008); t.q[i].z -= 0.006 * (1 - i / TN); }
        t.q[0].y -= 0.02;
      });
      const bf = ease((u - 0.15) / 0.7);
      bandMat.opacity = 1 - bf; bands.forEach((b) => { b.visible = bf < 0.99; b.scale.setScalar(1 + bf * 0.03); });
      const cm = ease((u - 1.0) / 1.3);
      camPos.lerpVectors(camBase, new V(0, 5.0, 4.3), cm);
      camTarget.lerpVectors(camTargetBase, new V(0, 1.0, 0.1), cm);
      const lo = ease((u - 1.7) / 1.1);
      lidPivot.rotation.x = -0.9 * lo; lidPivot.position.y = 1.42 + lo * lo * 4.2; lidPivot.position.z = -1.035 - lo * 1.6;
      lid.visible = lo < 0.999;
      if (u > 1.75) lidOn = false;
      const gl = ease((u - 1.85) / 0.9);
      glowMat.opacity = gl * (0.9 + 0.1 * Math.sin(time * 3));
      inner.intensity = gl * 9;
      if (withSparks && u > 1.95 && u < 4.2) emit(u < 2.4 ? 9 : 3);
      if (withSparks && u > 4.2 && R() < (reduced ? 0.1 : 0.4)) emit(1); // мерцание из коробки дальше
      if (!boxOpenSent && u > 2.3) { boxOpenSent = true; opts.onBoxOpen(); }
    }
    acc += dt; let n = 0;
    while (acc >= STEP && n < 3) { tails.forEach((t) => t.step(STEP, time, G)); acc -= STEP; n++; }
    if (n === 3) acc = 0;
  };

  // сразу к финалу: прокручиваем развязывание без отрисовки
  if (opts.finaleOnly) {
    untieT = 0; boxOpenSent = true;
    for (let i = 0; i < 300; i++) update(1 / 60, false);
    emit(40);
  }

  let raf = 0, lastT = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - (lastT || now)) / 1000, 0.05); lastT = now;
    update(dt, true);
    updateLoops(time);
    tails.forEach((t) => t.render());
    updateSparks(dt, time);
    camera.position.copy(camPos);
    camera.lookAt(camTarget);
    renderer.render(scene, camera);
  };
  updateLoops(0); tails.forEach((t) => t.render());
  camera.position.copy(camPos); camera.lookAt(camTarget);
  try { verifyGl(renderer, scene, camera); } catch (e) { renderer.dispose(); throw e; }

  return {
    tailPoint() {
      if (untieT >= 0) return null;
      const [x, y] = screenOf(tails[1].p[TN - 4]);
      return { x, y };
    },
    isUntied: () => untieT >= 0,
    start() { if (!raf) { lastT = 0; raf = requestAnimationFrame(frame); } },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    setQuality(q: Quality) {
      if (q !== 'low') return;
      renderer.setPixelRatio(1);
      renderer.shadowMap.enabled = false;
      key.castShadow = false;
      resize();
    },
    dispose() {
      cancelAnimationFrame(raf); raf = 0;
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', release);
      canvas.removeEventListener('pointercancel', release);
      scene.traverse((o) => { if ((o as THREE.Mesh).geometry) (o as THREE.Mesh).geometry.dispose(); });
      disposables.forEach((d) => d.dispose());
      renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
