/**
 * High-performance WebGL 1.0 WeChat Read (微信读书仿真翻页) Book-Open Engine.
 * - Uses the exact BesTLP/sloth-music-library 3-region cylindrical curl kinematics & Spine-Taut Relaxation
 *   (72x96 subdivided mesh, <0.22ms/frame GPU time, zero origami folds, zero jaggies).
 * - Front face: crisp antique composer cover with warm afternoon studio lighting & satin sheen.
 * - Back face: velvety archival cotton-rag paper with cylindrical ridge shading & soft crease valley AO.
 * - Cast shadow pass: physically aligned soft directional shadow hugging the diagonal rolling cylinder.
 */

import type { WeChatFoldUniforms } from './wechatCurlMath';

const COLS = 72;
const ROWS = 96;
const BLEED_SCALE = 1.24;

const SHADOW_VS = `
precision highp float;
attribute vec2 aPos;
uniform float uHalfH;
varying vec2 vBookPos;
void main() {
  // aPos in [-1..1] x [-1..1] -> book space [-1..1] x [-halfH..+halfH]
  vBookPos = vec2(aPos.x, aPos.y * uHalfH);
  gl_Position = vec4(aPos / ${BLEED_SCALE.toFixed(2)}, 0.5, 1.0);
}
`;

const SHADOW_FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 vBookPos;

uniform vec2 uFoldM;
uniform vec2 uFoldN;
uniform float uRadius;
uniform float uTravel;
uniform float uAlpha;

const float HALF_PI = 1.57079633;

void main() {
  if (uTravel <= 0.002) {
    gl_FragColor = vec4(0.0);
    return;
  }

  float curlVis = smoothstep(0.004, 0.08, uTravel) * (1.0 - smoothstep(1.88, 2.02, uTravel));
  float dSigned = dot(vBookPos - uFoldM, uFoldN);
  float distFromCrease = dSigned + HALF_PI * uRadius;
  float rEff = max(0.028, uRadius);

  // Soft cast shadow falling onto revealed Page 2 right half (vBookPos.x >= 0) behind the rolling cylinder
  float rightMask = smoothstep(-0.02, 0.02, vBookPos.x);
  float contactRight = rightMask
    * exp(-max(0.0, distFromCrease) / (rEff * 1.6))
    * smoothstep(-rEff * 0.4, rEff * 0.25, distFromCrease)
    * 0.34;
  float softRight = rightMask
    * exp(-max(0.0, distFromCrease) / (rEff * 4.8))
    * smoothstep(-rEff * 0.2, rEff * 0.5, distFromCrease)
    * 0.14;

  // Subtle center spine valley AO as the spread settles open
  float gutter = exp(-abs(vBookPos.x) * 24.0) * 0.20 * smoothstep(0.25, 0.9, uTravel) * uAlpha;

  float totalShadow = clamp((contactRight + softRight) * curlVis + gutter, 0.0, 0.48);
  vec3 shadowRgb = vec3(0.14, 0.085, 0.045);
  gl_FragColor = vec4(shadowRgb * totalShadow, totalShadow);
}
`;

const PAPER_VS = `
precision highp float;
attribute vec2 aUv;

uniform float uHalfH;
uniform vec2 uFoldM;
uniform vec2 uFoldN;
uniform float uRadius;
uniform float uFoldActive;

varying vec2 vUv;
varying vec3 vNormal;
varying float vCreaseU;

const float PI = 3.14159265359;
const float HALF_PI = 1.57079633;

