/* One WebGL context for every Balatro-style card face.

   Each card owns a plain 2D canvas. A single hidden WebGL canvas renders
   a face, `drawImage`s the result into that card's 2D canvas, then moves
   on to the next, all inside one shared rAF loop. So three cards or
   thirty cost one context (browsers stop at ~16) and one loop, and a
   face that is off-screen costs nothing. */

import type { Rgb } from '@/lib/css-color-stops';

export type Edition = 'foil' | 'holographic' | 'plate';
export const EDITIONS: Edition[] = ['foil', 'holographic', 'plate'];
const EDITION_INDEX: Record<Edition, number> = {
  foil: 0,
  holographic: 1,
  plate: 2,
};

export interface FaceParams {
  src: string;
  /** top and bottom of the card ground, 0..1 RGB */
  colors: [Rgb, Rgb];
  edition: Edition;
  /** size of one foil cell, in CSS px */
  cell: number;
  /** strength of the effect, 1 is as designed */
  intensity: number;
  /** drift speed multiplier */
  speed: number;
  /** how far the pointer pulls the effect */
  lean: number;
  /** phone width as a share of the card's width (image scale) */
  phoneW: number;
  /** sideways shift of the phone, in card widths */
  phoneX: number;
  /** gap above the phone, in card heights (negative crops the top) */
  phoneY: number;
  /** band / ring / hue-field density, 1 as designed */
  scale: number;
  /** turn of the band direction, degrees */
  angle: number;
  /** sparkle density (and polychrome glint strength) */
  sparkle: number;
  /** how much of the card the edition takes over: tint, overlay, invert, metal */
  body: number;
  /** hue rotation of the edition's own colour, degrees */
  hue: number;
  /** holographic scanline strength */
  scan: number;
  /** plate: how far the holographic light reaches from the pointer */
  reach: number;
  /** size of a glitter point, 1 as designed */
  sparkSize: number;
  /** how fast the glitter drifts and flickers, 1 as designed */
  sparkSpeed: number;
}

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `
precision highp float;
uniform sampler2D uTex;
uniform vec2 uRes;
uniform vec2 uMouse;
uniform float uTime;
uniform float uPx;
uniform float uHover;
uniform float uEdition;
uniform float uIntensity;
uniform float uLean;
uniform float uPhoneW;
uniform float uPhoneX;
uniform float uPhoneY;
/* the image's own width / height (0.4923 for a phone screen) */
uniform float uImgAsp;
uniform float uScale;
uniform float uAngle;
uniform float uSparkle;
uniform float uBody;
uniform float uHue;
uniform float uScan;
uniform float uReach;
uniform float uSparkSize;
uniform float uSparkSpeed;
uniform vec3 uA;
uniform vec3 uB;
varying vec2 vUv;

const mat3 TO_YIQ = mat3(0.299, 0.596, 0.211, 0.587, -0.274, -0.523, 0.114, -0.322, 0.312);
const mat3 TO_RGB = mat3(1.0, 1.0, 1.0, 0.956, -0.272, -1.106, 0.621, -0.647, 1.703);

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
vec3 hueRotate(vec3 c, float a) {
  vec3 yiq = TO_YIQ * c;
  float cs = cos(a), sn = sin(a);
  yiq.yz = vec2(yiq.y * cs - yiq.z * sn, yiq.y * sn + yiq.z * cs);
  return TO_RGB * yiq;
}
vec3 hsv(float h, float s, float v) {
  vec3 p = abs(fract(vec3(h) + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0);
  return v * mix(vec3(1.0), clamp(p - 1.0, 0.0, 1.0), s);
}
float steps(float v, float n) { return floor(v * n + 0.5) / n; }

/* ── the two finishes, as pieces the variants mix ───────────
   FOIL is the material: cold bands across a metal surface.
   HOLO is the light: rings of magenta and teal that move. */
float foilBands(float diag, float n, vec2 m, float warp) {
  float bands = sin(diag * 13.0 + n * 5.0 + uTime * 0.5 + m.x * 6.0 - m.y * 3.0 + warp);
  return steps(smoothstep(-0.1, 0.95, bands), 7.0);
}
vec3 foilCool(float diag, float n) {
  return mix(vec3(0.42, 0.62, 1.0), vec3(0.85, 0.95, 1.0), 0.5 + 0.5 * sin(diag * 7.0 + n * 3.0 + uTime * 0.3));
}
float ringRaw(float r, float n) { return sin(r * 38.0 * uScale - uTime * 1.1 + n * 3.0); }
vec3 holoColor(float hf) {
  return clamp(hueRotate(mix(vec3(1.0, 0.30, 0.78), vec3(0.20, 0.95, 0.95), hf), uHue), 0.0, 1.0);
}

void main() {
  float asp = uRes.x / uRes.y;
  float k = uIntensity;

  /* the card: accent ground, then the phone, full resolution */
  vec3 col = mix(uB, uA, vUv.y);
  float ph = uPhoneW * asp / uImgAsp;
  vec2 tuv = vec2((vUv.x - 0.5 - uPhoneX) / uPhoneW + 0.5, 1.0 - ((1.0 - vUv.y) - uPhoneY) / ph);
  vec2 inb = step(vec2(0.0), tuv) * step(tuv, vec2(1.0));
  vec4 t = texture2D(uTex, clamp(tuv, 0.0, 1.0)) * inb.x * inb.y;
  col = col * (1.0 - t.a) + t.rgb;
  float lum = dot(col, vec3(0.299, 0.587, 0.114));

  /* the edition: computed on a coarse grid so it reads as pixels,
     laid over the crisp card */
  vec2 cell = uPx / uRes;
  vec2 suv = (floor(vUv / cell) + 0.5) * cell;
  vec2 m = (uMouse - 0.5) * uLean * (0.6 + 0.9 * uHover);
  float n = noise(vec2(suv.x * asp, suv.y) * 3.0 + vec2(uTime * 0.12, -uTime * 0.09) + m);

  /* the direction the bands run: (0.9, 1.1) turned by uAngle */
  float ca = cos(uAngle), sa = sin(uAngle);
  vec2 dir = vec2(0.9 * ca - 1.1 * sa, 0.9 * sa + 1.1 * ca);
  float diag = dot(vec2(suv.x * asp, suv.y), dir);
  vec2 rc = vec2(0.5 + m.x * 0.6, 0.55 + m.y * 0.6);
  float rd = length((suv - rc) * vec2(asp, 1.0));
  float scan = mod(floor(suv.y * uRes.y / uPx), 2.0);
  float sparkMask = 0.5;

  if (uEdition < 0.5) {
    /* FOIL */
    float f = foilBands(diag * uScale, n, m, 0.0);
    vec3 cool = clamp(hueRotate(foilCool(diag * uScale, n), uHue), 0.0, 1.0);
    col = mix(col, col * 0.78 + cool * 0.42, min(f * 0.6 * k * uBody, 1.0));
    col += cool * f * 0.14 * (1.0 - lum * 0.5) * k;
    sparkMask = f;
  } else if (uEdition < 1.5) {
    /* HOLOGRAPHIC */
    float hf = steps(0.5 + 0.5 * ringRaw(rd, n), 6.0);
    vec3 holo = holoColor(hf);
    col = mix(col, col * 0.7 + holo * 0.5, min((0.35 + 0.4 * hf) * k * uBody, 1.0));
    col *= 1.0 - 0.07 * scan * uScan * k;
    col += holo * 0.10 * hf * hf * hf * k;
    sparkMask = hf;
  } else {
    /* PLATE + LIGHT: the card is a foil plate at rest. The holographic
       light only exists where the pointer is, fading out with distance,
       the way a real holo needs an angle to show. */
    float ff = foilBands(diag, n, m, 0.0);
    vec3 cool = foilCool(diag, n);
    col = mix(col, col * 0.78 + cool * 0.42, min(ff * 0.55 * k * uBody, 1.0));
    col += cool * ff * 0.12 * (1.0 - lum * 0.5) * k * uBody;
    float reach = mix(0.10, 1.0, uHover) * smoothstep(0.9 * uReach, 0.05, rd);
    float hf = steps(0.5 + 0.5 * ringRaw(rd, n), 6.0);
    vec3 holo = holoColor(hf);
    col = mix(col, col * 0.7 + holo * 0.5, min((0.22 + 0.30 * hf) * k * reach * 1.8, 1.0));
    col *= 1.0 - 0.07 * scan * uScan * k * reach;
    col += holo * 0.08 * hf * hf * hf * k * reach * 1.8;
    sparkMask = max(ff, hf * reach);
  }

  /* ── sparkles: glitter dust ────────────────────────────────
     Lots of tiny soft points drifting across the card, each flickering
     on its own, only where the edition is bright. uSparkle is how many,
     uSparkSize how big, uSparkSpeed how fast they drift and flicker. */
  vec2 fp = gl_FragCoord.xy;
  float ts = uTime * uSparkSpeed;
  float gate = 0.35 + 0.65 * sparkMask;
  vec2 gp = (fp + vec2(ts * 9.0, ts * 3.5)) / (uPx * uSparkSize);
  vec2 gc = floor(gp);
  float h = hash(gc);
  float on = step(1.0 - 0.012 * uSparkle, h);
  float dotv = smoothstep(0.5, 0.1, length(fract(gp) - 0.5));
  float flick = 0.5 + 0.5 * sin(ts * 5.0 + hash(gc + 4.0) * 40.0);
  col += hsv(fract(h * 53.0), 0.4, 1.0) * dotv * flick * on * gate * 0.9 * k;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}`;

