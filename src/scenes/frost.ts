/**
 * Экран 3: иллюминатор в инее. Перенос spikes/frost/index.html.
 * Пальцем стирается иней (маска), остаются мокрые края, капли и подтёки,
 * иней медленно нарастает обратно; после ~1/3 стёртого центра дотаивает сам.
 */
import * as THREE from 'three';
import { coverCanvas, makeCanvas, prefersReducedMotion, type Quality, type SceneHandle, verifyGl } from './types';

export const ASPECT = 1.45; // высота окна / ширина
const MW = 384, MH = Math.round(384 * ASPECT);
const MAXR = 8;
const R = Math.random;
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

/** Доля очищенного эллипса в центре маски (u²/.1 + v²/.12 ≤ 1). Маска RGBA, белое = чисто. */
/** Какая доля стекла должна быть протёрта, чтобы окно открылось. Было 0.33: заканчивалось слишком быстро. */
export const REVEAL_AT = 0.58;
/** То же для CSS-версии: сколько точек протирания. */
export const FALLBACK_REVEAL_POINTS = 28;

export function clearedFraction(mask: Uint8ClampedArray, w: number, h: number): number {
  let s = 0, n = 0;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const u = (x + 0.5) / w - 0.5, v = (y + 0.5) / h - 0.5;
    if ((u * u) / 0.1 + (v * v) / 0.12 > 1) continue;
    s += mask[(y * w + x) * 4] / 255;
    n++;
  }
  return n ? s / n : 0;
}

/** Геометрия окна в CSS-пикселях: центр x, центр y (сверху), полуширина, полувысота. */
export function windowLayout(W: number, H: number) {
  const hw = Math.min(W * 0.37, H * 0.22);
  return { cx: W / 2, cy: H * 0.505, hw, hh: hw * ASPECT };
}

function frostTexture(): HTMLCanvasElement {
  const c = makeCanvas(1024, 1024), g = c.getContext('2d')!, S = 1024;
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S);
  for (let i = 0; i < 1400; i++) {
    const x = R() * S, y = R() * S, r = 10 + R() * 70;
    const b = g.createRadialGradient(x, y, 0, x, y, r);
    b.addColorStop(0, `rgba(255,255,255,${0.03 + R() * 0.05})`); b.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = b; g.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  g.lineCap = 'round';
  const branch = (x: number, y: number, a: number, len: number, depth: number): void => {
    const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len;
    g.strokeStyle = `rgba(255,255,255,${0.18 + depth * 0.1 + R() * 0.15})`;
    g.lineWidth = 0.5 + depth * 0.45;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke();
    if (depth <= 0) return;
    for (let i = 1; i <= 3; i++) {
      const t = i / 4, bx = x + (x2 - x) * t, by = y + (y2 - y) * t, l = len * (0.28 + R() * 0.22) * (1 - t * 0.4);
      branch(bx, by, a + Math.PI / 3 + (R() - 0.5) * 0.2, l, depth - 1);
      branch(bx, by, a - Math.PI / 3 + (R() - 0.5) * 0.2, l, depth - 1);
    }
  };
  for (let i = 0; i < 150; i++) branch(R() * S, R() * S, R() * Math.PI * 2, 40 + R() * 130, 3);
  for (let i = 0; i < 26000; i++) {
    g.fillStyle = `rgba(255,255,255,${R() * 0.35})`;
    const s = R() < 0.9 ? 1 : 2;
    g.fillRect(R() * S, R() * S, s, s);
  }
  return c;
}

/** Капли конденсата: нормаль в rg, покрытие в b. */
export function dropsTexture(count = 1300): HTMLCanvasElement {
  const c = makeCanvas(512, 512), g = c.getContext('2d')!, S = 512, img = g.createImageData(S, S), d = img.data;
  for (let i = 0; i < S * S; i++) { d[i * 4] = 128; d[i * 4 + 1] = 128; d[i * 4 + 2] = 0; d[i * 4 + 3] = 255; }
  for (let n = 0; n < count; n++) {
    const r = R() < 0.9 ? 1.2 + R() * 3 : 4 + R() * 5, cx = R() * S, cy = R() * S;
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const dx = (x - cx) / r, dy = (y - cy) / r, dd = dx * dx + dy * dy;
      if (dd > 1) continue;
      const px = (((y % S) + S) % S) * S + (((x % S) + S) % S);
      d[px * 4] = 128 + dx * 120; d[px * 4 + 1] = 128 - dy * 120; d[px * 4 + 2] = 255 * Math.min(1, (1 - dd) * 3);
    }
  }
  g.putImageData(img, 0, 0);
  return c;
}

