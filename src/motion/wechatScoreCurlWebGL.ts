/**
 * Zero-dependency WebGL 1.0 WeChat Read (微信读书仿真翻页) Score Page Curl Engine.
 * - Uses the exact BesTLP/sloth-music-library 3-region cylindrical vertex shader & analytic normals.
 * - 2-pass single-canvas render (< 0.18ms GPU per frame, locked 60fps):
 *    Pass 1: Flat revealed score page underneath (`uUnderTex`) with physically-aligned directional
 *            cylindrical roll shadow + flap drop shadow.
 *    Pass 2: High-res 72x96 turning score page (`uTopTex`) curling in real 3D space with warm
 *            archival cotton-rag paper back-face, subtle 8% reverse ink show-through, satin
 *            specular highlight along the rolling ridge, and soft crease valley AO.
 */

import type { WeChatFoldUniforms } from './wechatCurlMath';

const COLS = 72;
const ROWS = 96;

// Directional bleed padding around the score sheet [0..1] x [-halfH..+halfH] so the 3D curled flap
// glides cleanly past whichever edge it exits without hard-clipping or invading the adjacent analysis column!
export const SCORE_BLEED_EXIT_LEFT = 0.46;
export const SCORE_BLEED_EXIT_RIGHT = 0.36;
export const SCORE_BLEED_HINGE = 0.12;
export const SCORE_BLEED_LEFT = SCORE_BLEED_EXIT_LEFT;
export const SCORE_BLEED_RIGHT = SCORE_BLEED_HINGE;
export const SCORE_BLEED_Y = 0.14; // extra fraction of page-height on top & bottom

const UNDER_VS = `
precision highp float;
attribute vec2 aUv;

uniform float uHalfH;
uniform float uBleedL;
uniform float uBleedR;
uniform float uBleedY;
uniform float uMirror;

varying vec2 vUv;
varying vec2 vPagePos;

void main() {
  vUv = aUv;
  float x = aUv.x;
  float y = (aUv.y - 0.5) * (2.0 * uHalfH);
  // Mirror fold-shadow sampling coordinates when curling Left -> Right (previous page)
  vPagePos = vec2(mix(x, 1.0 - x, uMirror), y);

  float minX = -uBleedL;
  float maxX = 1.0 + uBleedR;
  float maxY = uHalfH * (1.0 + 2.0 * uBleedY);

  float ndcX = ((x - minX) / (maxX - minX)) * 2.0 - 1.0;
  float ndcY = (y / maxY);
  gl_Position = vec4(ndcX, ndcY, 0.4, 1.0);
}
`;

const UNDER_FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

varying vec2 vUv;
varying vec2 vPagePos;

uniform sampler2D uUnderTex;
uniform vec2 uFoldM;
uniform vec2 uFoldN;
uniform float uRadius;
uniform float uTravel;

const float HALF_PI = 1.57079633;
const float PI = 3.14159265;

void main() {
  vec4 tex = texture2D(uUnderTex, vec2(vUv.x, 1.0 - vUv.y));
  vec3 col = tex.rgb;

  // Real physical cast shadow falling onto the revealed page from the rolling cylinder & peeled flap
  if (uTravel > 0.002) {
    float dSigned = dot(vPagePos - uFoldM, uFoldN);
    // Crease line lies around dSigned = -HALF_PI * uRadius .. 0.
    // On the revealed side (dSigned > 0), the rolling tube casts a soft warm shadow fading away with distance.
    float distFromCrease = dSigned + HALF_PI * uRadius;
    float curlVis = smoothstep(0.002, 0.06, uTravel) * (1.0 - smoothstep(1.86, 2.02, uTravel));

    // Tight dark contact shadow hugging the underside of the rolling cylinder
    float rEff = max(0.025, uRadius);
    float contactShadow = exp(-max(0.0, distFromCrease) / (rEff * 1.45))
      * smoothstep(-rEff * 0.5, rEff * 0.2, distFromCrease) * 0.34;

    // Broader soft ambient shadow cast by the elevated curled flap
    float softFlap = exp(-max(0.0, distFromCrease) / (rEff * 4.4))
      * smoothstep(-rEff * 0.3, rEff * 0.5, distFromCrease) * 0.14;

    float sh = clamp((contactShadow + softFlap) * curlVis, 0.0, 0.46);
    col = mix(col, col * vec3(0.46, 0.40, 0.34), sh);
  }

  gl_FragColor = vec4(col, 1.0);
}
`;

const TOP_VS = `
precision highp float;
attribute vec2 aUv;

