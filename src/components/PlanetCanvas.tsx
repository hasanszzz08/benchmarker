"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import { GammaCorrectionShader } from "three/examples/jsm/shaders/GammaCorrectionShader.js";
import { CopyShader } from "three/examples/jsm/shaders/CopyShader.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

const ASSET_BASE_URL =
  "https://api.getlayers.ai/storage/v1/object/public/public/assets/ascend-d9857ad1f2";
const PLANET_GLB = `${ASSET_BASE_URL}/planet.glb`;
const PLANET_LIGHTS_GLB = `${ASSET_BASE_URL}/planet-lights.glb`;
const PLANET_CLOUDS_PNG = `${ASSET_BASE_URL}/planet-clouds.png`;
const DRACO_DECODER_PATH =
  "https://www.gstatic.com/draco/versioned/decoders/1.5.5/";

const CONFIG = {
  rimColor: "#c1faff",
  rimPower: 2.4,
  nightLights: 10,
  terrainDepth: 0.33,
  terrainShade: 1.3,
  oceanGlint: 0.45,
  oceanDeep: 0.12,
  oceanFlow: 3,
  oceanFlowSpeed: 0.8,
  oceanFlowScale: 2.1,
  glowColor: "#3a6cff",
  glowIntensity: 3.35,
  planetRadius: 1.95,
  spin: 0.03,
  initRotation: 2.07,
  tilt: 0.37,
  autoRotate: 0,
  cloud1Height: 1.005,
  cloud1Opacity: 0.6,
  cloud1Spin: 0.06,
  cloud2Height: 1.03,
  cloud2Opacity: 0.5,
  cloud2Spin: 0.14,
  cloud3Height: 1.075,
  cloud3Opacity: 0.5,
  cloud3Spin: 0.1,
  bgColor: "#040a1e",
  flameColor: "#3a6cff",
  flameColor2: "#c1faff",
  flameAmt: 0.15,
  atmoColor: "#9fc4ff",
  atmoCount: 320,
  atmoSize: 22,
  atmoSpeed: 0.8,
  starColor: "#cfe0ff",
  starCount: 1400,
  starSize: 1.6,
  starFlicker: 1,
  markerColor: "#ffd27a",
  markerCount: 60,
  markerSize: 16,
  markerSpeed: 0.5,
} as const;

const LAYERS = {
  NONE: 0,
  TORUS_SCENE: 1,
  BLOOM_SCENE: 2,
  ENTIRE_SCENE: 3,
} as const;

interface Stop {
  p: number;
  v: number;
}

const STOPS_X: Stop[] = [
  { p: 0, v: 0 },
  { p: 0.32, v: -3.1 },
  { p: 0.64, v: 3.2 },
  { p: 1, v: 0 },
];
const STOPS_Y: Stop[] = [
  { p: 0, v: -4.5 },
  { p: 0.32, v: 0.55 },
  { p: 0.64, v: 0.45 },
  { p: 1, v: 0.15 },
];
const STOPS_S: Stop[] = [
  { p: 0, v: 2.15 },
  { p: 0.32, v: 1.0 },
  { p: 0.64, v: 0.92 },
  { p: 1, v: 1.12 },
];

const SNOISE = /* glsl */ `
vec4 permute(vec4 x){return mod(((x*34.0)+1.0)*x, 289.0);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159 - 0.85373472095314 * r;}
float snoise(vec3 v){
  const vec2 C = vec2(1.0/6.0, 1.0/3.0); const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
  vec3 i = floor(v + dot(v, C.yyy)); vec3 x0 = v - i + dot(i, C.xxx);
  vec3 g = step(x0.yzx, x0.xyz); vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy); vec3 i2 = max(g.xyz, l.zxy);
  vec3 x1 = x0 - i1 + 1.0 * C.xxx; vec3 x2 = x0 - i2 + 2.0 * C.xxx; vec3 x3 = x0 - 1.0 + 3.0 * C.xxx;
  i = mod(i, 289.0);
  vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
  float n_ = 1.0/7.0; vec3 ns = n_ * D.wyz - D.xzx;
  vec4 j = p - 49.0 * floor(p * ns.z *ns.z);
  vec4 x_ = floor(j * ns.z); vec4 y_ = floor(j - 7.0 * x_);
  vec4 x = x_ *ns.x + ns.yyyy; vec4 y = y_ *ns.x + ns.yyyy; vec4 h = 1.0 - abs(x) - abs(y);
  vec4 b0 = vec4(x.xy, y.xy); vec4 b1 = vec4(x.zw, y.zw);
  vec4 s0 = floor(b0)*2.0 + 1.0; vec4 s1 = floor(b1)*2.0 + 1.0; vec4 sh = -step(h, vec4(0.0));
  vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy; vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww;
  vec3 p0 = vec3(a0.xy,h.x); vec3 p1 = vec3(a0.zw,h.y); vec3 p2 = vec3(a1.xy,h.z); vec3 p3 = vec3(a1.zw,h.w);
  vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
  p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
  vec4 m = max(0.5 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0); m = m * m;
  return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
}
`;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

function hexToVec3(hex: string): THREE.Vector3 {
  const c = new THREE.Color(hex);
  return new THREE.Vector3(c.r, c.g, c.b);
}

function sampleStops(stops: Stop[], p: number): number {
  if (p <= stops[0].p) return stops[0].v;
  for (let i = 0; i < stops.length - 1; i++) {
    const a = stops[i];
    const b = stops[i + 1];
    if (p <= b.p) {
      const t = clamp((p - a.p) / (b.p - a.p), 0, 1);
      const st = t * t * (3 - 2 * t);
      return lerp(a.v, b.v, st);
    }
  }
  return stops[stops.length - 1].v;
}

function createEmptyTexture(): THREE.DataTexture {
  const tex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
  tex.needsUpdate = true;
  return tex;
}