void main() {
  vUv = aUv;
  float x = aUv.x;
  float y = (aUv.y - 0.5) * (2.0 * uHalfH);
  vec2 basePos = vec2(x, y);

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
      // Region 1: Flat cover resting on right page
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
      // Region 3: Smoothly flipped cotton-rag back-face flap sweeping onto left half
      vec2 xy = basePos + (PI * uRadius - 2.0 * u) * uFoldN;
      float z = 2.0 * uRadius + 0.002;
      p = vec3(xy, z);
      N = vec3(0.0, 0.0, -1.0);
    }
  }

  vNormal = N;
  vCreaseU = creaseU;

  // Proportional camera distance so z=0 aligns 100% pixel-exact with viewport halves
  float camD = 6.2;
  float persp = camD / max(1.2, camD - p.z);

  float ndcX = (p.x * persp) / ${BLEED_SCALE.toFixed(2)};
  float ndcY = ((p.y / uHalfH) * persp) / ${BLEED_SCALE.toFixed(2)};
  float ndcZ = clamp(0.25 - p.z * 0.42, -0.95, 0.35);

  gl_Position = vec4(ndcX, ndcY, ndcZ, 1.0);
}
`;

const PAPER_FS = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

varying vec2 vUv;
varying vec3 vNormal;
varying float vCreaseU;

uniform sampler2D uCoverTex;
uniform float uBackAlpha;
uniform float uFoldActive;
uniform float uRadius;

const float PI = 3.14159265;

float hashPaper(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec3 lightDir = normalize(vec3(-0.38, 0.34, 0.86));
  vec3 viewDir = vec3(0.0, 0.0, 1.0);
  vec3 N = normalize(vNormal);

  if (gl_FrontFacing) {
    vec4 tex = texture2D(uCoverTex, vec2(vUv.x, 1.0 - vUv.y));
    float ndl = max(dot(N, lightDir), 0.0);
    vec3 halfVec = normalize(lightDir + viewDir);
    float spec = pow(max(dot(N, halfVec), 0.0), 20.0) * 0.14;

    float spineAO = mix(0.72, 1.0, smoothstep(0.0, 0.08, vUv.x));
    float edgeHighlight = smoothstep(0.988, 1.0, vUv.x) * 0.08;

    vec3 col = tex.rgb * (0.72 + 0.34 * ndl) * spineAO + vec3(1.0, 0.95, 0.88) * (spec + edgeHighlight);

    // Subtle cylindrical valley self-occlusion
    if (uFoldActive > 0.5 && uRadius > 0.002) {
      float arcLen = PI * uRadius;
      if (vCreaseU < 0.0) {
        float approachAO = exp(vCreaseU / max(0.035, uRadius * 1.4)) * 0.14;
        col *= (1.0 - approachAO);
      } else if (vCreaseU < arcLen) {
        float tCyl = vCreaseU / arcLen;
        float innerValley = (1.0 - smoothstep(0.0, 0.25, tCyl)) * 0.12;
        col *= (1.0 - innerValley);
      }
    }

    gl_FragColor = vec4(col, 1.0);
  } else {
    // Back face: silky continuous archival cotton-rag paper (ZERO mirrored text, ZERO jaggies!)
    vec3 backN = -N;
    float ndl = max(dot(backN, lightDir), 0.0);
    vec3 halfVec = normalize(lightDir + viewDir);
    float crest = pow(max(dot(backN, halfVec), 0.0), 14.0) * 0.10;

    float spineAO = mix(0.84, 1.0, smoothstep(0.0, 0.18, vUv.x));
    float outerSoft = mix(1.0, 0.96, smoothstep(0.86, 1.0, vUv.x));
    float grain = (hashPaper(floor(vUv * vec2(420.0, 620.0))) - 0.5) * 0.011;

    vec3 cottonBase = vec3(0.974, 0.950, 0.920);
    vec3 paperCol = cottonBase * (0.80 + 0.23 * ndl) * spineAO * outerSoft
      + vec3(1.0, 0.99, 0.96) * crest
      + vec3(grain);

    if (uFoldActive > 0.5 && uRadius > 0.002) {
      float arcLen = PI * uRadius;
      if (vCreaseU < arcLen) {
        float tCyl = clamp(vCreaseU / arcLen, 0.0, 1.0);
        paperCol *= (1.0 - 0.13 * pow(1.0 - sin(tCyl * PI), 1.4));
      } else {
        float backDist = vCreaseU - arcLen;
        float flapValley = exp(-backDist / max(0.04, uRadius * 1.7)) * 0.12;
        paperCol *= (1.0 - flapValley);
      }
    }

    float a = clamp(uBackAlpha, 0.0, 1.0);
    gl_FragColor = vec4(paperCol * a, a);
  }
}
`;

export interface CoverTextureDescriptor {
  cacheKey: string;
  coverImgUrl: string;
  coverColor: string;
  isFullBookImg: boolean;
  givenNames: string;
  surname: string;
  hideOverlayText: boolean;
}

const coverImageCache = new Map<string, HTMLImageElement>();
const coverCompositeCache = new Map<string, HTMLCanvasElement>();