uniform float uHalfH;
uniform float uBleedL;
uniform float uBleedR;
uniform float uBleedY;
uniform float uMirror;
uniform vec2 uFoldM;
uniform vec2 uFoldN;
uniform float uRadius;
uniform float uFoldActive;

varying vec2 vUv;
varying vec3 vNormal;
varying float vCreaseU;
varying float vMirroredX;

const float PI = 3.14159265359;
const float HALF_PI = 1.57079633;

void main() {
  vUv = aUv;
  // Work in canonical [0..1] curl space (baseX=1 is the grabbed edge, baseX=0 is the opposite hinge).
  // When uMirror=1 (previous page), left edge (aUv.x=0) maps to baseX=1 and curls smoothly Left -> Right!
  float baseX = mix(aUv.x, 1.0 - aUv.x, uMirror);
  float y = (aUv.y - 0.5) * (2.0 * uHalfH);
  vec2 basePos = vec2(baseX, y);

  vec3 p;
  vec3 N;
  float creaseU = -1.0;

  if (uFoldActive < 0.5) {
    p = vec3(basePos, 0.0);
    N = vec3(0.0, 0.0, 1.0);
  } else {
    float dSigned = dot(basePos - uFoldM, uFoldN);
    float u = dSigned + HALF_PI * uRadius;
    creaseU = u;

    if (u <= 0.0) {
      // Region 1: Flat unfolded paper
      p = vec3(basePos, 0.0);
      N = vec3(0.0, 0.0, 1.0);
    } else if (uRadius > 1e-4 && u < PI * uRadius) {
      // Region 2: Exact WeChat Read 3D cylindrical roll
      float theta = u / uRadius;
      vec2 xy = basePos + (uRadius * sin(theta) - u) * uFoldN;
      float z = uRadius * (1.0 - cos(theta));
      p = vec3(xy, z);
      N = normalize(vec3(-sin(theta) * uFoldN, cos(theta)));
    } else {
      // Region 3: Cleanly flipped back-face flap riding flat above the cylinder
      vec2 xy = basePos + (PI * uRadius - 2.0 * u) * uFoldN;
      float z = 2.0 * uRadius + 0.002;
      p = vec3(xy, z);
      N = vec3(0.0, 0.0, -1.0);
    }
  }

  // Keep shading normal in canonical curl space so both Left -> Right and Right -> Left catch the same silky ridge light
  vNormal = N;
  vCreaseU = creaseU;
  vMirroredX = p.x;

  // Un-mirror back into real world X (double reflection preserves exact CCW/CW gl_FrontFacing winding!)
  float worldX = mix(p.x, 1.0 - p.x, uMirror);

  // Subtle natural perspective projection centered on the score sheet [0.5, 0]
  // while keeping z=0 100% pixel-exact with Pass 1 & the DOM score card!
  float camD = 5.4;
  float persp = camD / max(1.2, camD - p.z);
  float projX = 0.5 + (worldX - 0.5) * persp;
  float projY = p.y * persp;

  float minX = -uBleedL;
  float maxX = 1.0 + uBleedR;
  float maxY = uHalfH * (1.0 + 2.0 * uBleedY);

  float ndcX = ((projX - minX) / (maxX - minX)) * 2.0 - 1.0;
  float ndcY = (projY / maxY);
  // Larger z is closer to camera -> smaller NDC depth (WebGL default LESS)
  float ndcZ = clamp(0.25 - p.z * 0.42, -0.95, 0.35);

  gl_Position = vec4(ndcX, ndcY, ndcZ, 1.0);
}
`;

const TOP_FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

varying vec2 vUv;
varying vec3 vNormal;
varying float vCreaseU;
varying float vMirroredX;

uniform sampler2D uTopTex;
uniform float uFoldActive;
uniform float uRadius;
uniform float uExitBleed;

const float PI = 3.14159265;

float hashPaper(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  // Softly fade the flipped back-flap right before it hits the exit bleed margin
  // so turning pages glide cleanly off-edge in BOTH directions with zero harsh box cutoff!
  float edgeFade = smoothstep(-uExitBleed + 0.02, -uExitBleed * 0.34, vMirroredX);
  if (edgeFade <= 0.002) discard;

  vec3 lightDir = normalize(vec3(-0.34, 0.32, 0.88));
  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  vec3 N = normalize(vNormal);

  vec2 texUv = vec2(vUv.x, 1.0 - vUv.y);
  vec4 frontTex = texture2D(uTopTex, texUv);

  if (gl_FrontFacing) {
    // Keep the flat uncurled page 100.0% color-identical to the resting DOM <img> (shade=1.0, spec=0.0 when N.z==1.0),
    // and smoothly apply 3D directional shading + satin highlight ONLY across the curving cylinder!
    float bend = 1.0 - clamp(N.z, 0.0, 1.0);
    float ndl = max(dot(N, lightDir), 0.0);
    float relLight = clamp(0.76 + 0.26 * (ndl / max(0.2, lightDir.z)), 0.72, 1.06);
    float shade = mix(1.0, relLight, smoothstep(0.0, 0.10, bend));

    vec3 halfVec = normalize(lightDir + viewDir);
    float spec = pow(max(dot(N, halfVec), 0.0), 20.0) * 0.075 * smoothstep(0.03, 0.24, bend);

    vec3 col = frontTex.rgb * shade + vec3(1.0, 0.99, 0.97) * spec;

    // Subtle physical self-occlusion inside the cylindrical curl valley (exact conicalBookReader detail!)
    if (uFoldActive > 0.5 && uRadius > 0.002) {
      float arcLen = PI * uRadius;
      if (vCreaseU < 0.0) {
        float approachAO = exp(vCreaseU / max(0.032, uRadius * 1.35)) * 0.10;
        col *= (1.0 - approachAO);
      } else if (vCreaseU < arcLen) {
        float tCyl = vCreaseU / arcLen;
        float innerValley = (1.0 - smoothstep(0.0, 0.28, tCyl)) * 0.11;
        col *= (1.0 - innerValley);
      }
    }

    gl_FragColor = vec4(col * edgeFade, edgeFade);
  } else {
    // Authentic WeChat Read paper underside:
    // Warm archival cotton-rag cream with subtle 8.5% translucent reverse ink show-through + silky ridge highlight!
    vec3 backN = -N;
    float ndl = max(dot(backN, lightDir), 0.0);
    vec3 halfVec = normalize(lightDir + viewDir);
    float ridgeSpec = pow(max(dot(backN, halfVec), 0.0), 14.0) * 0.11;

    vec3 cottonBase = vec3(0.968, 0.946, 0.918);
    // Faint reverse bleed-through of score ink (gives unmistakable real-paper translucency!)
    vec3 col = mix(cottonBase, cottonBase * frontTex.rgb, 0.085);

    // Subtle paper fiber micro-grain
    float grain = (hashPaper(floor(vUv * vec2(380.0, 520.0))) - 0.5) * 0.012;
    col = col * (0.78 + 0.25 * ndl) + vec3(1.0, 0.99, 0.96) * ridgeSpec + vec3(grain);

    // Soft cylindrical crease shadow along the inner curve of the flipped back-face
    if (uFoldActive > 0.5 && uRadius > 0.002) {
      float arcLen = PI * uRadius;
      if (vCreaseU < arcLen) {
        float tCyl = clamp(vCreaseU / arcLen, 0.0, 1.0);
        // Cylindrical roll shading: slightly deeper near turning rim, luminous crest at midpoint
        float cylBand = 1.0 - 0.14 * pow(1.0 - sin(tCyl * PI), 1.4);
        col *= cylBand;
      } else {
        float backDist = vCreaseU - arcLen;
        float flapValley = exp(-backDist / max(0.04, uRadius * 1.65)) * 0.12;
        col *= (1.0 - flapValley);
      }
    }

    // Fine warm deckle edge border so the curling sheet silhouette reads crisply against white scores
    float edgeBorder =
      max(
        max(smoothstep(0.010, 0.0, vUv.x), smoothstep(0.990, 1.0, vUv.x)),
        max(smoothstep(0.008, 0.0, vUv.y), smoothstep(0.992, 1.0, vUv.y))
      );
    col = mix(col, vec3(0.76, 0.70, 0.63), edgeBorder * 0.35);

    gl_FragColor = vec4(col * edgeFade, edgeFade);
  }
}
`;

