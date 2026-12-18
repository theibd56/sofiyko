/**
 * Экран 5: посылка вмёрзла в кусок льда посреди метели.
 * Палец греет лёд: под ним тёплое свечение, лёд тоньше и прозрачнее, тает с краёв,
 * по нему бегут капли и падают на снег, где растёт мокрое пятно.
 */
import * as THREE from 'three';
import { meltStep } from '../lib/melt';
import { canvasTex, dropsTexture } from './frost';
import { makeCanvas, prefersReducedMotion, type Quality, type SceneHandle, verifyGl } from './types';

const MAXR = 8;   // капли, бегущие по льду
const MAXF = 8;   // капли в падении
const HEAT = 96;  // разрешение карты тепла
const R = Math.random;

// геометрия в единицах высоты экрана, ось y вверх, (0,0) — центр коробки
const BOX = { hx: 0.13, hy: 0.1 };
const ICE = { hx: 0.205, hy: 0.175, r: 0.06 };
const BOX_CY = 0.47; // центр коробки от низа экрана, доля высоты

/** Крафтовая коробка в 3/4 для текстуры (прозрачный фон). */
function boxTexture(): HTMLCanvasElement {
  const W = 512, H = 400, c = makeCanvas(W, H), g = c.getContext('2d')!;
  const top = 70;
  // сплошной силуэт под гранями: на стыках сглаженных краёв не просвечивает фон
  g.fillStyle = '#9c7247';
  g.beginPath(); g.moveTo(40, top); g.lineTo(90, 8); g.lineTo(W - 10, 8); g.lineTo(W - 10, H - 70); g.lineTo(W - 60, H - 8); g.lineTo(40, H - 8); g.closePath(); g.fill();
  // крышка
  g.fillStyle = '#d8b183';
  g.beginPath(); g.moveTo(40, top); g.lineTo(90, 8); g.lineTo(W - 10, 8); g.lineTo(W - 60, top); g.closePath(); g.fill();
  // правый бок
  g.fillStyle = '#8d6440';
  g.beginPath(); g.moveTo(W - 60, top); g.lineTo(W - 10, 8); g.lineTo(W - 10, H - 70); g.lineTo(W - 60, H - 8); g.closePath(); g.fill();
  // фронт
  const fr = g.createLinearGradient(0, top, 0, H);
  fr.addColorStop(0, '#c99f70'); fr.addColorStop(1, '#9c7247');
  g.fillStyle = fr; g.fillRect(40, top, W - 100, H - top - 8);
  // волокна
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(70,40,15,${R() * 0.08})`;
    const x = 40 + R() * (W - 100), y = top + R() * (H - top - 8);
    g.fillRect(x, y, 1 + R() * 18, 1);
  }
  // скотч
  g.fillStyle = 'rgba(236,218,178,.55)';
  g.fillRect(40, top + 120, W - 100, 48);
  g.beginPath(); g.moveTo(W - 60, top + 120); g.lineTo(W - 10, top + 62); g.lineTo(W - 10, top + 110); g.lineTo(W - 60, top + 168); g.fill();
  // наклейка
  g.save(); g.translate(84, top + 34); g.rotate(-0.04);
  g.fillStyle = '#f3ece0'; g.fillRect(0, 0, 200, 62);
  g.fillStyle = '#3a2a20'; g.font = '600 20px Inter, sans-serif'; g.fillText('ДАНАНГ → БРАТСК', 12, 28);
  for (let x = 12; x < 188; x += 3 + (R() * 3 | 0)) g.fillRect(x, 38, R() < 0.5 ? 1 : 2, 14);
  g.restore();
  // ребро и тень
  g.strokeStyle = 'rgba(60,35,15,.35)'; g.lineWidth = 2; g.strokeRect(40, top, W - 100, H - top - 8);
  return c;
}

const FRAG = /* glsl */ `
precision highp float;
uniform vec2 uRes;
uniform float uTime, uMelt, uHold, uWet, uShake, uSnow, uDrop;
uniform vec2 uFinger;          // в единицах высоты, от центра коробки
uniform sampler2D uBox, uHeat, uDrops;
uniform vec3 uRun[${MAXR}];    // xy в единицах высоты, z радиус
uniform vec3 uFall[${MAXF}];
const vec2 BOXH = vec2(${BOX.hx}, ${BOX.hy});
const vec3 ICEH = vec3(${ICE.hx}, ${ICE.hy}, ${ICE.r});
const float CY = ${BOX_CY};

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), u.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), u.x), u.y);
}
float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.07 + 5.3; a *= .5; } return v; }
float sdRound(vec2 p, vec2 b, float r){ vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }

