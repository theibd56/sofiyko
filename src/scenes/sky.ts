/**
 * Экран 4: небо от заката к сумеркам, три слоя облаков fbm с параллаксом.
 * Посылка летит «вверх», облака плывут сверху вниз; к концу густеют и идёт снег.
 */
import * as THREE from 'three';
import { prefersReducedMotion, type Quality, type SceneHandle, verifyGl } from './types';

const FRAG = /* glsl */ `
precision highp float;
uniform vec2 uRes;
uniform float uTime, uProg, uSteer, uSnow;
#ifndef OCT
#define OCT 4
#endif
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3. - 2. * f);
  return mix(mix(hash(i), hash(i + vec2(1., 0.)), u.x), mix(hash(i + vec2(0., 1.)), hash(i + vec2(1., 1.)), u.x), u.y);
}
float fbm(vec2 p){
  float v = 0., a = .5;
  mat2 r = mat2(.8, -.6, .6, .8);
  for (int i = 0; i < OCT; i++) { v += a * noise(p); p = r * p * 2.03 + 11.7; a *= .5; }
  return v;
}
vec3 skyCol(float y, float p){
  vec3 top0 = vec3(.23,.31,.49), mid0 = vec3(.62,.50,.63), bot0 = vec3(.95,.63,.44);
  vec3 top1 = vec3(.07,.11,.22), mid1 = vec3(.20,.27,.42), bot1 = vec3(.36,.45,.60);
  vec3 top = mix(top0, top1, p), mid = mix(mid0, mid1, p), bot = mix(bot0, bot1, smoothstep(0., .8, p));
  return y > .45 ? mix(mid, top, smoothstep(.45, 1., y)) : mix(bot, mid, smoothstep(0., .45, y));
}
// слой облаков: плотность и освещённость
vec2 cloud(vec2 uv, float scale, float speed, float par, float cover){
  vec2 q = uv * scale + vec2(uSteer * par, uTime * speed);
  float n = fbm(q + vec2(0., fbm(q * .5) * .8));
  float d = smoothstep(cover, cover + .28, n);
  float lit = clamp(fbm(q + vec2(.0, -.25)) - n + .55, 0., 1.);
  return vec2(d, lit);
}
float snow(vec2 uv, float scale, float speed){
  vec2 g = uv * scale + vec2(sin(uTime * .6 + uv.y * 3.) * .3, uTime * speed);
  vec2 id = floor(g), f = fract(g) - .5;
  float h = hash(id);
  vec2 o = vec2(hash(id + 3.1) - .5, hash(id + 7.7) - .5) * .6;
  return step(.55, h) * smoothstep(.09, .0, length(f - o));
}
void main(){
  vec2 uv = gl_FragCoord.xy / uRes;
  vec2 a = vec2(uv.x * uRes.x / uRes.y, uv.y);
  float p = uProg;
  vec3 col = skyCol(uv.y, p);
  // солнце у горизонта в начале
  float sun = exp(-length((uv - vec2(.62, .04)) * vec2(1.4, 2.2)) * 3.2) * (1. - smoothstep(.1, .6, p));
  col += vec3(1., .72, .45) * sun * .7;

  vec3 warm = mix(vec3(1., .86, .74), vec3(.80, .86, .96), smoothstep(.2, .8, p));
  vec3 shade = mix(vec3(.58, .48, .58), vec3(.30, .37, .52), p);
  float c0 = mix(.52, .36, p), c1 = mix(.55, .4, p), c2 = mix(.62, .34, p * p);
  vec2 l0 = cloud(a + vec2(0., 3.1), 1.6, .05, .25, c0);
  vec2 l1 = cloud(a + vec2(7.3, 0.), 2.6, .12, .5, c1);
  vec2 l2 = cloud(a + vec2(1.7, 5.), 1.2, .28, 1., c2);
  col = mix(col, mix(shade, warm, l0.y) * .92, l0.x * .7);
  col = mix(col, mix(shade, warm, l1.y), l1.x * .82);
  // туман к концу пути
  col = mix(col, mix(vec3(.55,.6,.7), vec3(.78,.82,.9), uv.y), smoothstep(.7, 1., p) * .55);
  col = mix(col, mix(shade * 1.1, warm, l2.y), l2.x * .9);

  float s = snow(a, 14., 1.6) * .8 + snow(a + 3., 24., 1.1) * .5;
  col += s * uSnow;
  // виньетка
  col *= 1. - .25 * pow(length(uv - .5) * 1.25, 2.);
  gl_FragColor = vec4(col, 1.);
}`;

export type SkyHandle = SceneHandle & { setSteer(x: number): void; setProgress(p: number): void };

export async function createSkyScene(canvas: HTMLCanvasElement): Promise<SkyHandle> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  // небо мягкое: рисуем в половинном разрешении экрана, этого не видно
  let pr = Math.min(devicePixelRatio, 2) * 0.5;
  renderer.setPixelRatio(pr);
  const uniforms = {
    uRes: { value: new THREE.Vector2() }, uTime: { value: 0 }, uProg: { value: 0 }, uSteer: { value: 0 }, uSnow: { value: 0 },
  };
  const make = (oct: number) => new THREE.ShaderMaterial({
    uniforms, defines: { OCT: oct },
    vertexShader: 'void main(){ gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: FRAG,
  });
  let mat = make(4);
  const geo = new THREE.PlaneGeometry(2, 2);
  const mesh = new THREE.Mesh(geo, mat);
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene.add(mesh);
  try { verifyGl(renderer, scene, cam); } catch (e) { renderer.dispose(); throw e; }

  const layout = () => {
    const W = canvas.clientWidth || innerWidth, H = canvas.clientHeight || innerHeight;
    renderer.setSize(W, H, false);
    uniforms.uRes.value.set(W * renderer.getPixelRatio(), H * renderer.getPixelRatio());
  };
  const ro = new ResizeObserver(layout);
  ro.observe(canvas);
  layout();

  const reduced = prefersReducedMotion();
  let steer = 0, steerT = 0, prog = 0;
  let raf = 0, lastT = 0;
  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((now - (lastT || now)) / 1000, 0.05); lastT = now;
    steer += (steerT - steer) * Math.min(1, dt * 3);
    uniforms.uTime.value += dt;
    uniforms.uSteer.value = steer;
    uniforms.uProg.value = prog;
    uniforms.uSnow.value = Math.max(0, (prog - 0.55) / 0.45) * (reduced ? 0.4 : 1);
    renderer.render(scene, cam);
  };

  return {
    setSteer(x) { steerT = x; },
    setProgress(p) { prog = Math.min(1, Math.max(0, p)); },
    start() { if (!raf) { lastT = 0; raf = requestAnimationFrame(frame); } },
    stop() { cancelAnimationFrame(raf); raf = 0; },
    setQuality(q: Quality) {
      if (q !== 'low') return;
      pr = Math.min(pr, 0.75);
      renderer.setPixelRatio(pr);
      const old = mat; mat = make(3); mesh.material = mat; old.dispose();
      layout();
    },
    dispose() {
      cancelAnimationFrame(raf); raf = 0;
      ro.disconnect(); mat.dispose(); geo.dispose(); renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