/* ── the shared context ──────────────────────────────────── */

interface Gl {
  canvas: HTMLCanvasElement;
  gl: WebGLRenderingContext;
  u: Record<string, WebGLUniformLocation | null>;
}

let shared: Gl | null | undefined;

function ensureGl(): Gl | null {
  if (shared !== undefined) return shared;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', {
    alpha: false,
    antialias: false,
    powerPreference: 'low-power',
  });
  if (!gl) return (shared = null);
  const compile = (type: number, source: string) => {
    const sh = gl.createShader(type)!;
    gl.shaderSource(sh, source);
    gl.compileShader(sh);
    return sh;
  };
  const prog = gl.createProgram()!;
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.warn('Balatro face shader failed:', gl.getProgramInfoLog(prog));
    return (shared = null);
  }
  gl.useProgram(prog);
  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'aPos');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const names = [
    'uTex', 'uRes', 'uMouse', 'uTime', 'uPx', 'uHover', 'uEdition', 'uIntensity', 'uLean', 'uPhoneW', 'uPhoneX', 'uPhoneY', 'uImgAsp', 'uScale', 'uAngle', 'uSparkle', 'uBody', 'uHue', 'uScan', 'uReach', 'uSparkSize', 'uSparkSpeed', 'uA', 'uB',
  ];
  const u: Gl['u'] = {};
  for (const n of names) u[n] = gl.getUniformLocation(prog, n);
  gl.uniform1i(u.uTex, 0);
  return (shared = { canvas, gl, u });
}

