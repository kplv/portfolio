'use client';

/* A card face that looks like a clear plastic bag filled with a
   coloured liquid. One WebGL canvas per card, one fragment shader,
   no 3D library: the "3D" is a fake pillow normal, a Fresnel rim and
   a wobbling surface line, which is all a flat card needs.

   - The bag's edge is only a hairline plus a Fresnel gloss; the liquid
     fades toward the border so the silhouette is barely there.
   - It sloshes by itself: each frame it reads how far its own box moved
     on screen and feeds that into a damped oscillator, so turning the
     carousel (or panning a board) sloshes the liquid with no coupling
     to whoever is moving it.
   - Pauses off-screen and in hidden tabs; under reduced motion it draws
     one still frame. Pixel ratio is capped at 1.5. */

import { useEffect, useRef } from 'react';
import { stopsOf, type Rgb } from '@/lib/css-color-stops';

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform float uSlosh;
uniform vec3 uA;
uniform vec3 uB;
varying vec2 vUv;

float sdRoundBox(vec2 p, vec2 b, float r) {
  vec2 q = abs(p) - b + r;
  return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
}
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
             mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}

void main() {
  float asp = uRes.x / uRes.y;
  vec2 p = (vUv - 0.5) * vec2(asp, 1.0);
  vec2 hs = vec2(asp * 0.5, 0.5) - 0.004;
  float r = 0.07;
  float d = sdRoundBox(p, hs, r);
  float aa = 1.5 / uRes.y;
  float inside = smoothstep(aa, -aa, d);
  if (inside <= 0.0) { gl_FragColor = vec4(0.0); return; }

  float t = uTime;
  float sl = uSlosh;

  /* the bag: a pillow. 'edge' is 0 at the border and 1 well inside */
  float edge = clamp(-d / 0.16, 0.0, 1.0);
  vec2 e = vec2(0.002, 0.0);
  vec2 g = vec2(
    sdRoundBox(p + e.xy, hs, r) - sdRoundBox(p - e.xy, hs, r),
    sdRoundBox(p + e.yx, hs, r) - sdRoundBox(p - e.yx, hs, r));
  g = g / (length(g) + 1e-5);
  vec3 n = normalize(vec3(g * (1.0 - edge) * 0.9, 0.6 + 0.4 * edge));
  /* wrinkles in the plastic */
  vec2 q = p * 7.0;
  n.xy += vec2(noise(q + 3.1) - noise(q + 7.7), noise(q + 1.3) - noise(q + 9.1)) * 0.12 * (0.3 + edge);
  n = normalize(n);
  float fres = pow(1.0 - n.z, 2.5);

  /* the liquid: fills 80% of the bag, surface wobbles and tilts with slosh */
  float amp = 0.010 + 0.032 * min(abs(sl), 1.0);
  float ys = 0.30 + sl * p.x * 0.35
           + amp * sin(p.x * 10.0 + t * 1.6)
           + amp * 0.5 * sin(p.x * 21.0 - t * 2.3 + sl * 3.0);
  float liquid = smoothstep(0.006, -0.006, p.y - ys);
  float y01 = clamp(p.y + 0.5, 0.0, 1.0);
  vec3 liq = mix(uB, uA, y01);
  liq += 0.10 * smoothstep(0.35, 0.0, length(p - vec2(-0.1, -0.05)));
  liq += 0.05 * smoothstep(0.55, 0.8, noise(p * 6.0 + vec2(t * 0.2, -t * 0.15)));

  /* a few bubbles, rising slowly */
  float bub = 0.0;
  for (int i = 0; i < 5; i++) {
    float fi = float(i);
    float rise = fract(t * 0.025 * (0.6 + hash(vec2(fi, 2.0))) + hash(vec2(fi, 3.0)));
    vec2 bp = vec2((hash(vec2(fi, 1.0)) - 0.5) * asp * 0.7 + sin(t * 0.7 + fi) * 0.015,
                   -0.45 + rise * 0.8);
    float br = 0.010 + 0.016 * hash(vec2(fi, 4.0));
    float bd = length(p - bp) - br;
    float below = step(bp.y + br, ys);
    bub += below * (smoothstep(0.004, 0.0, abs(bd)) * 0.5
         + smoothstep(br * 0.5, 0.0, length(p - bp - vec2(-br * 0.35, br * 0.35))) * 0.4);
  }
  liq += bub * liquid;

  vec3 air = mix(uA, vec3(1.0), 0.6);
  vec3 col = mix(air, liq, liquid);
  float aLiq = 0.62 + 0.30 * smoothstep(0.0, 0.10, -d);
  float a = mix(0.05 + 0.10 * fres, aLiq, liquid);

  /* the surface line catching light */
  float line = exp(-abs(p.y - ys) * 120.0);
  col += line * 0.5;
  a += line * 0.25;

  /* a soft streak of light across the plastic */
  float s = p.x * 0.8 - p.y * 0.35;
  float spec = smoothstep(0.045, 0.0, abs(s + 0.18 + 0.04 * sin(t * 0.4))) * (0.5 + 0.5 * edge) * 0.35;
  col += spec;
  a += spec * 0.6;

  /* the hairline edge and the gloss that makes it read as plastic */
  float rim = smoothstep(0.010, 0.0, abs(d + 0.004));
  col = mix(col, vec3(1.0), rim * 0.5);
  a = max(a, rim * 0.35);
  col += fres * 0.25;
  a += fres * 0.15;

  a = clamp(a, 0.0, 1.0) * inside;
  gl_FragColor = vec4(clamp(col, 0.0, 1.0) * a, a);
}`;

export interface LiquidCardProps {
  /** A CSS colour or gradient; its first and last colours tint the liquid. */
  accent: string;
  className?: string;
}

export function LiquidCard({ accent, className }: LiquidCardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const colors = useRef<[Rgb, Rgb]>(stopsOf(accent));
  const redraw = useRef<(() => void) | null>(null);

  useEffect(() => {
    colors.current = stopsOf(accent);
    redraw.current?.();
  }, [accent]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      powerPreference: 'low-power',
    });
    if (!gl) {
      /* no WebGL: fall back to a flat accent card */
      canvas.style.background = accent;
      return;
    }

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      return sh;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn('LiquidCard shader failed:', gl.getProgramInfoLog(prog));
      canvas.style.background = accent;
      return;
    }
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = {
      res: gl.getUniformLocation(prog, 'uRes'),
      time: gl.getUniformLocation(prog, 'uTime'),
      slosh: gl.getUniformLocation(prog, 'uSlosh'),
      a: gl.getUniformLocation(prog, 'uA'),
      b: gl.getUniformLocation(prog, 'uB'),
    };

    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let raf = 0;
    let visible = true;
    let t = 0;
    let prevX: number | null = null;
    let prevT = 0;
    let slosh = 0;
    let sloshV = 0;

    const draw = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(u.res, w, h);
      gl.uniform1f(u.time, t);
      gl.uniform1f(u.slosh, slosh);
      gl.uniform3fv(u.a, colors.current[0]);
      gl.uniform3fv(u.b, colors.current[1]);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    };
    redraw.current = draw;

    const frame = (now: number) => {
      raf = 0;
      if (!visible || document.hidden) return;
      const dt = prevT ? Math.min((now - prevT) / 16.67, 2.5) : 1;
      prevT = now;
      t += (dt * 16.67) / 1000;
      /* how far this card moved on screen since the last frame. A
         bounding rect read per frame forces layout; it is three cards. */
      const x = canvas.getBoundingClientRect().left;
      const vx = prevX == null ? 0 : (x - prevX) / dt;
      prevX = x;
      /* underdamped oscillator, pushed against the motion */
      sloshV += (-0.05 * slosh - 0.11 * sloshV) * dt - vx * 0.010 * dt;
      slosh = Math.max(-1.5, Math.min(1.5, slosh + sloshV * dt));
      draw();
      raf = requestAnimationFrame(frame);
    };

    const start = () => {
      if (still || raf || !visible || document.hidden) return;
      prevT = 0;
      prevX = null;
      raf = requestAnimationFrame(frame);
    };

    const io = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) start();
    });
    io.observe(canvas);
    const onVis = () => {
      if (!document.hidden) start();
    };
    document.addEventListener('visibilitychange', onVis);
    const ro = new ResizeObserver(() => {
      if (still) draw();
    });
    ro.observe(canvas);
    const onLost = (e: Event) => e.preventDefault();
    canvas.addEventListener('webglcontextlost', onLost);

    draw();
    start();

    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVis);
      canvas.removeEventListener('webglcontextlost', onLost);
      redraw.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- accent only matters for the no-WebGL fallback
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      aria-hidden="true"
      style={{ width: '100%', height: '100%', display: 'block' }}
    />
  );
}