export function canvasTex(c: HTMLCanvasElement, repeat: boolean, mip = true): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.generateMipmaps = mip;
  t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter;
  return t;
}

const FRAG = /* glsl */ `
precision highp float;
uniform vec2 uRes; uniform vec4 uWin; uniform float uRad, uTime, uReveal, uAspect;
uniform sampler2D uPhoto, uFrost, uDrops, uMask;
uniform vec3 uRun[${MAXR}];
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float sdRound(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
void main(){
  vec2 px = gl_FragCoord.xy;
  vec2 p = px - uWin.xy;
  float d = sdRound(p, uWin.zw, uRad);
  float bez = uWin.z * .22;

  vec2 suv = px / uRes;
  vec3 wall = mix(vec3(.74,.69,.68), vec3(.88,.85,.83), suv.y);
  wall *= .97 + .03 * hash(floor(px * .5));
  float ao = exp(-max(d - bez, 0.) / (uWin.z * .12));
  wall *= 1. - .28 * ao;

  float t = clamp(d / bez, 0., 1.);
  vec2 dir = normalize(p + 1e-4);
  float lit = dot(dir, normalize(vec2(-.35, .9)));
  vec3 plastic = vec3(.95,.93,.90) * (.74 + .26 * sin(t * 3.14159));
  plastic += lit * .07 * (1. - t);
  plastic *= 1. - .35 * (1. - smoothstep(0., .18, t));

  vec2 wuv = p / (uWin.zw * 2.) + .5;
  vec2 fuv = vec2(wuv.x, wuv.y * uAspect);
  float m = texture2D(uMask, wuv).r;
  float f = texture2D(uFrost, fuv).r;
  float melt = texture2D(uFrost, fuv * .35 + .13).r;
  m = max(m, smoothstep(melt * .55, melt * .55 + .35, uReveal * 1.3 - .15));

  float e = 1. / 1024.;
  float fx = texture2D(uFrost, fuv + vec2(e, 0.)).r - texture2D(uFrost, fuv - vec2(e, 0.)).r;
  float fy = texture2D(uFrost, fuv + vec2(0., e)).r - texture2D(uFrost, fuv - vec2(0., e)).r;

  float fs = texture2D(uFrost, fuv, 2.).r;
  float cover = (1. - m) * clamp(.74 + .45 * fs + .15 * f, 0., 1.);
  float wet = smoothstep(.08, .4, m) * (1. - smoothstep(.55, .95, m));

  vec4 dr = texture2D(uDrops, fuv * 1.7);
  float dropVis = dr.b * smoothstep(.25, .75, m) * (1. - uReveal * .6);
  vec2 dn = (dr.rg - .5) * 2.;

  for (int i = 0; i < ${MAXR}; i++) {
    vec3 r = uRun[i];
    if (r.z <= 0.) continue;
    vec2 q = (wuv - r.xy) * vec2(1., uAspect);
    q.y *= .85;
    float dd = length(q);
    float a = smoothstep(r.z, r.z * .55, dd);
    dn = mix(dn, q / r.z, a);
    dropVis = max(dropVis, a);
  }

  vec2 refr = vec2(fx, fy) * .9 * (1. - m) + vec2(fx, fy) * 1.6 * wet + dn * .035 * dropVis;
  vec2 puv = wuv + refr;
  vec3 sharp = texture2D(uPhoto, puv).rgb;
  vec3 blur = texture2D(uPhoto, puv, 5.5).rgb;
  vec3 glass = mix(sharp, blur, clamp((1. - m) + wet * .6, 0., 1.));
  glass = mix(glass, glass * .9 + .1, wet * .4);

  vec3 frost = vec3(.85,.89,.94) + vec3(fx * .9 + fy * 1.2) * .35 + f * .07 + fs * .05;
  frost = mix(frost, blur * .45 + .5, .22);
  vec3 col = mix(glass, frost, cover);

  vec3 nrm = normalize(vec3(dn, .55));
  float spec = pow(max(0., dot(nrm, normalize(vec3(-.35, .7, .65)))), 28.);
  col = mix(col, col * .78, dropVis * (1. - nrm.z) * .9);
  col += spec * dropVis * .75;

  col *= .62 + .38 * smoothstep(0., bez * .55, -d);
  col += .045 * smoothstep(.35, .0, abs(wuv.x + wuv.y * .6 - .55)) * (1. - cover);

  float aa = 1.5;
  vec3 outC = mix(plastic, wall, smoothstep(bez - aa, bez + aa, d));
  gl_FragColor = vec4(mix(col, outC, smoothstep(-aa, aa, d)), 1.);
}`;