/* textures by source, uploaded once and shared by every face */
interface Texture {
  tex: WebGLTexture;
  loaded: boolean;
  /** the image's width / height, once it has loaded */
  aspect: number;
  /** last drawn, for eviction */
  used: number;
  /** resolves with the aspect once uploaded, or null if the image failed */
  ready: Promise<number | null>;
}
const textures = new Map<string, Texture>();
/** A phone screen, until the image says otherwise. */
const PHONE_ASPECT = 0.4923;
/** Textures kept beyond the ones on screen. Cards that cycle through
 *  screenshots would otherwise hold every one they ever showed. */
const MAX_TEXTURES = 8;

/** Drop the least recently drawn textures no face is showing, down to
 *  MAX_TEXTURES if it can. One still loading, or loaded but not drawn yet
 *  (a face is about to mount it), is never idle; nor is `keep`. */
function evict(gl: WebGLRenderingContext, keep: string) {
  if (textures.size <= MAX_TEXTURES) return;
  const inUse = new Set<string>([keep]);
  for (const f of faces) inUse.add(f.read().src);
  const now = performance.now();
  const idle = [...textures]
    .filter(([src, t]) => !inUse.has(src) && t.loaded && now - t.used > 2000)
    .sort((a, b) => a[1].used - b[1].used);
  for (const [src, t] of idle) {
    if (textures.size <= MAX_TEXTURES) break;
    gl.deleteTexture(t.tex);
    textures.delete(src);
  }
}