function createProceduralPlanetTextures(): {
  dayMap: THREE.CanvasTexture;
  nightMap: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 512;

  const dayCanvas = document.createElement("canvas");
  dayCanvas.width = w;
  dayCanvas.height = h;
  const dCtx = dayCanvas.getContext("2d");

  const nightCanvas = document.createElement("canvas");
  nightCanvas.width = w;
  nightCanvas.height = h;
  const nCtx = nightCanvas.getContext("2d");

  if (dCtx && nCtx) {
    // Deep oceanic base (blue dominant so shader ocean mask triggers accurately)
    dCtx.fillStyle = "#0b2447";
    dCtx.fillRect(0, 0, w, h);
    nCtx.fillStyle = "#000000";
    nCtx.fillRect(0, 0, w, h);

    // Stylized tectonic continent blobs with muted emerald/slate earth tones
    const blobs = [
      { cx: 230, cy: 170, rx: 95, ry: 55 },
      { cx: 300, cy: 290, rx: 52, ry: 78 },
      { cx: 520, cy: 165, rx: 72, ry: 45 },
      { cx: 545, cy: 265, rx: 58, ry: 82 },
      { cx: 690, cy: 165, rx: 120, ry: 65 },
      { cx: 810, cy: 325, rx: 58, ry: 42 },
    ];

    blobs.forEach((b, idx) => {
      dCtx.save();
      dCtx.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.1; a += 0.18) {
        const wobble =
          1 +
          0.18 * Math.sin(a * 3 + idx * 1.7) +
          0.1 * Math.cos(a * 5 - idx * 0.9);
        const px = b.cx + Math.cos(a) * b.rx * wobble;
        const py = b.cy + Math.sin(a) * b.ry * wobble;
        if (a === 0) dCtx.moveTo(px, py);
        else dCtx.lineTo(px, py);
      }
      dCtx.closePath();
      dCtx.fillStyle = "#1d4a4c";
      dCtx.fill();

      // City light clusters within land regions
      for (let k = 0; k < 28; k++) {
        const ang = (k * 2.399 + idx) % (Math.PI * 2);
        const dist = ((k * 37) % 100) / 115;
        const lx = b.cx + Math.cos(ang) * b.rx * dist * 0.72;
        const ly = b.cy + Math.sin(ang) * b.ry * dist * 0.72;
        nCtx.fillStyle = k % 3 === 0 ? "#ffd27a" : "#ffb86c";
        nCtx.beginPath();
        nCtx.arc(lx, ly, 1.4 + (k % 3) * 0.6, 0, Math.PI * 2);
        nCtx.fill();
      }
      dCtx.restore();
    });
  }

  const dayMap = new THREE.CanvasTexture(dayCanvas);
  dayMap.encoding = THREE.sRGBEncoding;
  dayMap.needsUpdate = true;

  const nightMap = new THREE.CanvasTexture(nightCanvas);
  nightMap.encoding = THREE.sRGBEncoding;
  nightMap.needsUpdate = true;

  return { dayMap, nightMap };
}

function createProceduralCloudTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, size, size);
    for (let i = 0; i < 220; i++) {
      const x = ((i * 73) % size);
      const y = ((i * 137) % size);
      const r = 18 + (i % 40);
      const g = ctx.createRadialGradient(x, y, 2, x, y, r);
      g.addColorStop(0, "rgba(255,255,255,0.22)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 5);
  return tex;
}

function buildLandMarkerPoints(
  mesh: THREE.Mesh,
  markerTimeUniform: { value: number },
  resUniform: { value: THREE.Vector2 }
): THREE.Points | null {
  const geo = mesh.geometry;
  const posAttr = geo.attributes.position as THREE.BufferAttribute | undefined;
  const uvAttr = geo.attributes.uv as THREE.BufferAttribute | undefined;
  if (!posAttr) return null;

  // Read base-color texture into offscreen canvas to reject ocean pixels
  let imgData: Uint8ClampedArray | null = null;
  let texW = 0;
  let texH = 0;

  const mat = mesh.material as THREE.MeshStandardMaterial;
  const mapImg = mat?.map?.image as
    | HTMLImageElement
    | HTMLCanvasElement
    | ImageBitmap
    | undefined;
  if (mapImg && "width" in mapImg && mapImg.width > 0 && mapImg.height > 0) {
    try {
      const c = document.createElement("canvas");
      texW = Math.min(1024, mapImg.width);
      texH = Math.min(512, mapImg.height);
      c.width = texW;
      c.height = texH;
      const ctx = c.getContext("2d");
      if (ctx) {
        ctx.drawImage(mapImg as CanvasImageSource, 0, 0, texW, texH);
        imgData = ctx.getImageData(0, 0, texW, texH).data;
      }
    } catch {
      imgData = null;
    }
  }

  const index = geo.index;
  const triCount = index
    ? Math.floor(index.count / 3)
    : Math.floor(posAttr.count / 3);
  if (triCount <= 0) return null;

  const areas = new Float32Array(triCount);
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const e1 = new THREE.Vector3();
  const e2 = new THREE.Vector3();
  let totalArea = 0;

  for (let i = 0; i < triCount; i++) {
    const i0 = index ? index.getX(i * 3) : i * 3;
    const i1 = index ? index.getX(i * 3 + 1) : i * 3 + 1;
    const i2 = index ? index.getX(i * 3 + 2) : i * 3 + 2;
    vA.fromBufferAttribute(posAttr, i0);
    vB.fromBufferAttribute(posAttr, i1);
    vC.fromBufferAttribute(posAttr, i2);
    e1.subVectors(vB, vA);
    e2.subVectors(vC, vA);
    const area = 0.5 * e1.cross(e2).length();
    totalArea += area;
    areas[i] = totalArea;
  }

  const uvA = new THREE.Vector2();
  const uvB = new THREE.Vector2();
  const uvC = new THREE.Vector2();

  const positions: number[] = [];
  const seeds: number[] = [];
  const maxAttempts = CONFIG.markerCount * 35;
  let attempts = 0;

  while (
    seeds.length < CONFIG.markerCount &&
    attempts < maxAttempts &&
    totalArea > 0
  ) {
    attempts++;
    const target = Math.random() * totalArea;
    let lo = 0;
    let hi = triCount - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (areas[mid] < target) lo = mid + 1;
      else hi = mid;
    }

    const i0 = index ? index.getX(lo * 3) : lo * 3;
    const i1 = index ? index.getX(lo * 3 + 1) : lo * 3 + 1;
    const i2 = index ? index.getX(lo * 3 + 2) : lo * 3 + 2;

    let r1 = Math.random();
    let r2 = Math.random();
    if (r1 + r2 > 1) {
      r1 = 1 - r1;
      r2 = 1 - r2;
    }
    const r0 = 1 - r1 - r2;

    if (imgData && uvAttr) {
      uvA.fromBufferAttribute(uvAttr, i0);
      uvB.fromBufferAttribute(uvAttr, i1);
      uvC.fromBufferAttribute(uvAttr, i2);
      const u = clamp(uvA.x * r0 + uvB.x * r1 + uvC.x * r2, 0, 1);
      const v = clamp(uvA.y * r0 + uvB.y * r1 + uvC.y * r2, 0, 1);
      const px = Math.min(texW - 1, Math.floor(u * texW));
      const py = Math.min(texH - 1, Math.floor((1 - v) * texH));
      const idx = (py * texW + px) * 4;
      const cr = imgData[idx];
      const cg = imgData[idx + 1];
      const cb = imgData[idx + 2];
      // Reject ocean pixels where blue dominates
      if (cb > cr + 6 && cb > cg + 6) continue;
    }

    vA.fromBufferAttribute(posAttr, i0);
    vB.fromBufferAttribute(posAttr, i1);
    vC.fromBufferAttribute(posAttr, i2);
    const p = new THREE.Vector3()
      .addScaledVector(vA, r0)
      .addScaledVector(vB, r1)
      .addScaledVector(vC, r2)
      .multiplyScalar(1.012);

    positions.push(p.x, p.y, p.z);
    seeds.push(Math.random());
  }

  if (seeds.length === 0) return null;

  const pointsGeo = new THREE.BufferGeometry();
  pointsGeo.setAttribute(
    "position",
    new THREE.Float32BufferAttribute(positions, 3)
  );
  pointsGeo.setAttribute("seed", new THREE.Float32BufferAttribute(seeds, 1));

  const pointsMat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: markerTimeUniform,
      uColor: { value: hexToVec3(CONFIG.markerColor) },
      uSize: { value: CONFIG.markerSize },
      uSpeed: { value: CONFIG.markerSpeed },
      uRes: resUniform,
    },
    vertexShader: /* glsl */ `
      attribute float seed;
      uniform float uSize;
      uniform vec2 uRes;
      varying float vSeed;
      varying float vFade;
      void main(){
        vSeed = seed;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vec3 vn = normalize(normalMatrix * normalize(position));
        vec3 vd = normalize(-mv.xyz);
        vFade = smoothstep(0.15, 0.5, dot(vn, vd));
        gl_PointSize = max(uSize * uRes.y / 900.0 * (7.0 / max(-mv.z, 1.0)), 2.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColor;
      uniform float uTime;
      uniform float uSpeed;
      varying float vSeed;
      varying float vFade;
      void main(){
        if (vFade <= 0.001) discard;
        vec2 p = gl_PointCoord - 0.5;
        float d = length(p) * 2.0;
        if (d > 1.0) discard;
        float core = smoothstep(0.30, 0.0, d) * 1.2;
        float ph = fract(uTime * uSpeed + vSeed);
        float ring = smoothstep(0.07, 0.0, abs(d - ph)) * (1.0 - ph);
        gl_FragColor = vec4(uColor, clamp(core + ring, 0.0, 1.0) * vFade);
      }
    `,
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthTest: true,
    depthWrite: false,
  });

  const points = new THREE.Points(pointsGeo, pointsMat);
  points.layers.set(LAYERS.ENTIRE_SCENE);
  points.layers.enable(LAYERS.BLOOM_SCENE);
  points.renderOrder = 3;
  return points;
}