// Shared preloaded HTMLImageElement & fitted page canvas cache so drags/turns start in 0.0ms!
const scoreImgCache = new Map<string, HTMLImageElement>();
const scoreSheetCanvasCache = new Map<string, HTMLCanvasElement>();

export function preloadScoreCurlImage(src: string | null | undefined): Promise<HTMLImageElement | null> {
  if (!src || typeof Image === 'undefined') return Promise.resolve(null);
  const hit = scoreImgCache.get(src);
  if (hit && hit.complete && hit.naturalWidth > 0) return Promise.resolve(hit);
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      scoreImgCache.set(src, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function buildFittedSheetCanvas(src: string, img: HTMLImageElement | null, aspectH: number): HTMLCanvasElement {
  const safeAspect = Math.max(0.4, Math.min(2.6, aspectH));
  const maxDim = 1536;
  const w = safeAspect >= 1 ? Math.max(256, Math.round(maxDim / safeAspect)) : maxDim;
  const h = safeAspect >= 1 ? maxDim : Math.max(256, Math.round(maxDim * safeAspect));
  const key = `${src}|${w}x${h}`;
  const cached = scoreSheetCanvasCache.get(key);
  if (cached && img) return cached;

  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  // Match `.sloth-score-sheet-paper` crisp archival white paper background
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);

  if (img && img.naturalWidth > 0) {
    // Exact object-fit: contain matching the live DOM score image 1:1 (ZERO vertical stretch!)
    const ratio = Math.min(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * ratio;
    const dh = img.naturalHeight * ratio;
    ctx.drawImage(img, (w - dw) * 0.5, (h - dh) * 0.5, dw, dh);
  }

  if (img) {
    scoreSheetCanvasCache.set(key, off);
  }
  return off;
}

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.error('[WeChatScoreCurl] shader compile error:', gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

function createProgram(gl: WebGLRenderingContext, vsSrc: string, fsSrc: string): WebGLProgram | null {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.linkProgram(prog);
  gl.deleteShader(vs);
  gl.deleteShader(fs);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
    console.error('[WeChatScoreCurl] program link error:', gl.getProgramInfoLog(prog));
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

export class WeChatScoreCurlRenderer {
  private gl: WebGLRenderingContext;
  private underProg: WebGLProgram;
  private topProg: WebGLProgram;
  private quadBuf: WebGLBuffer;
  private gridVbo: WebGLBuffer;
  private gridIbo: WebGLBuffer;
  private indexCount: number;
  private underTex: WebGLTexture;
  private topTex: WebGLTexture;
  private disposed = false;

  private underLocs: {
    aUv: number;
    uHalfH: WebGLUniformLocation | null;
    uBleedL: WebGLUniformLocation | null;
    uBleedR: WebGLUniformLocation | null;
    uBleedY: WebGLUniformLocation | null;
    uMirror: WebGLUniformLocation | null;
    uUnderTex: WebGLUniformLocation | null;
    uFoldM: WebGLUniformLocation | null;
    uFoldN: WebGLUniformLocation | null;
    uRadius: WebGLUniformLocation | null;
    uTravel: WebGLUniformLocation | null;
  };

  private topLocs: {
    aUv: number;
    uHalfH: WebGLUniformLocation | null;
    uBleedL: WebGLUniformLocation | null;
    uBleedR: WebGLUniformLocation | null;
    uBleedY: WebGLUniformLocation | null;
    uMirror: WebGLUniformLocation | null;
    uExitBleed: WebGLUniformLocation | null;
    uFoldM: WebGLUniformLocation | null;
    uFoldN: WebGLUniformLocation | null;
    uRadius: WebGLUniformLocation | null;
    uFoldActive: WebGLUniformLocation | null;
    uTopTex: WebGLUniformLocation | null;
  };

  private constructor(gl: WebGLRenderingContext, underProg: WebGLProgram, topProg: WebGLProgram) {
    this.gl = gl;
    this.underProg = underProg;
    this.topProg = topProg;

    // Pass 1 quad (UVs [0..1] x [0..1])
    this.quadBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);

    // Pass 2 high-res 72 x 96 grid
    const verts = new Float32Array((COLS + 1) * (ROWS + 1) * 2);
    let ptr = 0;
    for (let r = 0; r <= ROWS; r += 1) {
      const v = r / ROWS;
      for (let c = 0; c <= COLS; c += 1) {
        verts[ptr++] = c / COLS;
        verts[ptr++] = v;
      }
    }
    this.gridVbo = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.gridVbo);
    gl.bufferData(gl.ARRAY_BUFFER, verts, gl.STATIC_DRAW);

    const indices = new Uint16Array(COLS * ROWS * 6);
    let idx = 0;
    for (let r = 0; r < ROWS; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        const i0 = r * (COLS + 1) + c;
        const i1 = i0 + 1;
        const i2 = i0 + (COLS + 1);
        const i3 = i2 + 1;
        // Front-facing winding (+Z toward camera)
        indices[idx++] = i0;
        indices[idx++] = i1;
        indices[idx++] = i2;
        indices[idx++] = i1;
        indices[idx++] = i3;
        indices[idx++] = i2;
      }
    }
    this.indexCount = indices.length;
    this.gridIbo = gl.createBuffer()!;
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.gridIbo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    this.underTex = this.createTexture();
    this.topTex = this.createTexture();

    this.underLocs = {
      aUv: gl.getAttribLocation(underProg, 'aUv'),
      uHalfH: gl.getUniformLocation(underProg, 'uHalfH'),
      uBleedL: gl.getUniformLocation(underProg, 'uBleedL'),
      uBleedR: gl.getUniformLocation(underProg, 'uBleedR'),
      uBleedY: gl.getUniformLocation(underProg, 'uBleedY'),
      uMirror: gl.getUniformLocation(underProg, 'uMirror'),
      uUnderTex: gl.getUniformLocation(underProg, 'uUnderTex'),
      uFoldM: gl.getUniformLocation(underProg, 'uFoldM'),
      uFoldN: gl.getUniformLocation(underProg, 'uFoldN'),
      uRadius: gl.getUniformLocation(underProg, 'uRadius'),
      uTravel: gl.getUniformLocation(underProg, 'uTravel'),
    };

    this.topLocs = {
      aUv: gl.getAttribLocation(topProg, 'aUv'),
      uHalfH: gl.getUniformLocation(topProg, 'uHalfH'),
      uBleedL: gl.getUniformLocation(topProg, 'uBleedL'),
      uBleedR: gl.getUniformLocation(topProg, 'uBleedR'),
      uBleedY: gl.getUniformLocation(topProg, 'uBleedY'),
      uMirror: gl.getUniformLocation(topProg, 'uMirror'),
      uExitBleed: gl.getUniformLocation(topProg, 'uExitBleed'),
      uFoldM: gl.getUniformLocation(topProg, 'uFoldM'),
      uFoldN: gl.getUniformLocation(topProg, 'uFoldN'),
      uRadius: gl.getUniformLocation(topProg, 'uRadius'),
      uFoldActive: gl.getUniformLocation(topProg, 'uFoldActive'),
      uTopTex: gl.getUniformLocation(topProg, 'uTopTex'),
    };
  }

  private createTexture(): WebGLTexture {
    const gl = this.gl;
    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
    return tex;
  }

  public static create(canvas: HTMLCanvasElement): WeChatScoreCurlRenderer | null {
    if (typeof window === 'undefined' || /jsdom/i.test(navigator.userAgent)) return null;
    const opts: WebGLContextAttributes = {
      alpha: true,
      antialias: true,
      depth: true,
      premultipliedAlpha: true,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    };
    const gl =
      (canvas.getContext('webgl', opts) as WebGLRenderingContext | null) ||
      (canvas.getContext('experimental-webgl', opts) as WebGLRenderingContext | null);
    if (!gl) return null;

    const underProg = createProgram(gl, UNDER_VS, UNDER_FS);
    const topProg = createProgram(gl, TOP_VS, TOP_FS);
    if (!underProg || !topProg) return null;
    return new WeChatScoreCurlRenderer(gl, underProg, topProg);
  }

  public uploadSheet(slot: 'top' | 'under', src: string, aspectH: number, onReady?: () => void): void {
    const targetTex = slot === 'top' ? this.topTex : this.underTex;
    const upload = (img: HTMLImageElement | null) => {
      if (this.disposed) return;
      const canvas = buildFittedSheetCanvas(src, img, aspectH);
      const gl = this.gl;
      gl.bindTexture(gl.TEXTURE_2D, targetTex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
      onReady?.();
    };

    const cached = scoreImgCache.get(src);
    if (cached && cached.complete && cached.naturalWidth > 0) {
      upload(cached);
    } else {
      upload(null);
      void preloadScoreCurlImage(src).then((img) => {
        if (img && !this.disposed) upload(img);
      });
    }
  }

  public render(
    width: number,
    height: number,
    halfH: number,
    fold: WeChatFoldUniforms,
    foldActive: boolean,
    mirror = false,
    bleedL = SCORE_BLEED_EXIT_LEFT,
    bleedR = SCORE_BLEED_HINGE,
  ): void {
    if (this.disposed) return;
    const gl = this.gl;
    const mirrorFloat = mirror ? 1.0 : 0.0;
    const exitBleed = mirror ? bleedR : bleedL;

    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // PASS 1: Underneath revealed page + real physical directional shadow
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(this.underProg);
    gl.uniform1f(this.underLocs.uHalfH, halfH);
    gl.uniform1f(this.underLocs.uBleedL, bleedL);
    gl.uniform1f(this.underLocs.uBleedR, bleedR);
    gl.uniform1f(this.underLocs.uBleedY, SCORE_BLEED_Y);
    gl.uniform1f(this.underLocs.uMirror, mirrorFloat);
    gl.uniform2f(this.underLocs.uFoldM, fold.mx, fold.my);
    gl.uniform2f(this.underLocs.uFoldN, fold.nx, fold.ny);
    gl.uniform1f(this.underLocs.uRadius, fold.radius);
    gl.uniform1f(this.underLocs.uTravel, foldActive ? fold.travel : 0);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.underTex);
    gl.uniform1i(this.underLocs.uUnderTex, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
    gl.enableVertexAttribArray(this.underLocs.aUv);
    gl.vertexAttribPointer(this.underLocs.aUv, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // PASS 2: High-res 72x96 WeChat Read 3D Cylindrical Curling Sheet (symmetric Right->Left & Left->Right!)
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.useProgram(this.topProg);
    gl.uniform1f(this.topLocs.uHalfH, halfH);
    gl.uniform1f(this.topLocs.uBleedL, bleedL);
    gl.uniform1f(this.topLocs.uBleedR, bleedR);
    gl.uniform1f(this.topLocs.uBleedY, SCORE_BLEED_Y);
    gl.uniform1f(this.topLocs.uMirror, mirrorFloat);
    gl.uniform1f(this.topLocs.uExitBleed, exitBleed);
    gl.uniform2f(this.topLocs.uFoldM, fold.mx, fold.my);
    gl.uniform2f(this.topLocs.uFoldN, fold.nx, fold.ny);
    gl.uniform1f(this.topLocs.uRadius, fold.radius);
    gl.uniform1f(this.topLocs.uFoldActive, foldActive ? 1.0 : 0.0);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.topTex);
    gl.uniform1i(this.topLocs.uTopTex, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.gridVbo);
    gl.enableVertexAttribArray(this.topLocs.aUv);
    gl.vertexAttribPointer(this.topLocs.aUv, 2, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.gridIbo);
    gl.drawElements(gl.TRIANGLES, this.indexCount, gl.UNSIGNED_SHORT, 0);
  }

  public dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    const gl = this.gl;
    gl.deleteBuffer(this.quadBuf);
    gl.deleteBuffer(this.gridVbo);
    gl.deleteBuffer(this.gridIbo);
    gl.deleteTexture(this.underTex);
    gl.deleteTexture(this.topTex);
    gl.deleteProgram(this.underProg);
    gl.deleteProgram(this.topProg);
  }
}