function textureFor(src: string): WebGLTexture | null {
  const g = ensureGl();
  if (!g) return null;
  const hit = textures.get(src);
  if (hit) {
    hit.used = performance.now();
    return hit.tex;
  }
  const { gl } = g;
  const tex = gl.createTexture()!;
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 0]));
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  let settle: (aspect: number | null) => void = () => {};
  const ready = new Promise<number | null>((r) => (settle = r));
  const entry: Texture = { tex, loaded: false, aspect: PHONE_ASPECT, used: performance.now(), ready };
  textures.set(src, entry);
  evict(gl, src);

  const img = new Image();
  img.decoding = 'async';
  img.onerror = () => settle(null);
  img.onload = async () => {
    /* evicted while it loaded */
    if (textures.get(src) !== entry) return settle(null);
    const w0 = img.naturalWidth;
    const h0 = img.naturalHeight;
    /* A phone screen sits whole on its card, so 1300 tall is plenty (1302x2645
       is far more than a card needs). A wide screenshot gets zoomed into, so
       it keeps up to 2048 across. The image keeps its shape either way. */
    const fit = Math.min(1, (h0 > w0 ? 1300 : 2048) / Math.max(w0, h0));
    /* The unpack flip/premultiply flags are ignored for an ImageBitmap, so a
       bitmap is flipped and premultiplied when it is made; the <img>
       fallback leans on the flags instead. Either way it is flipped once. */
    let source: TexImageSource = img;
    let prepared = false;
    try {
      source = await createImageBitmap(img, {
        resizeWidth: Math.max(1, Math.round(w0 * fit)),
        resizeHeight: Math.max(1, Math.round(h0 * fit)),
        resizeQuality: 'high',
        imageOrientation: 'flipY',
        premultiplyAlpha: 'premultiply',
      });
      prepared = true;
    } catch {
      /* the full image will do */
    }
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, !prepared);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !prepared);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    entry.loaded = true;
    entry.aspect = w0 / h0;
    entry.used = performance.now();
    settle(entry.aspect);
    for (const f of faces) f.dirty = true;
    kick();
  };
  // Next's resized WebP: the texture is no taller than 1300, the PNG is over 2600
  img.src = src.startsWith('/images/') ? `/_next/image?url=${encodeURIComponent(src)}&w=828&q=90` : src;
  return tex;
}

/** Load an image for the faces ahead of drawing it. Resolves with its
 *  width / height once it is on the GPU, or null if it failed to load (or
 *  there is no WebGL), so a face can wait instead of drawing a blank. */
export function loadFaceImage(src: string): Promise<number | null> {
  if (!textureFor(src)) return Promise.resolve(null);
  return textures.get(src)?.ready ?? Promise.resolve(null);
}

/* ── faces and the loop ──────────────────────────────────── */

interface FaceState {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  read: () => FaceParams;
  visible: boolean;
  dirty: boolean;
  t: number;
  hover: number;
  hoverTo: number;
  mouse: { x: number; y: number; tx: number; ty: number };
}

const faces = new Set<FaceState>();
let raf = 0;
let prev = 0;