export interface FrostOpts {
  photo: string;
  focus: { x: number; y: number };
  onRevealed: () => void;
  onTouch?: () => void;
  /** через сколько секунд без касаний дотаять самому */
  autoRevealAfter?: number;
}

export async function createFrostScene(canvas: HTMLCanvasElement, opts: FrostOpts): Promise<SceneHandle> {
  const photoC = await coverCanvas(opts.photo, 1024, Math.round(1024 * ASPECT), opts.focus);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  let maxDpr = 2;
  renderer.setPixelRatio(Math.min(devicePixelRatio, maxDpr));

  const maskC = makeCanvas(MW, MH), mg = maskC.getContext('2d')!;
  mg.fillStyle = '#000'; mg.fillRect(0, 0, MW, MH);

  const tPhoto = canvasTex(photoC, false), tFrost = canvasTex(frostTexture(), true);
  const tDrops = canvasTex(dropsTexture(), true, false), tMask = canvasTex(maskC, false, false);

  const uniforms = {
    uRes: { value: new THREE.Vector2() }, uWin: { value: new THREE.Vector4() }, uRad: { value: 0 },
    uTime: { value: 0 }, uReveal: { value: 0 }, uAspect: { value: ASPECT },
    uPhoto: { value: tPhoto }, uFrost: { value: tFrost }, uDrops: { value: tDrops }, uMask: { value: tMask },
    uRun: { value: Array.from({ length: MAXR }, () => new THREE.Vector3()) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: FRAG,
  });
  const geo = new THREE.PlaneGeometry(2, 2);
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene.add(new THREE.Mesh(geo, mat));
  try { verifyGl(renderer, scene, cam); } catch (e) { renderer.dispose(); throw e; }

  let W = 0, H = 0, L = windowLayout(1, 1);
  const layout = () => {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
    const dpr = renderer.getPixelRatio();
    renderer.setSize(W, H, false);
    L = windowLayout(W, H);
    uniforms.uRes.value.set(W * dpr, H * dpr);
    uniforms.uWin.value.set(L.cx * dpr, (H - L.cy) * dpr, L.hw * dpr, L.hh * dpr);
    uniforms.uRad.value = L.hw * 0.86 * dpr;
  };
  const ro = new ResizeObserver(layout);
  ro.observe(canvas);
  layout();

  const BR = MW * 0.13;
  const runners: { x: number; y: number; v: number; r: number; wait: number }[] = [];
  let dirty = false;
  const dab = (x: number, y: number) => {
    const gr = mg.createRadialGradient(x, y, 0, x, y, BR);
    gr.addColorStop(0, 'rgba(255,255,255,.42)'); gr.addColorStop(0.55, 'rgba(255,255,255,.3)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    mg.globalCompositeOperation = 'lighter';
    mg.fillStyle = gr; mg.fillRect(x - BR, y - BR, 2 * BR, 2 * BR);
    mg.globalCompositeOperation = 'source-over';
    dirty = true;
    if (R() < 0.05 && runners.length < MAXR) runners.push({ x: x + (R() - 0.5) * BR, y: y + BR * 0.6, v: 0, r: 0.014 + R() * 0.012, wait: 0 });
  };
  const toMask = (e: PointerEvent): [number, number] => {
    const rect = canvas.getBoundingClientRect();
    const x = (e.clientX - rect.left - (L.cx - L.hw)) / (2 * L.hw), y = (e.clientY - rect.top - (L.cy - L.hh)) / (2 * L.hh);
    return [x * MW, y * MH];
  };

  let down = false, last: [number, number] = [0, 0], idle = 0, wiped = 0, revealed = false, revealT = 0, notified = false;
  const onDown = (e: PointerEvent) => {
    try { canvas.setPointerCapture(e.pointerId); } catch { /* синтетические события */ }
    if (revealed) return;
    down = true; idle = 0; last = toMask(e); dab(...last); opts.onTouch?.();
  };
  const onMove = (e: PointerEvent) => {
    if (!down || revealed) return;
    idle = 0;
    const p = toMask(e), dx = p[0] - last[0], dy = p[1] - last[1], dist = Math.hypot(dx, dy), step = BR * 0.22;
    for (let s = step; s <= dist; s += step) dab(last[0] + (dx * s) / dist, last[1] + (dy * s) / dist);
    if (dist >= step) last = p;
    opts.onTouch?.();
  };
  const onUp = () => { down = false; };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);

  const probe = makeCanvas(24, 35), pg = probe.getContext('2d', { willReadFrequently: true })!;
  const cleared = () => { pg.drawImage(maskC, 0, 0, 24, 35); return clearedFraction(pg.getImageData(0, 0, 24, 35).data, 24, 35); };

  const reduced = prefersReducedMotion();
  const autoAfter = opts.autoRevealAfter ?? 25;
  let raf = 0, lastT = 0, frameN = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - (lastT || now)) / 1000, 0.05); lastT = now; idle += dt; if (down) wiped += dt; frameN++;

    // иней понемногу нарастает обратно; скорость не зависит от частоты кадров
    if (!revealed && frameN % 6 === 0) { mg.fillStyle = `rgba(0,0,0,${Math.min(0.05, 0.12 * dt * 6).toFixed(4)})`; mg.fillRect(0, 0, MW, MH); dirty = true; }

    for (let i = runners.length - 1; i >= 0; i--) {
      const r = runners[i];
      if (r.wait > 0) { r.wait -= dt; continue; }
      r.v = Math.min(r.v + dt * 60, 90);
      const ny = r.y + r.v * dt;
      mg.globalCompositeOperation = 'lighter';
      mg.strokeStyle = 'rgba(255,255,255,.35)'; mg.lineWidth = r.r * MW * 1.1; mg.lineCap = 'round';
      mg.beginPath(); mg.moveTo(r.x, r.y); r.x += (R() - 0.5) * 0.8; mg.lineTo(r.x, ny); mg.stroke();
      mg.globalCompositeOperation = 'source-over';
      r.y = ny; dirty = true;
      if (R() < 0.015) { r.wait = 0.2 + R() * 0.6; r.v = 0; }
      r.r *= 0.9993;
      if (r.y > MH * 1.05 || reduced) runners.splice(i, 1);
    }
    for (let i = 0; i < MAXR; i++) {
      const r = runners[i], u = uniforms.uRun.value[i];
      if (r) u.set(r.x / MW, 1 - r.y / MH, r.r); else u.set(0, 0, 0);
    }
    if (dirty) { tMask.needsUpdate = true; dirty = false; }

    if (!revealed && ((frameN % 15 === 0 && cleared() > REVEAL_AT) || idle > autoAfter || wiped > 20)) { revealed = true; down = false; }
    if (revealed) {
      revealT += dt;
      uniforms.uReveal.value = clamp01(revealT / 2.2);
      if (!notified && revealT > 2.2) { notified = true; opts.onRevealed(); }
    }
    uniforms.uTime.value += dt;
    renderer.render(scene, cam);
  };

  return {
    start() { if (!raf) { lastT = 0; raf = requestAnimationFrame(frame); } },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    setQuality(q: Quality) { maxDpr = q === 'low' ? 1 : 2; renderer.setPixelRatio(Math.min(devicePixelRatio, maxDpr)); layout(); },
    dispose() {
      cancelAnimationFrame(raf); raf = 0;
      ro.disconnect();
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      [tPhoto, tFrost, tDrops, tMask].forEach((t) => t.dispose());
      mat.dispose(); geo.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