export default function PlanetCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    let renderer: THREE.WebGL1Renderer;
    try {
      renderer = new THREE.WebGL1Renderer({
        canvas,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let w = window.innerWidth;
    let h = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.VSMShadowMap;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x000000);

    const camera = new THREE.PerspectiveCamera(40, w / Math.max(h, 1), 0.1, 200);
    camera.position.set(0, 0, 8);
    camera.layers.enable(LAYERS.TORUS_SCENE);
    camera.layers.enable(LAYERS.BLOOM_SCENE);
    camera.layers.enable(LAYERS.ENTIRE_SCENE);
    scene.add(camera);

    const ambientLight = new THREE.AmbientLight(0xffffff, 1.8);
    ambientLight.layers.set(LAYERS.ENTIRE_SCENE);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(0, 10, 2);
    dirLight.layers.set(LAYERS.ENTIRE_SCENE);
    scene.add(dirLight);

    const sharedRes = { value: new THREE.Vector2(w * dpr, h * dpr) };
    const planetTimeUniform = { value: 0 };
    const cloudTimeUniform = { value: 0 };
    const starTimeUniform = { value: 0 };
    const markerTimeUniform = { value: 0 };
    const atmoTimeUniform = { value: 0 };

    const blackHaloTex = createEmptyTexture();

    // Three-composer postprocessing chain
    const torusComposer = new EffectComposer(renderer);
    torusComposer.renderToScreen = false;
    torusComposer.setPixelRatio(dpr);
    torusComposer.setSize(w, h);
    torusComposer.addPass(new RenderPass(scene, camera));
    torusComposer.addPass(new ShaderPass(GammaCorrectionShader));
    torusComposer.addPass(
      new UnrealBloomPass(new THREE.Vector2(w, h), 0.22, 0.2, 0)
    );
    torusComposer.addPass(new ShaderPass(CopyShader));

    const bloomComposer = new EffectComposer(renderer);
    bloomComposer.renderToScreen = false;
    bloomComposer.setPixelRatio(dpr);
    bloomComposer.setSize(w, h);
    bloomComposer.addPass(new RenderPass(scene, camera));
    bloomComposer.addPass(
      new UnrealBloomPass(new THREE.Vector2(w, h), 0.5, 0.6, 0)
    );
    bloomComposer.addPass(new ShaderPass(GammaCorrectionShader));

    const FinalPass = {
      uniforms: {
        iTime: { value: 0 },
        tDiffuse: { value: null },
        torusTexture: { value: torusComposer.renderTarget1.texture },
        bloomTexture: { value: bloomComposer.renderTarget1.texture },
        haloTexture: { value: blackHaloTex },
        uBg: { value: hexToVec3(CONFIG.bgColor) },
        uFlameA: { value: hexToVec3(CONFIG.flameColor) },
        uFlameB: { value: hexToVec3(CONFIG.flameColor2) },
        uFlameAmt: { value: CONFIG.flameAmt },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main(){ vUv = uv; gl_Position = vec4(position, 1.0); }
      `,
      fragmentShader: /* glsl */ `
        uniform float iTime;
        uniform sampler2D tDiffuse;
        uniform sampler2D bloomTexture;
        uniform sampler2D torusTexture;
        uniform sampler2D haloTexture;
        uniform vec3 uBg;
        uniform vec3 uFlameA;
        uniform vec3 uFlameB;
        uniform float uFlameAmt;
        varying vec2 vUv;
        vec3 warp3d(vec3 pos, float t){
          float curv=.8,a=1.9,b=0.7; pos*=2.;
          pos.x+=curv*sin(t+a*pos.y)+t*b; pos.y+=curv*cos(t+a*pos.x);
          pos.y+=curv*sin(t+a*pos.z)+t*b; pos.z+=curv*cos(t+a*pos.y);
          pos.z+=curv*sin(t+a*pos.x)+t*b; pos.x+=curv*cos(t+a*pos.z);
          return 0.5+0.5*cos(pos.xyz+vec3(1,2,4));
        }
        void main(){
          vec2 uv = 2.*vUv - 1.;
          vec3 w = pow(warp3d(vec3(uv.x, sin(uv.y), uv.y), iTime*1.5), vec3(1.5));
          vec3 flame = 1.5*uFlameA*w.x; flame*=w.y; flame += uFlameB*w.z;
          flame *= smoothstep(0.25, 1., abs(uv.y));
          float md = smoothstep(-0.7, 1., -uv.y*uv.x); flame *= md*md;
          vec3 bg = uBg * (1.0 - 0.4 * length(uv));
          vec3 halo = texture2D(haloTexture, vUv).xyz;
          gl_FragColor = vec4(
            bg + flame*uFlameAmt + texture2D(bloomTexture, vUv).xyz + texture2D(torusTexture, vUv).xyz + texture2D(tDiffuse, vUv).xyz + halo,
            1.
          );
        }
      `,
    };

    const finalPass = new ShaderPass(FinalPass);
    const finalComposer = new EffectComposer(renderer);
    finalComposer.setPixelRatio(dpr);
    finalComposer.setSize(w, h);
    finalComposer.addPass(new RenderPass(scene, camera));
    finalComposer.addPass(finalPass);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.enabled = false;
    controls.autoRotate = true;
    controls.autoRotateSpeed = CONFIG.autoRotate;
    controls.minDistance = 3.5;
    controls.maxDistance = 16;
    controls.target.set(0, 0, 0);

    // Scene hierarchy
    const worldGroup = new THREE.Group();
    worldGroup.position.set(STOPS_X[0].v, STOPS_Y[0].v, 0);
    worldGroup.scale.setScalar(STOPS_S[0].v);
    scene.add(worldGroup);

    const planetGroup = new THREE.Group();
    planetGroup.rotation.z = CONFIG.tilt;
    planetGroup.rotation.y = CONFIG.initRotation;
    worldGroup.add(planetGroup);

    const cloudGroup = new THREE.Group();
    cloudGroup.rotation.z = CONFIG.tilt;
    cloudGroup.visible = false;
    worldGroup.add(cloudGroup);

    // Atmosphere halo billboard
    const glowGeo = new THREE.PlaneGeometry(2, 2);
    const glowMat = new THREE.ShaderMaterial({
      uniforms: {
        uGlow: { value: hexToVec3(CONFIG.glowColor) },
        uIntensity: { value: CONFIG.glowIntensity },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main(){ vUv=uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uGlow;
        uniform float uIntensity;
        varying vec2 vUv;
        void main(){
          float d = length(vUv - 0.5) * 2.0;
          float a = pow(clamp(1.0 - d, 0.0, 1.0), 2.2);
          gl_FragColor = vec4(uGlow * a * uIntensity, a);
        }
      `,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const glowMesh = new THREE.Mesh(glowGeo, glowMat);
    glowMesh.scale.setScalar(CONFIG.planetRadius * 2.3);
    glowMesh.layers.set(LAYERS.ENTIRE_SCENE);
    glowMesh.renderOrder = 0;
    worldGroup.add(glowMesh);

    // Ambient atmosphere motes
    const motePos = new Float32Array(CONFIG.atmoCount * 3);
    const moteSize = new Float32Array(CONFIG.atmoCount);
    const moteSeed = new Float32Array(CONFIG.atmoCount);
    for (let i = 0; i < CONFIG.atmoCount; i++) {
      motePos[i * 3] = Math.random() * 2 - 1;
      motePos[i * 3 + 1] = Math.random() * 2 - 1;
      motePos[i * 3 + 2] = Math.random() * 2 - 1;
      moteSize[i] = CONFIG.atmoSize * (0.4 + Math.random());
      moteSeed[i] = Math.random() * Math.PI * 2;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute("position", new THREE.BufferAttribute(motePos, 3));
    moteGeo.setAttribute("size", new THREE.BufferAttribute(moteSize, 1));
    moteGeo.setAttribute("seed", new THREE.BufferAttribute(moteSeed, 1));
    const moteMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: atmoTimeUniform,
        uRes: sharedRes,
        uColor: { value: hexToVec3(CONFIG.atmoColor) },
      },
      vertexShader: /* glsl */ `
        attribute float size; attribute float seed; uniform float uTime; uniform vec2 uRes;
        varying float vA;
        vec3 warp(vec3 p, float t){ float c=0.9,a=1.9,b=0.02,s=0.05; p*=2.;
          p.x+=c*sin(s*t+a*p.y)+t*b; p.y+=c*cos(s*t+a*p.x); p.y+=c*sin(s*t+a*p.z)+t*b;
          p.z+=c*cos(s*t+a*p.y); p.z+=c*sin(s*t+a*p.x)+t*b; p.x+=c*cos(s*t+a*p.z);
          return cos(p+vec3(1,2,4)); }
        void main(){
          vec3 v = position*4.0 + warp(position, uTime)*1.2;
          vec4 mv = modelViewMatrix * vec4(v, 1.0);
          float r = length(v); float farF = 1.0 - smoothstep(5.0, 6.5, r); float nearF = smoothstep(0.0, 0.5, -mv.z);
          vA = farF * nearF;
          gl_PointSize = size * uRes.y / 900.0 / max(-mv.z, 0.1);
          gl_PointSize = max(gl_PointSize, 1.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor; varying float vA;
        void main(){ vec2 p = gl_PointCoord - 0.5; float l = length(p); if (l > 0.5) discard;
          float tex = smoothstep(0.5, 0.0, l); gl_FragColor = vec4(uColor * tex, tex * vA * 0.55); }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
    });
    const motePoints = new THREE.Points(moteGeo, moteMat);
    motePoints.layers.set(LAYERS.ENTIRE_SCENE);
    motePoints.frustumCulled = false;
    motePoints.onBeforeRender = () => {
      const nowSec = performance.now() * 0.001;
      atmoTimeUniform.value = nowSec * CONFIG.atmoSpeed * 8;
      motePoints.position.copy(camera.position);
      finalPass.uniforms.iTime.value = nowSec;
    };
    scene.add(motePoints);

    // Starfield on sphere r = 90
    const starPos = new Float32Array(CONFIG.starCount * 3);
    const starSeed = new Float32Array(CONFIG.starCount);
    const starBright = new Float32Array(CONFIG.starCount);
    for (let i = 0; i < CONFIG.starCount; i++) {
      const u = Math.random();
      const v = Math.random();
      const theta = 2 * Math.PI * u;
      const phi = Math.acos(2 * v - 1);
      const r = 90;
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      starPos[i * 3 + 2] = r * Math.cos(phi);
      starSeed[i] = Math.random() * 100;
      starBright[i] = 0.35 + Math.random() * 0.65;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
    starGeo.setAttribute("seed", new THREE.BufferAttribute(starSeed, 1));
    starGeo.setAttribute("bright", new THREE.BufferAttribute(starBright, 1));
    const starMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: starTimeUniform,
        uSize: { value: CONFIG.starSize },
        uFlicker: { value: CONFIG.starFlicker },
        uColor: { value: hexToVec3(CONFIG.starColor) },
        uRes: sharedRes,
      },
      vertexShader: /* glsl */ `
        attribute float seed; attribute float bright;
        uniform float uTime; uniform float uSize; uniform float uFlicker; uniform vec2 uRes;
        varying float vTw;
        void main(){
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          float tw = 0.6 + 0.4 * sin(uTime * uFlicker + seed);
          vTw = bright * tw;
          gl_PointSize = max(uSize * uRes.y / 900.0 * (90.0 / max(-mv.z, 1.0)), 1.0);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor; varying float vTw;
        void main(){
          vec2 p = gl_PointCoord - 0.5; float l = length(p); if (l > 0.5) discard;
          float core = smoothstep(0.5, 0.0, l);
          gl_FragColor = vec4(uColor, core * vTw);
        }
      `,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: true,
    });
    const starPoints = new THREE.Points(starGeo, starMat);
    starPoints.layers.set(LAYERS.ENTIRE_SCENE);
    starPoints.frustumCulled = false;
    scene.add(starPoints);

    // Helper: inject custom day/night + rim + ocean-glint shader onto planet MeshStandardMaterial
    const applyPlanetShader = (
      baseMat: THREE.MeshStandardMaterial,
      nightTex: THREE.Texture
    ) => {
      const mat = baseMat.clone();
      mat.metalness = 0;
      mat.roughness = 1;
      mat.envMapIntensity = 0;
      mat.needsUpdate = true;
      mat.onBeforeCompile = (shader) => {
        shader.uniforms.time = planetTimeUniform;
        shader.uniforms.noiseScale = { value: 30 };
        shader.uniforms.speedX = { value: 1.5 };
        shader.uniforms.speedY = { value: 2.0 };
        shader.uniforms.speedZ = { value: 2.5 };
        shader.uniforms.rimColor = { value: hexToVec3(CONFIG.rimColor) };
        shader.uniforms.rimPower = { value: CONFIG.rimPower };
        shader.uniforms.nightBlendTexture = { value: nightTex };
        shader.uniforms.nightLights = { value: CONFIG.nightLights };
        shader.uniforms.terrainDepth = { value: CONFIG.terrainDepth };
        shader.uniforms.terrainShade = { value: CONFIG.terrainShade };
        shader.uniforms.oceanGlint = { value: CONFIG.oceanGlint };
        shader.uniforms.oceanDeep = { value: CONFIG.oceanDeep };
        shader.uniforms.oceanFlow = { value: CONFIG.oceanFlow };
        shader.uniforms.oceanFlowSpeed = { value: CONFIG.oceanFlowSpeed };
        shader.uniforms.oceanFlowScale = { value: CONFIG.oceanFlowScale };

        shader.vertexShader =
          `varying vec2 vCustomUv;\n` +
          shader.vertexShader.replace(
            "void main() {",
            "void main() {\n  vCustomUv = uv;"
          );
        // Handle minified `void main(){` too
        if (!shader.vertexShader.includes("vCustomUv = uv;")) {
          shader.vertexShader = shader.vertexShader.replace(
            /void\s+main\s*\(\s*\)\s*\{/,
            "void main() {\n  vCustomUv = uv;"
          );
        }

        const fragUniforms = /* glsl */ `
          varying vec2 vCustomUv;
          uniform float time;
          uniform float noiseScale;
          uniform float speedX;
          uniform float speedY;
          uniform float speedZ;
          uniform vec3 rimColor;
          uniform float rimPower;
          uniform sampler2D nightBlendTexture;
          uniform float nightLights;
          uniform float terrainDepth;
          uniform float terrainShade;
          uniform float oceanGlint;
          uniform float oceanDeep;
          uniform float oceanFlow;
          uniform float oceanFlowSpeed;
          uniform float oceanFlowScale;
          ${SNOISE}
        `;

        shader.fragmentShader =
          fragUniforms +
          shader.fragmentShader.replace(
            "#include <dithering_fragment>",
            /* glsl */ `
              #include <dithering_fragment>
              vec3 normalizedNormal = normalize(vNormal);
              vec3 viewDir = normalize(vViewPosition);
              float rim = 1.0 - max(dot(viewDir, normalizedNormal), 0.0);
              rim = pow(rim, rimPower); rim = pow(rim, 1.5); rim *= 0.7;
              vec3 currentColor = gl_FragColor.rgb;
              float blueDom = currentColor.b - max(currentColor.r, currentColor.g);
              float waterMask = clamp(smoothstep(-0.005, 0.03, blueDom), 0.0, 1.0);
              float shimmer = snoise(vec3(vCustomUv.x * noiseScale + time * speedX, vCustomUv.y * noiseScale - time * speedY, time * speedZ));
              gl_FragColor.rgb += waterMask * shimmer * 0.025;
              float fT = time * oceanFlowSpeed * 4.0;
              float fS = 4.0 * oceanFlowScale;
              float warp = snoise(vec3(vCustomUv.x * fS - fT * 0.5, vCustomUv.y * fS + fT * 0.4, fT * 0.5));
              float flow = snoise(vec3(vCustomUv.x * fS * 2.0 + fT * 0.6 + warp, vCustomUv.y * fS * 2.0 - fT * 0.5, fT * 0.7));
              flow = warp * 0.6 + flow * 0.4;
              gl_FragColor.rgb += waterMask * flow * 0.12 * oceanFlow;
              gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(0.01, 0.06, 0.16), waterMask * oceanDeep);
              vec3 finalColor = mix(gl_FragColor.rgb, rimColor, rim);
              gl_FragColor = vec4(finalColor, 1.0);
              vec3 surfPos = -vViewPosition;
              float terrH = dot(texture2D(map, vCustomUv).rgb, vec3(0.299, 0.587, 0.114));
              vec3 sigX = dFdx(surfPos), sigY = dFdy(surfPos);
              vec3 vR1 = cross(sigY, normalizedNormal), vR2 = cross(normalizedNormal, sigX);
              float fDet = dot(sigX, vR1);
              vec3 vGrad = sign(fDet) * (dFdx(terrH) * vR1 + dFdy(terrH) * vR2);
              vec3 bumpedNormal = normalize(abs(fDet) * normalizedNormal - terrainDepth * vGrad);
              vec3 shadeNormal = mix(bumpedNormal, normalizedNormal, waterMask);
              vec3 cityLights = texture2D(nightBlendTexture, vCustomUv).rgb * gl_FragColor.rgb * nightLights;
              vec3 viewSunDir = normalize(vec3(-0.9, 0.18, 0.4));
              float ndl = dot(normalizedNormal, viewSunDir);
              float dayAmt = smoothstep(-0.05, 0.35, ndl);
              float relief = dot(shadeNormal, viewSunDir) - ndl;
              gl_FragColor.rgb *= clamp(1.0 + relief * terrainShade * dayAmt, 0.55, 1.6);
              float nightFactor = smoothstep(0.18, -0.30, ndl);
              float lightsFactor = smoothstep(0.30, -0.35, ndl);
              gl_FragColor.rgb = mix(gl_FragColor.rgb, gl_FragColor.rgb * 0.08, nightFactor);
              gl_FragColor.rgb += cityLights * lightsFactor;
              vec3 halfDir = normalize(viewSunDir + viewDir);
              float ripple = snoise(vec3(vCustomUv * 240.0, time * 4.0));
              float ndh = max(dot(normalizedNormal, halfDir) + ripple * 0.02, 0.0);
              float glint = pow(ndh, 140.0);
              gl_FragColor.rgb += glint * waterMask * dayAmt * oceanGlint * vec3(1.0, 0.97, 0.88);
            `
          );
      };
      return mat;
    };

    // Build 3 cloud shells from texture
    const cloudMeshes: { mesh: THREE.Mesh; spin: number }[] = [];
    const buildClouds = (tex: THREE.Texture) => {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(5, 5);
      tex.needsUpdate = true;

      const layersCfg = [
        {
          h: CONFIG.cloud1Height,
          o: CONFIG.cloud1Opacity,
          s: CONFIG.cloud1Spin,
          ry: 0.0,
          phase: 0.0,
        },
        {
          h: CONFIG.cloud2Height,
          o: CONFIG.cloud2Opacity,
          s: CONFIG.cloud2Spin,
          ry: 2.2,
          phase: 13.0,
        },
        {
          h: CONFIG.cloud3Height,
          o: CONFIG.cloud3Opacity,
          s: CONFIG.cloud3Spin,
          ry: 4.3,
          phase: 27.0,
        },
      ];

      layersCfg.forEach((layer) => {
        const cGeo = new THREE.SphereGeometry(
          CONFIG.planetRadius * layer.h,
          64,
          64
        );
        const cMat = new THREE.MeshStandardMaterial({
          map: tex,
          transparent: true,
          depthWrite: false,
        });
        cMat.onBeforeCompile = (shader) => {
          shader.uniforms.uTime = cloudTimeUniform;
          shader.uniforms.noiseScale = { value: 20 };
          shader.uniforms.uSpeedX = { value: 1 };
          shader.uniforms.uSpeedY = { value: 2 };
          shader.uniforms.uSpeedZ = { value: 2 };
          shader.uniforms.uOpacity = { value: layer.o };
          shader.uniforms.uPhase = { value: layer.phase };

          shader.vertexShader =
            `varying vec2 vCloudUv;\n` +
            shader.vertexShader.replace(
              /void\s+main\s*\(\s*\)\s*\{/,
              "void main() {\n  vCloudUv = uv;"
            );

          shader.fragmentShader =
            /* glsl */ `
              varying vec2 vCloudUv;
              uniform float uTime;
              uniform float noiseScale;
              uniform float uSpeedX;
              uniform float uSpeedY;
              uniform float uSpeedZ;
              uniform float uOpacity;
              uniform float uPhase;
              ${SNOISE}
            ` +
            shader.fragmentShader.replace(
              "#include <dithering_fragment>",
              /* glsl */ `
                #include <dithering_fragment>
                gl_FragColor.rgb = vec3(1.0);
                float cloudNoise = snoise(vec3(vCloudUv.x * noiseScale + uTime * uSpeedX + uPhase, vCloudUv.y * noiseScale - uTime * uSpeedY + uPhase, uTime * uSpeedZ + uPhase));
                float cloudNdv = max(dot(normalize(vNormal), normalize(vViewPosition)), 0.0);
                float cloudEdge = pow(1.0 - cloudNdv, 3.0);
                float cloudMod = mix(cloudNoise, 1.0, cloudEdge);
                float cloudNdl = dot(normalize(vNormal), normalize(vec3(-0.9, 0.18, 0.4)));
                float cloudDay = 1.0 - smoothstep(0.30, -0.30, cloudNdl) * 0.9;
                gl_FragColor.a *= cloudMod * uOpacity * cloudDay;
              `
            );
        };

        const cMesh = new THREE.Mesh(cGeo, cMat);
        cMesh.rotation.y = layer.ry;
        cMesh.renderOrder = 2;
        cMesh.layers.set(LAYERS.ENTIRE_SCENE);
        cloudGroup.add(cMesh);
        cloudMeshes.push({ mesh: cMesh, spin: layer.s });
      });

      cloudGroup.visible = true;
    };

    let disposed = false;
    let planetReady = false;
    let entryStartSec: number | null = null;
    const ENTRY_DUR = 1.9;
    const ENTRY_START_Y = -6.5;

    const triggerEntrance = () => {
      if (disposed || planetReady) return;
      planetReady = true;
      entryStartSec = prefersReducedMotion ? -999 : performance.now() * 0.001;
    };

    const mountProceduralFallback = () => {
      if (disposed || planetGroup.children.length > 0) return;
      const { dayMap, nightMap } = createProceduralPlanetTextures();
      const sphereGeo = new THREE.SphereGeometry(CONFIG.planetRadius, 64, 64);
      const baseMat = new THREE.MeshStandardMaterial({ map: dayMap });
      const planetMat = applyPlanetShader(baseMat, nightMap);
      baseMat.dispose();
      const sphereMesh = new THREE.Mesh(sphereGeo, planetMat);
      sphereMesh.layers.set(LAYERS.ENTIRE_SCENE);
      sphereMesh.renderOrder = 1;
      planetGroup.add(sphereMesh);

      const markerPoints = buildLandMarkerPoints(
        sphereMesh,
        markerTimeUniform,
        sharedRes
      );
      if (markerPoints) sphereMesh.add(markerPoints);

      if (cloudMeshes.length === 0) {
        buildClouds(createProceduralCloudTexture());
      }
      triggerEntrance();
    };

    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath(DRACO_DECODER_PATH);
    dracoLoader.setCrossOrigin("anonymous");

    const gltfLoader = new GLTFLoader();
    gltfLoader.setDRACOLoader(dracoLoader);
    gltfLoader.setCrossOrigin("anonymous");

    const texLoader = new THREE.TextureLoader();
    texLoader.setCrossOrigin("anonymous");

    // Load clouds texture with procedural fallback
    texLoader.load(
      PLANET_CLOUDS_PNG,
      (cloudTex) => {
        if (disposed) {
          cloudTex.dispose();
          return;
        }
        buildClouds(cloudTex);
      },
      undefined,
      () => {
        if (!disposed && cloudMeshes.length === 0) {
          buildClouds(createProceduralCloudTexture());
        }
      }
    );

    // Load planet-lights.glb then planet.glb
    const loadPlanet = async () => {
      let nightTex: THREE.Texture = blackHaloTex;
      try {
        const lightsGltf = await gltfLoader.loadAsync(PLANET_LIGHTS_GLB);
        if (disposed) return;
        lightsGltf.scene.traverse((obj) => {
          if (nightTex === blackHaloTex && (obj as THREE.Mesh).isMesh) {
            const m = (obj as THREE.Mesh).material as THREE.MeshStandardMaterial;
            if (m && m.map) nightTex = m.map;
          }
        });
      } catch {
        // Proceed cleanly even if night lights fail
      }

      try {
        const planetGltf = await gltfLoader.loadAsync(PLANET_GLB);
        if (disposed) return;

        let targetMesh: THREE.Mesh | null = null;
        planetGltf.scene.traverse((obj) => {
          if (!targetMesh && (obj as THREE.Mesh).isMesh) {
            targetMesh = obj as THREE.Mesh;
          }
        });

        if (!targetMesh) {
          mountProceduralFallback();
          return;
        }

        const mesh = targetMesh as THREE.Mesh;
        mesh.geometry.computeBoundingSphere();
        const rawRadius = mesh.geometry.boundingSphere?.radius || 1;
        const scaleFactor = CONFIG.planetRadius / rawRadius;
        mesh.scale.setScalar(scaleFactor);

        const origMat = mesh.material as THREE.MeshStandardMaterial;
        mesh.material = applyPlanetShader(origMat, nightTex);
        mesh.layers.set(LAYERS.ENTIRE_SCENE);
        mesh.renderOrder = 1;
        planetGroup.add(mesh);

        const markerPoints = buildLandMarkerPoints(
          mesh,
          markerTimeUniform,
          sharedRes
        );
        if (markerPoints) mesh.add(markerPoints);

        triggerEntrance();
      } catch {
        mountProceduralFallback();
      }
    };

    void loadPlanet();

    // Scroll storytelling state
    let curP = 0;
    let curX = STOPS_X[0].v;
    let curY = STOPS_Y[0].v;
    let curS = STOPS_S[0].v;
    let spinPhase = 0;
    let lastTimeSec = performance.now() * 0.001;
    let rafId = 0;

    const handleResize = () => {
      if (disposed) return;
      w = window.innerWidth;
      h = window.innerHeight;
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h, false);
      camera.aspect = w / Math.max(h, 1);
      camera.updateProjectionMatrix();

      torusComposer.setPixelRatio(nextDpr);
      torusComposer.setSize(w, h);
      bloomComposer.setPixelRatio(nextDpr);
      bloomComposer.setSize(w, h);
      finalComposer.setPixelRatio(nextDpr);
      finalComposer.setSize(w, h);
      sharedRes.value.set(w * nextDpr, h * nextDpr);
    };

    window.addEventListener("resize", handleResize);

    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);

      const nowSec = performance.now() * 0.001;
      const dt = clamp(nowSec - lastTimeSec, 0, 0.05);
      lastTimeSec = nowSec;

      planetTimeUniform.value += dt / 12;
      cloudTimeUniform.value += dt / 20;
      starTimeUniform.value += dt;
      markerTimeUniform.value += dt;

      if (!prefersReducedMotion) {
        spinPhase += dt * CONFIG.spin;
        cloudMeshes.forEach((c) => {
          c.mesh.rotation.y += dt * c.spin;
        });
      }

      const maxScroll = Math.max(
        1,
        document.documentElement.scrollHeight - window.innerHeight
      );
      const pTarget = clamp(window.scrollY / maxScroll, 0, 1);
      curP += (pTarget - curP) * Math.min(1, dt * 4.5);

      const sideScale = clamp(window.innerWidth / 1200, 0.5, 1);
      const targetX = sampleStops(STOPS_X, curP) * sideScale;
      const targetY = sampleStops(STOPS_Y, curP);
      const targetS = sampleStops(STOPS_S, curP);

      const k = Math.min(1, dt * 3.2);
      curX += (targetX - curX) * k;
      curY += (targetY - curY) * k;
      curS += (targetS - curS) * k;

      let entryY = 0;
      if (planetReady && entryStartSec !== null && !prefersReducedMotion) {
        const t = clamp((nowSec - entryStartSec) / ENTRY_DUR, 0, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        entryY = lerp(ENTRY_START_Y, 0, eased);
      }

      worldGroup.position.set(curX, curY + entryY, 0);
      worldGroup.scale.setScalar(curS);
      planetGroup.rotation.y =
        CONFIG.initRotation + spinPhase + curP * Math.PI * 1.6;

      glowMesh.quaternion.copy(camera.quaternion);
      controls.update();

      camera.layers.set(LAYERS.TORUS_SCENE);
      torusComposer.render();
      camera.layers.set(LAYERS.BLOOM_SCENE);
      bloomComposer.render();
      camera.layers.set(LAYERS.ENTIRE_SCENE);
      finalComposer.render();
    };

    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      controls.dispose();
      dracoLoader.dispose();
      blackHaloTex.dispose();

      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh | THREE.Points;
        if (mesh.geometry) {
          mesh.geometry.dispose();
        }
        const mat = mesh.material;
        if (Array.isArray(mat)) {
          mat.forEach((m) => m.dispose());
        } else if (mat) {
          const stdMat = mat as THREE.MeshStandardMaterial;
          if (stdMat.map) stdMat.map.dispose();
          mat.dispose();
        }
      });

      torusComposer.renderTarget1.dispose();
      torusComposer.renderTarget2.dispose();
      bloomComposer.renderTarget1.dispose();
      bloomComposer.renderTarget2.dispose();
      finalComposer.renderTarget1.dispose();
      finalComposer.renderTarget2.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="planet-canvas fixed inset-0 w-screen h-screen z-0 pointer-events-none print:hidden"
    />
  );
}