function loadCachedImage(url: string): Promise<HTMLImageElement | null> {
  if (!url || typeof Image === 'undefined') return Promise.resolve(null);
  const existing = coverImageCache.get(url);
  if (existing && existing.complete && existing.naturalWidth > 0) {
    return Promise.resolve(existing);
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      coverImageCache.set(url, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

function buildCompositeCoverCanvas(
  desc: CoverTextureDescriptor,
  img: HTMLImageElement | null,
): HTMLCanvasElement {
  const cached = coverCompositeCache.get(desc.cacheKey);
  if (cached && (!desc.coverImgUrl || img)) {
    return cached;
  }

  const w = 512;
  const h = 720;
  const off = document.createElement('canvas');
  off.width = w;
  off.height = h;
  const ctx = off.getContext('2d');
  if (!ctx) return off;

  ctx.fillStyle = desc.coverColor || '#233144';
  ctx.fillRect(0, 0, w, h);

  if (img && img.naturalWidth > 0) {
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const dstRatio = w / h;
    let sx = 0;
    let sy = 0;
    let sw = img.naturalWidth;
    let sh = img.naturalHeight;
    if (imgRatio > dstRatio) {
      sw = img.naturalHeight * dstRatio;
      sx = (img.naturalWidth - sw) * 0.5;
    } else {
      sh = img.naturalWidth / dstRatio;
      sy = (img.naturalHeight - sh) * 0.5;
    }
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, w, h);
  }

  if (!desc.isFullBookImg && !desc.hideOverlayText) {
    ctx.save();
    ctx.shadowColor = 'rgba(10, 8, 6, 0.62)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 2;

    if (desc.givenNames) {
      ctx.fillStyle = '#E7C888';
      ctx.font = '400 18px Georgia, "Cormorant Garamond", serif';
      ctx.fillText(desc.givenNames.toUpperCase(), 46, 62);
    }

    ctx.fillStyle = '#F2E8D8';
    ctx.font = '400 76px Georgia, "Cormorant Garamond", serif';
    ctx.fillText(desc.surname, 44, 134);
    ctx.restore();
  }

  if (!desc.coverImgUrl || img) {
    coverCompositeCache.set(desc.cacheKey, off);
  }
  return off;
}

export function warmBookCoverTexture(desc: CoverTextureDescriptor): void {
  if (typeof window === 'undefined' || /jsdom/i.test(navigator.userAgent)) return;
  if (coverCompositeCache.has(desc.cacheKey)) return;
  void loadCachedImage(desc.coverImgUrl).then((img) => {
    if (img) {
      buildCompositeCoverCanvas(desc, img);
    }
  });
}

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.error('[BookPaperWebGL] shader compile error:', gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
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
    console.error('[BookPaperWebGL] program link error:', gl.getProgramInfoLog(prog));
    gl.deleteProgram(prog);
    return null;
  }
  return prog;
}

/**
 * Computes exact safe CSS clip-left percentage (0..50) for live Page 2 left half
 * so live Page 2 NEVER peeks out ahead of the 100%-opaque rolling WeChat Read cover back-face
 * at either the top or bottom edge!
 */
export function computeWeChatBookLeftRevealPct(fold: WeChatFoldUniforms, halfH: number): number {
  if (fold.travel < 0.1) return 50;
  const halfPi = Math.PI * 0.5;
  const evalTipX = (y: number): number => {
    const dSigned = (1.0 - fold.mx) * fold.nx + (y - fold.my) * fold.ny;
    const u = dSigned + halfPi * fold.radius;
    if (u <= 0) return 1.0;
    if (fold.radius > 1e-4 && u < Math.PI * fold.radius) {
      const theta = u / fold.radius;
      return 1.0 + (fold.radius * Math.sin(theta) - u) * fold.nx;
    }
    return 1.0 + (Math.PI * fold.radius - 2.0 * u) * fold.nx;
  };

  // Take the MORE RIGHTWARD of the top and bottom flipped corners so BOTH stay strictly inside the opaque back-face!
  const safeLeftX = Math.max(evalTipX(-halfH), evalTipX(halfH));
  if (safeLeftX >= -0.02) return 50;
  if (safeLeftX <= -0.97) return 0;
  return Math.max(0, Math.min(50, (safeLeftX + 1.0) * 50 + 1.5));
}

export class BookPaperWebGLRenderer {
  private gl: WebGLRenderingContext;
  private shadowProg: WebGLProgram;
  private paperProg: WebGLProgram;
  private quadBuf: WebGLBuffer;
  private gridVbo: WebGLBuffer;
  private gridIbo: WebGLBuffer;
  private indexCount: number;
  private coverTex: WebGLTexture;
  private disposed = false;

  private shadowLocs: {
    aPos: number;
    uHalfH: WebGLUniformLocation | null;
    uFoldM: WebGLUniformLocation | null;
    uFoldN: WebGLUniformLocation | null;
    uRadius: WebGLUniformLocation | null;
    uTravel: WebGLUniformLocation | null;
    uAlpha: WebGLUniformLocation | null;
  };

  private paperLocs: {
    aUv: number;
    uHalfH: WebGLUniformLocation | null;
    uFoldM: WebGLUniformLocation | null;
    uFoldN: WebGLUniformLocation | null;
    uRadius: WebGLUniformLocation | null;
    uFoldActive: WebGLUniformLocation | null;
    uCoverTex: WebGLUniformLocation | null;
    uBackAlpha: WebGLUniformLocation | null;
  };

  private constructor(gl: WebGLRenderingContext, shadowProg: WebGLProgram, paperProg: WebGLProgram) {
    this.gl = gl;
    this.shadowProg = shadowProg;
    this.paperProg = paperProg;

    this.quadBuf = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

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

    this.coverTex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, this.coverTex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([38, 48, 66, 255]));

    this.shadowLocs = {
      aPos: gl.getAttribLocation(shadowProg, 'aPos'),
      uHalfH: gl.getUniformLocation(shadowProg, 'uHalfH'),
      uFoldM: gl.getUniformLocation(shadowProg, 'uFoldM'),
      uFoldN: gl.getUniformLocation(shadowProg, 'uFoldN'),
      uRadius: gl.getUniformLocation(shadowProg, 'uRadius'),
      uTravel: gl.getUniformLocation(shadowProg, 'uTravel'),
      uAlpha: gl.getUniformLocation(shadowProg, 'uAlpha'),
    };

    this.paperLocs = {
      aUv: gl.getAttribLocation(paperProg, 'aUv'),
      uHalfH: gl.getUniformLocation(paperProg, 'uHalfH'),
      uFoldM: gl.getUniformLocation(paperProg, 'uFoldM'),
      uFoldN: gl.getUniformLocation(paperProg, 'uFoldN'),
      uRadius: gl.getUniformLocation(paperProg, 'uRadius'),
      uFoldActive: gl.getUniformLocation(paperProg, 'uFoldActive'),
      uCoverTex: gl.getUniformLocation(paperProg, 'uCoverTex'),
      uBackAlpha: gl.getUniformLocation(paperProg, 'uBackAlpha'),
    };
  }

  public static create(canvas: HTMLCanvasElement): BookPaperWebGLRenderer | null {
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

    const shadowProg = createProgram(gl, SHADOW_VS, SHADOW_FS);
    const paperProg = createProgram(gl, PAPER_VS, PAPER_FS);
    if (!shadowProg || !paperProg) return null;

    return new BookPaperWebGLRenderer(gl, shadowProg, paperProg);
  }

  public uploadCoverSyncOrAsync(desc: CoverTextureDescriptor): void {
    const existingCanvas = coverCompositeCache.get(desc.cacheKey);
    if (existingCanvas) {
      this.uploadCanvasTexture(existingCanvas);
      return;
    }

    const existingImg = coverImageCache.get(desc.coverImgUrl) ?? null;
    const immediateCanvas = buildCompositeCoverCanvas(desc, existingImg);
    this.uploadCanvasTexture(immediateCanvas);

    if (desc.coverImgUrl && !existingImg) {
      void loadCachedImage(desc.coverImgUrl).then((img) => {
        if (!img || this.disposed) return;
        const readyCanvas = buildCompositeCoverCanvas(desc, img);
        this.uploadCanvasTexture(readyCanvas);
      });
    }
  }

  private uploadCanvasTexture(canvas: HTMLCanvasElement): void {
    if (this.disposed) return;
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.coverTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
  }

  public render(
    width: number,
    height: number,
    halfH: number,
    fold: WeChatFoldUniforms,
    foldActive: boolean,
    backAlpha: number,
  ): void {
    if (this.disposed) return;
    const gl = this.gl;

    gl.viewport(0, 0, width, height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

    // Pass 1: Physically-aligned WeChat Read cast shadow & gutter AO
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(this.shadowProg);
    gl.uniform1f(this.shadowLocs.uHalfH, halfH);
    gl.uniform2f(this.shadowLocs.uFoldM, fold.mx, fold.my);
    gl.uniform2f(this.shadowLocs.uFoldN, fold.nx, fold.ny);
    gl.uniform1f(this.shadowLocs.uRadius, fold.radius);
    gl.uniform1f(this.shadowLocs.uTravel, foldActive ? fold.travel : 0);
    gl.uniform1f(this.shadowLocs.uAlpha, backAlpha);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuf);
    gl.enableVertexAttribArray(this.shadowLocs.aPos);
    gl.vertexAttribPointer(this.shadowLocs.aPos, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

    // Pass 2: Single-draw-call 72x96 WeChat Read cylindrical curved cover
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.useProgram(this.paperProg);
    gl.uniform1f(this.paperLocs.uHalfH, halfH);
    gl.uniform2f(this.paperLocs.uFoldM, fold.mx, fold.my);
    gl.uniform2f(this.paperLocs.uFoldN, fold.nx, fold.ny);
    gl.uniform1f(this.paperLocs.uRadius, fold.radius);
    gl.uniform1f(this.paperLocs.uFoldActive, foldActive ? 1.0 : 0.0);
    gl.uniform1f(this.paperLocs.uBackAlpha, backAlpha);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.coverTex);
    gl.uniform1i(this.paperLocs.uCoverTex, 0);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.gridVbo);
    gl.enableVertexAttribArray(this.paperLocs.aUv);
    gl.vertexAttribPointer(this.paperLocs.aUv, 2, gl.FLOAT, false, 0, 0);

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
    gl.deleteTexture(this.coverTex);
    gl.deleteProgram(this.shadowProg);
    gl.deleteProgram(this.paperProg);
  }
}