const reduced = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function draw(f: FaceState) {
  const g = ensureGl();
  if (!g) return;
  const p = f.read();
  const tex = textureFor(p.src);
  const dpr = Math.min(2, Math.max(1.5, window.devicePixelRatio || 1));
  const w = Math.max(1, Math.round(f.canvas.clientWidth * dpr));
  const h = Math.max(1, Math.round(f.canvas.clientHeight * dpr));
  const { gl, u, canvas } = g;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  if (f.canvas.width !== w || f.canvas.height !== h) {
    f.canvas.width = w;
    f.canvas.height = h;
  }
  gl.viewport(0, 0, w, h);
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.uniform2f(u.uRes, w, h);
  gl.uniform2f(u.uMouse, f.mouse.x, f.mouse.y);
  gl.uniform1f(u.uTime, f.t);
  gl.uniform1f(u.uPx, Math.max(1, p.cell) * dpr);
  gl.uniform1f(u.uHover, f.hover);
  gl.uniform1f(u.uEdition, EDITION_INDEX[p.edition]);
  gl.uniform1f(u.uIntensity, p.intensity);
  gl.uniform1f(u.uLean, p.lean);
  gl.uniform1f(u.uPhoneW, p.phoneW);
  gl.uniform1f(u.uPhoneX, p.phoneX);
  gl.uniform1f(u.uPhoneY, p.phoneY);
  gl.uniform1f(u.uImgAsp, textures.get(p.src)?.aspect ?? PHONE_ASPECT);
  gl.uniform1f(u.uScale, p.scale);
  gl.uniform1f(u.uAngle, (p.angle * Math.PI) / 180);
  gl.uniform1f(u.uSparkle, p.sparkle);
  gl.uniform1f(u.uBody, p.body);
  gl.uniform1f(u.uHue, (p.hue * Math.PI) / 180);
  gl.uniform1f(u.uScan, p.scan);
  gl.uniform1f(u.uReach, p.reach);
  gl.uniform1f(u.uSparkSize, p.sparkSize);
  gl.uniform1f(u.uSparkSpeed, p.sparkSpeed);
  gl.uniform3fv(u.uA, p.colors[0]);
  gl.uniform3fv(u.uB, p.colors[1]);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  /* copied before returning to the event loop, while the buffer is valid */
  f.ctx.drawImage(canvas, 0, 0);
  f.dirty = false;
}

function frame(now: number) {
  raf = 0;
  if (document.hidden) return;
  const dt = prev ? Math.min((now - prev) / 16.67, 2.5) : 1;
  prev = now;
  const ease = 1 - Math.pow(0.88, dt);
  let any = false;
  for (const f of faces) {
    if (!f.visible) continue;
    any = true;
    const p = f.read();
    f.t += ((dt * 16.67) / 1000) * p.speed;
    f.mouse.x += (f.mouse.tx - f.mouse.x) * ease;
    f.mouse.y += (f.mouse.ty - f.mouse.y) * ease;
    f.hover += (f.hoverTo - f.hover) * ease;
    draw(f);
  }
  if (any) raf = requestAnimationFrame(frame);
}

function kick() {
  if (reduced()) {
    for (const f of faces) if (f.visible && f.dirty) draw(f);
    return;
  }
  if (raf || document.hidden) return;
  prev = 0;
  raf = requestAnimationFrame(frame);
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) kick();
  });
}

export interface FaceHandle {
  /** pointer in 0..1 card space (y up), or null when it leaves */
  point: (x: number, y: number) => void;
  leave: () => void;
  /** something in the params changed */
  refresh: () => void;
  dispose: () => void;
}

export function registerFace(canvas: HTMLCanvasElement, read: () => FaceParams): FaceHandle | null {
  const ctx = canvas.getContext('2d');
  if (!ctx || !ensureGl()) return null;
  const f: FaceState = {
    canvas,
    ctx,
    read,
    visible: true,
    dirty: true,
    t: reduced() ? 2 : 0,
    hover: 0,
    hoverTo: 0,
    mouse: { x: 0.5, y: 0.5, tx: 0.5, ty: 0.5 },
  };
  faces.add(f);
  const io = new IntersectionObserver(([entry]) => {
    f.visible = entry.isIntersecting;
    if (f.visible) {
      f.dirty = true;
      kick();
    }
  });
  io.observe(canvas);
  kick();

  const still = reduced();
  return {
    point(x, y) {
      f.mouse.tx = x;
      f.mouse.ty = y;
      f.hoverTo = 1;
      if (still) {
        f.mouse.x = x;
        f.mouse.y = y;
        f.hover = 1;
        f.dirty = true;
        kick();
      }
    },
    leave() {
      f.hoverTo = 0;
      f.mouse.tx = 0.5;
      f.mouse.ty = 0.5;
      if (still) {
        f.mouse.x = 0.5;
        f.mouse.y = 0.5;
        f.hover = 0;
        f.dirty = true;
        kick();
      }
    },
    refresh() {
      f.dirty = true;
      kick();
    },
    dispose() {
      io.disconnect();
      faces.delete(f);
    },
  };
}