float groundY(){ return -ICEH.y - .015; }

// то, что за льдом: небо, снег, мокрое пятно, коробка
vec3 behind(vec2 p, vec2 suv){
  vec3 col = mix(vec3(.05,.09,.18), vec3(.16,.24,.40), suv.y);
  float gy = groundY();
  float hz = gy + .1; // горизонт выше точки опоры: коробка стоит на снегу
  if (p.y < hz + .02) {
    float k = smoothstep(hz + .015, hz - .015, p.y);
    float depth = clamp((hz - p.y) / .6, 0., 1.);
    vec3 snowC = mix(vec3(.58,.66,.80), vec3(.80,.86,.95), depth) * (.92 + .1 * fbm(p * vec2(18., 40.)));
    // мокрое пятно
    vec2 w = (p - vec2(0., gy - .05)) * vec2(1., 2.6);
    float wl = length(w) + (fbm(p * 14.) - .5) * .05;
    float wet = smoothstep(uWet + .02, uWet - .03, wl) * step(.001, uWet);
    snowC = mix(snowC, snowC * vec3(.55,.6,.72), wet * .75);
    snowC += wet * .08 * pow(max(0., 1. - abs(wl - uWet * .6) * 30.), 2.);
    col = mix(col, snowC, k);
  }
  // тень коробки и льда на снегу
  col *= 1. - (.35 + .2 * uMelt) * smoothstep(.3, .0, length((p - vec2(0., gy)) * vec2(1.1, 6.)));
  vec2 bp = p - vec2(uShake * sin(uTime * 60.) * .004, -uDrop);
  vec2 buv = (bp / BOXH) * .5 + .5;
  if (buv.x > 0. && buv.x < 1. && buv.y > 0. && buv.y < 1.) {
    vec4 b = texture2D(uBox, buv);
    col = col * (1. - b.a) + b.rgb;
  }
  return col;
}

// толщина льда в точке
float thick(vec2 p){
  float m = uMelt;
  vec2 h = ICEH.xy * (1. - .32 * m);
  float d = sdRound(p - vec2(0., -m * .04), h, ICEH.z) + (fbm(p * 7. + 3.) - .5) * (.035 + .06 * m);
  vec2 huv = p / (ICEH.xy * 2.) + .5;
  float heat = texture2D(uHeat, huv).r;
  float t = clamp(-d / .09, 0., 1.);
  t *= 1. - heat * .75;
  t += (fbm(p * 22.) - .5) * .05;
  return t * (1. - m * m) - m * m * .06;
}

float snowLayer(vec2 uv, float scale, float speed){
  vec2 g = uv * scale + vec2(sin(uTime * .7 + uv.y * 4.) * .35 + uTime * .25, uTime * speed);
  vec2 id = floor(g), f = fract(g) - .5;
  float h = hash(id);
  vec2 o = vec2(hash(id + 3.1) - .5, hash(id + 7.7) - .5) * .6;
  return step(.6, h) * smoothstep(.1, .0, length(f - o));
}

void main(){
  vec2 suv = gl_FragCoord.xy / uRes;
  float S = min(uRes.y, uRes.x * 1.75);
  vec2 p = (gl_FragCoord.xy - vec2(.5 * uRes.x, CY * uRes.y)) / S;
  vec3 col = behind(p, suv);

  float t = thick(p);
  if (t > -.02) {
    float e = .004;
    float tx = thick(p + vec2(e, 0.)) - thick(p - vec2(e, 0.));
    float ty = thick(p + vec2(0., e)) - thick(p - vec2(0., e));
    vec2 grad = vec2(tx, ty) / (2. * e);
    float a = smoothstep(0., .05, t);
    float wet = a * (1. - smoothstep(.05, .22, t)) + (1. - uMelt) * 0.;

    // капли, бегущие по льду
    vec2 dn = vec2(0.); float dv = 0.;
    for (int i = 0; i < ${MAXR}; i++) {
      vec3 r = uRun[i]; if (r.z <= 0.) continue;
      vec2 q = (p - r.xy); q.y *= .8;
      float k = smoothstep(r.z, r.z * .5, length(q));
      dn = mix(dn, q / r.z, k); dv = max(dv, k);
    }
    // мелкая роса на мокрых местах
    vec4 dr = texture2D(uDrops, p * 3.);
    float dew = dr.b * smoothstep(.1, .6, wet + uMelt * .4) * a;
    dn = mix(dn, (dr.rg - .5) * 2., dew * (1. - dv));
    dv = max(dv, dew);

    vec2 refr = clamp(grad * .0011, -.014, .014) * a + dn * .01 * dv;
    vec3 seen = behind(p + refr, suv);
    float frosty = clamp((.62 + .35 * fbm(p * 30.)) * (1. - uMelt * .6) * smoothstep(.1, .7, t), 0., 1.);
    vec3 iceTint = mix(vec3(.78,.88,1.), vec3(.9,.95,1.02), t);
    vec3 iceC = mix(seen * iceTint, vec3(.80,.88,.97) * (.9 + .1 * fbm(p * 40.)), frosty * .82);
    // трещины
    float cr = smoothstep(.012, .0, abs(fbm(p * 9. + 1.7) - .5)) * smoothstep(.2, .6, t) * (1. - uMelt);
    iceC += cr * .1;
    // свет: верхний левый
    vec3 n = normalize(vec3(-clamp(grad * .03, -.8, .8) - dn * dv * .6, 1.));
    float spec = pow(max(0., dot(n, normalize(vec3(-.4, .6, .7)))), 30.);
    float rim = (1. - n.z) * 2.2;
    iceC += spec * (.45 + wet * .8) + rim * .25 * vec3(.85,.93,1.);
    iceC = mix(iceC, iceC * .8, dv * (1. - n.z) * .9);
    iceC += wet * .06;
    col = mix(col, iceC, a);
  }

  // падающие капли
  for (int i = 0; i < ${MAXF}; i++) {
    vec3 f = uFall[i]; if (f.z <= 0.) continue;
    vec2 q = p - f.xy; q.y *= .7;
    float k = smoothstep(f.z, f.z * .4, length(q));
    col = mix(col, col * .7 + vec3(.25,.3,.38), k * .6);
    col += k * .35 * smoothstep(.0, -f.z, q.y - q.x * .4);
  }

  // тепло под пальцем
  float g = exp(-dot(p - uFinger, p - uFinger) / .012) * uHold;
  col += vec3(1., .55, .25) * g * .38 + vec3(1., .8, .5) * g * g * .2;

  // снег поверх
  float s = snowLayer(suv * vec2(uRes.x / uRes.y, 1.), 11., 1.3) * .9 + snowLayer(suv * vec2(uRes.x / uRes.y, 1.) + 2., 20., .9) * .55;
  col += s * uSnow * vec3(.9,.95,1.);
  col *= 1. - .3 * pow(length(suv - .5) * 1.3, 2.);
  gl_FragColor = vec4(col, 1.);
}`;

export type IceHandle = SceneHandle & { setHold(x: number, y: number, on: boolean): void };

export async function createIceScene(canvas: HTMLCanvasElement, opts: { onMelted: () => void; initialMelt?: number }): Promise<IceHandle> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  let pr = Math.min(devicePixelRatio, 2) * 0.75;
  renderer.setPixelRatio(pr);

  const heatC = makeCanvas(HEAT, HEAT), hg = heatC.getContext('2d')!;
  hg.fillStyle = '#000'; hg.fillRect(0, 0, HEAT, HEAT);
  const tBox = canvasTex(boxTexture(), false);
  // края коробки смешиваются с фоном, а не с чёрными прозрачными пикселями (иначе тёмные полоски по контуру)
  tBox.premultiplyAlpha = true;
  tBox.colorSpace = THREE.NoColorSpace;
  const tHeat = canvasTex(heatC, false, false);
  const tDrops = canvasTex(dropsTexture(700), true, false);

  const uniforms = {
    uRes: { value: new THREE.Vector2() }, uTime: { value: 0 }, uMelt: { value: 0 }, uHold: { value: 0 },
    uWet: { value: 0 }, uShake: { value: 0 }, uDrop: { value: 0 }, uSnow: { value: 1 }, uFinger: { value: new THREE.Vector2(0, 0) },
    uBox: { value: tBox }, uHeat: { value: tHeat }, uDrops: { value: tDrops },
    uRun: { value: Array.from({ length: MAXR }, () => new THREE.Vector3()) },
    uFall: { value: Array.from({ length: MAXF }, () => new THREE.Vector3()) },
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

  let W = 1, H = 1;
  const layout = () => {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
    renderer.setSize(W, H, false);
    uniforms.uRes.value.set(W * renderer.getPixelRatio(), H * renderer.getPixelRatio());
  };
  const ro = new ResizeObserver(layout);
  ro.observe(canvas);
  layout();

  // экранные координаты → единицы сцены (высота = 1, центр коробки = 0)
  const toScene = (cx: number, cy: number) => {
    const r = canvas.getBoundingClientRect();
    const S = Math.min(H, W * 1.75);
    return { x: (cx - r.left - W / 2) / S, y: (H - (cy - r.top) - BOX_CY * H) / S };
  };

  const reduced = prefersReducedMotion();
  let holding = false, finger = { x: 0, y: 0 }, autoT = 0, melt = opts.initialMelt ?? 0, hold = 0, wet = 0, shake = 0, done = false, doneT = 0;
  const runners: { x: number; y: number; v: number; r: number; wait: number }[] = [];
  const falls: { x: number; y: number; v: number; r: number }[] = [];
  const iceBottom = () => -ICE.hy * (1 - 0.32 * melt) - melt * 0.04;

  const spawnRunner = () => {
    if (runners.length >= MAXR || reduced) return;
    const hx = ICE.hx * (1 - 0.32 * melt), hy = ICE.hy * (1 - 0.32 * melt);
    // ближе к пальцу или к краю льда
    const near = holding && R() < 0.6;
    const x = near ? finger.x + (R() - 0.5) * 0.06 : (R() < 0.5 ? -1 : 1) * hx * (0.55 + R() * 0.4);
    const y = near ? finger.y : hy * (0.2 + R() * 0.6);
    runners.push({ x: Math.max(-hx, Math.min(hx, x)), y: Math.max(-hy, Math.min(hy, y)), v: 0, r: 0.007 + R() * 0.006, wait: 0 });
  };

  let raf = 0, lastT = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - (lastT || now)) / 1000, 0.05); lastT = now;
    autoT = holding ? 0 : autoT + dt;
    const prev = melt;
    melt = meltStep(melt, dt, holding, autoT);
    hold += ((holding ? 1 : 0) - hold) * Math.min(1, dt * 5);

    // тепло копится под пальцем
    if (holding) {
      const hx = (finger.x / (ICE.hx * 2) + 0.5) * HEAT, hy = (0.5 - finger.y / (ICE.hy * 2)) * HEAT;
      const gr = hg.createRadialGradient(hx, hy, 0, hx, hy, HEAT * 0.22);
      gr.addColorStop(0, `rgba(255,255,255,${dt * 0.9})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      hg.globalCompositeOperation = 'lighter'; hg.fillStyle = gr; hg.fillRect(0, 0, HEAT, HEAT);
      hg.globalCompositeOperation = 'source-over';
      tHeat.needsUpdate = true;
    }

    // капли рождаются, пока лёд тает
    const rate = (melt - prev) / Math.max(dt, 1e-3);
    if (melt < 1 && R() < rate * dt * 14) spawnRunner();
    for (let i = runners.length - 1; i >= 0; i--) {
      const r = runners[i];
      if (r.wait > 0) { r.wait -= dt; continue; }
      r.v = Math.min(r.v + dt * 0.25, 0.22);
      r.y -= r.v * dt; r.x += (R() - 0.5) * 0.0006;
      if (R() < 0.012) { r.wait = 0.15 + R() * 0.5; r.v = 0; }
      if (r.y < iceBottom()) {
        runners.splice(i, 1);
        if (falls.length < MAXF) falls.push({ x: r.x, y: r.y, v: 0, r: r.r * 0.9 });
      }
    }
    const gy = -ICE.hy - 0.015 - 0.04;
    for (let i = falls.length - 1; i >= 0; i--) {
      const f = falls[i];
      f.v += dt * 2.2; f.y -= f.v * dt;
      if (f.y < gy) { falls.splice(i, 1); wet = Math.min(0.34, wet + 0.012); }
    }
    const wetTarget = 0.05 + melt * 0.22;
    if (melt > 0.05) wet = Math.max(wet, wet + (wetTarget - wet) * dt * 0.6);

    if (melt >= 1 && !done) { done = true; doneT = 0; }
    if (done) {
      doneT += dt;
      shake = reduced ? 0 : Math.max(0, 1 - Math.abs(doneT - 0.6) * 1.4);
      if (doneT > 0.8 && doneT - dt <= 0.8) opts.onMelted();
    }

    uniforms.uTime.value += dt;
    uniforms.uMelt.value = melt;
    uniforms.uHold.value = hold;
    uniforms.uWet.value = wet;
    uniforms.uShake.value = shake;
    // коробка оседает на снег по мере таяния
    const ss = Math.min(1, Math.max(0, (melt - 0.5) / 0.5));
    uniforms.uDrop.value = (ICE.hy + 0.015 - BOX.hy - 0.004) * ss * ss * (3 - 2 * ss);
    uniforms.uSnow.value = reduced ? 0.35 : 1;
    uniforms.uFinger.value.set(finger.x, finger.y);
    for (let i = 0; i < MAXR; i++) { const r = runners[i]; uniforms.uRun.value[i].set(r ? r.x : 0, r ? r.y : 0, r ? r.r : 0); }
    for (let i = 0; i < MAXF; i++) { const f = falls[i]; uniforms.uFall.value[i].set(f ? f.x : 0, f ? f.y : 0, f ? f.r : 0); }
    renderer.render(scene, cam);
  };

  return {
    setHold(x, y, on) {
      if (done) on = false;
      if (on) finger = toScene(x, y);
      holding = on;
    },
    start() { if (!raf) { lastT = 0; raf = requestAnimationFrame(frame); } },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    setQuality(q: Quality) {
      if (q !== 'low') return;
      pr = Math.min(pr, 1); renderer.setPixelRatio(pr); layout();
    },
    dispose() {
      cancelAnimationFrame(raf); raf = 0;
      ro.disconnect();
      [tBox, tHeat, tDrops].forEach((t) => t.dispose());
      mat.dispose(); geo.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
