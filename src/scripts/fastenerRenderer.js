// Renderizador WebGL2 do conjunto parafuso sextavado M10x50 + arruela lisa + porca.
// A linha do tempo vai de 0 a TIMELINE_END segundos e é controlada de fora (rolagem).

// Dimensões em mm (passo 1,5).
const P = 1.5, R_MAJ = 5.0, R_MIN = 4.08, H = 6.4, L_END = 56.4, AF2 = 8;
const WASH_T = 2, NUT_M = 8.4, NUT_Y0 = 62, C = 28.2, FLOOR_Y = -15;
const TAU = Math.PI * 2, SQ3 = Math.sqrt(3);

export const TIMELINE_END = 27;

const frac = (x) => x - Math.floor(x);
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const ease = (x) => { const c = clamp01(x); return c * c * (3 - 2 * c); };
const mix = (a, b, t) => a + (b - a) * t;

// Perfil trapezoidal da rosca métrica: 0 = raiz, 1 = crista.
function prof(ph) {
  const tri = 1 - Math.abs(2 * ph - 1);
  const lin = clamp01((tri - 0.25) / 0.625);
  return lin * 0.6 + lin * lin * (3 - 2 * lin) * 0.4;
}

// Raio do sextavado (16 mm entre faces) com cantos em múltiplos de 60°.
function hexR(th) {
  const s = Math.PI / 3;
  return AF2 / Math.cos((((th % s) + s) % s) - s / 2);
}

// Rosca externa helicoidal (direita), com saída sob a cabeça e chanfro de 45° na ponta.
function shankR(y, th) {
  const ph = frac((y + P * th / TAU) / P);
  const thr = R_MIN + (R_MAJ - R_MIN) * prof(ph);
  let r = mix(R_MAJ - 0.06, thr, ease((y - (H + 0.9)) / (P * 1.2)));
  r = Math.min(r, 4.0 + (L_END - y));
  return r + 0.45 * Math.exp(-(y - H) / 0.18);
}

// Rosca interna da porca, em fase com a do parafuso quando y + P·psi/2π = NUT_Y0.
function nutBoreR(y, th) {
  const ph = frac((y + P * th / TAU + NUT_Y0) / P);
  const r = Math.max(4.42, R_MIN + 0.1 + (R_MAJ - R_MIN) * prof(ph));
  return Math.max(r, 5.7 - y * 1.3, 5.7 - (NUT_M - y) * 1.3);
}

function newBuf() { return { p: [], n: [], a: [], i: [] }; }

// Superfície paramétrica (u, v) ∈ [0,1]², normais por diferenças finitas.
function grid(b, nu, nv, f, wrapU, aoF) {
  const base = b.p.length / 3, e = 1e-4;
  for (let j = 0; j <= nv; j++) {
    const v = j / nv;
    for (let i = 0; i <= nu; i++) {
      const u = i / nu;
      const q = f(u, v);
      const a1 = f(wrapU ? u + e : Math.min(1, u + e), v), a0 = f(wrapU ? u - e : Math.max(0, u - e), v);
      const b1 = f(u, Math.min(1, v + e)), b0 = f(u, Math.max(0, v - e));
      const dx = a1[0] - a0[0], dy = a1[1] - a0[1], dz = a1[2] - a0[2];
      const ex = b1[0] - b0[0], ey = b1[1] - b0[1], ez = b1[2] - b0[2];
      const nx = dy * ez - dz * ey, ny = dz * ex - dx * ez, nz = dx * ey - dy * ex;
      const l = Math.hypot(nx, ny, nz) || 1;
      b.p.push(q[0], q[1], q[2]);
      b.n.push(nx / l, ny / l, nz / l);
      b.a.push(aoF ? aoF(u, v, q) : 1);
    }
  }
  for (let j = 0; j < nv; j++) {
    for (let i = 0; i < nu; i++) {
      const a = base + j * (nu + 1) + i, c = a + nu + 1;
      b.i.push(a, c, a + 1, a + 1, c, c + 1);
    }
  }
}

const polar = (r, y, th) => [r * Math.cos(th), y, r * Math.sin(th)];

function buildBolt() {
  const b = newBuf();
  for (let k = 0; k < 6; k++) {
    grid(b, 18, 30, (u, v) => {
      const th = (k + u) * Math.PI / 3, y = v * H;
      return polar(Math.min(hexR(th), 7.55 + y * SQ3, 8.55 + (H - y) * SQ3), y, th);
    });
  }
  grid(b, 96, 6, (u, v) => polar(mix(0.02, 7.55, v), 0, u * TAU), true);
  grid(b, 120, 4, (u, v) => { const th = u * TAU; return polar(mix(5.2, Math.min(hexR(th), 8.55), v), H, th); }, true);
  grid(b, 144, 536, (u, v) => { const th = u * TAU, y = mix(H, L_END, v); return polar(shankR(y, th), y, th); }, true,
    (u, v, q) => {
      const ao = 0.6 + 0.4 * clamp01((Math.hypot(q[0], q[2]) - R_MIN) / (R_MAJ - R_MIN));
      return q[1] > L_END - 1.1 ? Math.max(ao, 0.85) : ao;
    });
  grid(b, 96, 4, (u, v) => polar(mix(0.02, 4.0, v), L_END, u * TAU), true);
  return b;
}

function buildWasher() {
  const b = newBuf(), ri = 5.3, ro = 10, t = WASH_T;
  const pts = [[ri + 0.15, 0], [ro - 0.3, 0], [ro, 0.3], [ro, t - 0.3], [ro - 0.3, t], [ri + 0.15, t], [ri, t - 0.15], [ri, 0.15], [ri + 0.15, 0]];
  for (let s = 0; s < pts.length - 1; s++) {
    const A = pts[s], B = pts[s + 1];
    grid(b, 160, 2, (u, v) => polar(mix(A[0], B[0], v), mix(A[1], B[1], v), u * TAU), true);
  }
  return b;
}

function buildNut() {
  const b = newBuf(), m = NUT_M;
  for (let k = 0; k < 6; k++) {
    grid(b, 18, 30, (u, v) => {
      const th = (k + u) * Math.PI / 3, y = v * m;
      return polar(Math.min(hexR(th), 7.55 + y * SQ3, 7.55 + (m - y) * SQ3), y, th);
    });
  }
  for (const y of [0, m]) grid(b, 120, 4, (u, v) => polar(mix(5.7, 7.55, v), y, u * TAU), true);
  grid(b, 144, 96, (u, v) => { const th = u * TAU, y = v * m; return polar(nutBoreR(y, th), y, th); }, true,
    (u, v) => { const y = v * m; return 0.3 + 0.6 * Math.max(Math.exp(-y / 1.4), Math.exp(-(m - y) / 1.4)); });
  return b;
}

// Matrizes 4x4 em ordem de colunas.
function ident() { const o = new Float32Array(16); o[0] = o[5] = o[10] = o[15] = 1; return o; }
function mul(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let s = 0;
    for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k];
    o[c * 4 + r] = s;
  }
  return o;
}
function trans(x, y, z) { const o = ident(); o[12] = x; o[13] = y; o[14] = z; return o; }
// Giro em torno do eixo da peça: ângulo θ vira θ + psi.
function spin(psi) { const o = ident(), c = Math.cos(psi), s = Math.sin(psi); o[0] = c; o[2] = s; o[8] = -s; o[10] = c; return o; }
// Eixo da peça (Y) deitado na horizontal (−X do mundo).
const ROTZ = (() => { const o = new Float32Array(16); o[1] = 1; o[4] = -1; o[10] = 1; o[15] = 1; return o; })();
function mirror(fy) { const o = ident(); o[5] = -1; o[13] = 2 * fy; return o; }
function persp(fovy, asp, n, f) {
  const t = 1 / Math.tan(fovy / 2), o = new Float32Array(16);
  o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f);
  return o;
}
function lookAt(e, c, up) {
  const norm = (v) => { const l = Math.hypot(v[0], v[1], v[2]); return [v[0] / l, v[1] / l, v[2] / l]; };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const z = norm([e[0] - c[0], e[1] - c[1], e[2] - c[2]]), x = norm(cross(up, z)), y = cross(z, x);
  const o = ident();
  o[0] = x[0]; o[1] = y[0]; o[2] = z[0];
  o[4] = x[1]; o[5] = y[1]; o[6] = z[1];
  o[8] = x[2]; o[9] = y[2]; o[10] = z[2];
  o[12] = -(x[0] * e[0] + x[1] * e[1] + x[2] * e[2]);
  o[13] = -(y[0] * e[0] + y[1] * e[1] + y[2] * e[2]);
  o[14] = -(z[0] * e[0] + z[1] * e[1] + z[2] * e[2]);
  return o;
}

// Linha do tempo (s): 1 apresentação 0–3,5 · 2 peças separadas 3,5–8,5 · 3 montagem 8,5–20,5 · 4 hero 20,5–27.
function scene(t) {
  let yw = null, yn = null;
  if (t >= 3.5) {
    if (t < 5) yw = 40 - 16 * ease((t - 3.5) / 1.5);
    else if (t < 8.5) yw = 24;
    else if (t < 10.5) yw = 24 - (24 - H) * ease((t - 8.5) / 2);
    else yw = H;
  }
  if (t >= 3.8) {
    if (t < 5.6) yn = 92 - (92 - NUT_Y0) * ease((t - 3.8) / 1.8);
    else if (t < 10.5) yn = NUT_Y0;
    else if (t < 20.5) yn = NUT_Y0 - (NUT_Y0 - H - WASH_T) * ease((t - 10.5) / 10);
    else yn = H + WASH_T;
  }
  // Uma volta completa a cada passo de avanço axial.
  const psi = yn !== null && yn < NUT_Y0 ? TAU * (NUT_Y0 - yn) / P : 0;
  const bob = t < 6.5 ? 0.9 * Math.sin(t * 1.4) * (1 - ease((t - 4.5) / 2)) : 0;
  return { yw, yn, psi, bob };
}

// `px`, `py` (−1..1) desviam a câmera na direção do cursor, com peso `k` (0..1).
function camera(t, aspect, px, py, k) {
  let yaw, dist, tx = 0, el = 0.2;
  if (t < 3.5) {
    const k = ease(t / 3.5);
    yaw = mix(0.8, 0.45, k); dist = mix(165, 112, k);
  } else if (t < 8.5) {
    const k = ease((t - 3.5) / 5);
    yaw = mix(0.45, -0.55, k); dist = mix(112, 122, k); tx = mix(0, -7, k);
  } else if (t < 20.5) {
    const k = ease((t - 8.5) / 12);
    yaw = mix(-0.55, -0.3, k); dist = 122 - 6 * k; tx = mix(-7, 0, ease((t - 10.5) / 10));
  } else {
    const k = ease((t - 20.5) / 6.5);
    yaw = -0.3 + Math.PI * k; dist = mix(116, 100, Math.sin(k * Math.PI) * 0.5 + k * 0.5);
    el = 0.2 + 0.06 * Math.sin(k * Math.PI);
  }
  // Telas estreitas (celular em pé): afasta a câmera para o conjunto deitado caber na largura.
  dist *= Math.max(1, 1.5 / aspect);
  yaw += px * 0.2 * k;
  el -= py * 0.1 * k;
  return {
    eye: [tx + dist * Math.sin(yaw) * Math.cos(el), dist * Math.sin(el), dist * Math.cos(yaw) * Math.cos(el)],
    target: [tx, 2.5, 0]
  };
}

const HEAD = '#version 300 es\nprecision highp float;\n';

const COMMON = `
float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float hash3(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float noise3(vec3 p){
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z);
}
float box(float x, float hw, float s){ return 1. - smoothstep(hw - s, hw + s, abs(x)); }
vec3 env(vec3 d, float r){
  float s = 0.03 + r * 0.9;
  vec3 c = mix(vec3(0.010, 0.010, 0.011), vec3(0.075, 0.072, 0.07), smoothstep(-0.25, 0.7, d.y));
  c += vec3(0.20, 0.08, 0.01) * exp(-abs(d.y) * 14.);
  if (d.y > 0.05) { vec2 p = d.xz / d.y; c += vec3(1.0, 0.97, 0.93) * 5.0 * box(p.x, 0.55, s) * box(p.y + 0.2, 0.9, s); }
  if (d.x < -0.05) { vec2 p = d.zy / -d.x; c += vec3(1.0, 0.55, 0.18) * 4.0 * box(p.x + 0.1, 0.10, s * 0.7) * box(p.y - 0.1, 0.9, s); }
  if (d.x > 0.05) { vec2 p = d.zy / d.x; c += vec3(1.0) * 3.0 * box(p.x - 0.2, 0.07, s * 0.7) * box(p.y - 0.15, 0.8, s); }
  if (d.z < -0.05) { vec2 p = d.xy / -d.z; c += vec3(1.0, 0.62, 0.3) * 2.0 * box(p.x, 1.4, s) * box(p.y - 0.55, 0.06, s * 0.6); }
  if (d.z > 0.05) { vec2 p = d.xy / d.z; c += vec3(0.9, 0.88, 0.85) * 0.6 * box(p.x, 1.2, s * 2.) * box(p.y - 0.2, 0.6, s * 2.); }
  return c;
}
vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0., 1.); }
vec3 bg(vec2 fc, vec2 res){
  vec2 uv = fc / res;
  vec2 q = (uv - vec2(0.5, 0.6)) * vec2(res.x / res.y, 1.);
  return mix(vec3(0.13, 0.12, 0.115), vec3(0.03, 0.03, 0.032), smoothstep(0., 1.1, length(q)));
}
float specL(vec3 N, vec3 V, vec3 L, float r){
  vec3 Hh = normalize(L + V);
  float nl = max(dot(N, L), 0.), nh = max(dot(N, Hh), 0.), nv = max(dot(N, V), 1e-3);
  float a = max(r * r, 0.002), a2 = a * a, d = nh * nh * (a2 - 1.) + 1.;
  float k = a * 0.5;
  return a2 / (3.14159 * d * d) * 0.25 / ((nv * (1. - k) + k) * (nl * (1. - k) + k)) * nl;
}
`;

const VS_MESH = HEAD + `
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNrm; layout(location=2) in float aAo;
uniform mat4 uModel; uniform mat4 uVP; uniform float uPartY;
out vec3 vW; out vec3 vN; out float vAo; out vec3 vP; out float vAy;
void main(){
  vec4 w = uModel * vec4(aPos, 1.);
  vW = w.xyz; vN = mat3(uModel) * aNrm; vAo = aAo; vP = aPos; vAy = aPos.y + uPartY;
  gl_Position = uVP * w;
}`;

// Aço zincado: metal com rugosidade levemente manchada, estúdio + luz principal + recorte azul.
const FS_MESH = HEAD + COMMON + `
in vec3 vW; in vec3 vN; in float vAo; in vec3 vP; in float vAy;
uniform vec3 uCam; uniform vec3 uBase; uniform float uRough; uniform float uDim; uniform float uTime;
uniform vec4 uCy; uniform vec4 uCs; uniform vec3 uLp; uniform float uLpI;
out vec4 o;
void main(){
  vec3 N = normalize(vN), V = normalize(uCam - vW);
  if (dot(N, V) < 0.) N = -N;
  float n = noise3(vP * 2.3) * 0.6 + noise3(vP * 7.1) * 0.4;
  float rough = clamp(uRough + (n - 0.5) * 0.14, 0.06, 0.7);
  vec3 base = uBase * (0.93 + 0.12 * n);
  float ao = vAo;
  for (int i = 0; i < 4; i++) ao *= 1. - uCs[i] * exp(-abs(vAy - uCy[i]) / 0.45);
  float nv = max(dot(N, V), 1e-3);
  vec3 F = base + (1. - base) * pow(1. - nv, 5.) * (1. - rough * 0.7);
  vec3 col = env(reflect(-V, N), rough) * F;
  col += base * env(N, 1.0) * 0.12;
  col += F * specL(N, V, normalize(vec3(-0.35, 0.85, 0.45)), rough) * vec3(1.0, 0.97, 0.92) * 2.2;
  col += F * specL(N, V, normalize(vec3(0.3, 0.35, -0.9)), rough) * vec3(1.0, 0.6, 0.25) * 1.6;
  // Luz que acompanha o cursor.
  col += F * specL(N, V, uLp, rough) * vec3(0.9, 0.95, 1.0) * uLpI;
  col *= ao * uDim;
  col = pow(aces(col * 0.9), vec3(1. / 2.2));
  col += (hash(gl_FragCoord.xy + uTime) - 0.5) / 255. * 2.;
  o = vec4(col, 1.);
}`;

const VS_FLOOR = HEAD + `
layout(location=0) in vec3 aPos;
uniform mat4 uVP;
out vec3 vW;
void main(){ vW = aPos; gl_Position = uVP * vec4(aPos, 1.); }`;

// Superfície metálica escovada discreta, com sombra suave das peças e reflexo esmaecido.
const FS_FLOOR = HEAD + COMMON + `
in vec3 vW;
uniform vec3 uCam; uniform vec4 uCap[4]; uniform vec2 uRes; uniform float uTime;
out vec4 o;
void main(){
  vec3 V = normalize(uCam - vW);
  float streak = noise3(vec3(vW.x * 0.03, 0., vW.z * 3.0)) * 0.6 + noise3(vec3(vW.x * 0.12, 1., vW.z * 9.)) * 0.4;
  vec3 N = normalize(vec3(0., 1., (streak - 0.5) * 0.04));
  float nv = max(dot(N, V), 0.);
  float fres = 0.04 + 0.96 * pow(1. - nv, 5.);
  vec3 col = vec3(0.03, 0.03, 0.032) * (0.85 + 0.3 * streak);
  col += env(reflect(-V, N), 0.35) * (0.05 + fres * 0.4);
  float sh = 0.;
  for (int i = 0; i < 4; i++) {
    vec4 c = uCap[i];
    if (c.w <= 0.) continue;
    float x = clamp(vW.x, min(c.x, c.y), max(c.x, c.y));
    sh = max(sh, c.w * (1. - smoothstep(c.z * 0.2, c.z * 2.4, length(vec2(vW.x - x, vW.z)))));
  }
  col *= 1. - 0.85 * sh;
  float fog = smoothstep(70., 260., length(vW.xz));
  vec3 outc = mix(pow(aces(col), vec3(1. / 2.2)), bg(gl_FragCoord.xy, uRes), fog);
  outc += (hash(gl_FragCoord.xy + uTime) - 0.5) / 255. * 2.;
  o = vec4(outc, mix(mix(0.86, 0.62, pow(1. - nv, 3.)), 1., fog));
}`;

const VS_FULL = HEAD + `
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

const FS_BG = HEAD + COMMON + `
uniform vec2 uRes; uniform float uTime;
out vec4 o;
void main(){ o = vec4(bg(gl_FragCoord.xy, uRes) + (hash(gl_FragCoord.xy + uTime) - 0.5) / 255. * 2., 1.); }`;

const FS_POST = HEAD + `
uniform vec2 uRes;
out vec4 o;
void main(){
  vec2 q = (gl_FragCoord.xy / uRes - 0.5) * vec2(uRes.x / uRes.y, 1.);
  o = vec4(0.012, 0.012, 0.014, smoothstep(0.5, 1.2, length(q)) * 0.55);
}`;

function program(gl, vs, fs) {
  const p = gl.createProgram();
  for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    gl.attachShader(p, s);
  }
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) console.error(gl.getProgramInfoLog(p));
  const cache = {};
  return { p, u: (n) => (n in cache ? cache[n] : (cache[n] = gl.getUniformLocation(p, n))) };
}

function upload(gl, b) {
  const vao = gl.createVertexArray();
  gl.bindVertexArray(vao);
  [[b.p, 3], [b.n, 3], [b.a, 1]].forEach(([data, size], loc) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 0, 0);
  });
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(b.i), gl.STATIC_DRAW);
  gl.bindVertexArray(null);
  return { vao, count: b.i.length };
}

// Cria o renderizador num <canvas>. Retorna null se o navegador não tiver WebGL2.
// `getFrame()` devolve { t, px, py, k }: o instante da linha do tempo (0..TIMELINE_END) e a
// posição do cursor (−1..1) com o peso da interação (0 = desligada).
export function createFastenerRenderer(canvas, getFrame) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
  if (!gl) return null;

  const pMesh = program(gl, VS_MESH, FS_MESH), pFloor = program(gl, VS_FLOOR, FS_FLOOR);
  const pBg = program(gl, VS_FULL, FS_BG), pPost = program(gl, VS_FULL, FS_POST);
  const bolt = upload(gl, buildBolt()), washer = upload(gl, buildWasher()), nut = upload(gl, buildNut());
  const S = 600;
  const floor = upload(gl, {
    p: [-S, FLOOR_Y, -S, S, FLOOR_Y, -S, S, FLOOR_Y, S, -S, FLOOR_Y, S],
    n: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], a: [1, 1, 1, 1], i: [0, 1, 2, 0, 2, 3]
  });
  const empty = gl.createVertexArray();

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      return true;
    }
    return false;
  }

  function drawParts(vp, eye, st, t, reflected, light) {
    gl.useProgram(pMesh.p);
    gl.uniformMatrix4fv(pMesh.u('uVP'), false, vp);
    gl.uniform3fv(pMesh.u('uCam'), eye);
    gl.uniform1f(pMesh.u('uTime'), t);
    gl.uniform1f(pMesh.u('uDim'), reflected ? 0.6 : 1);
    gl.uniform3fv(pMesh.u('uLp'), light.dir);
    gl.uniform1f(pMesh.u('uLpI'), light.intensity);
    const seatW = st.yw !== null ? 0.45 * Math.exp(-(st.yw - H) / 0.4) : 0;
    const seatN = st.yw !== null && st.yn !== null ? 0.45 * Math.exp(-(st.yn - st.yw - WASH_T) / 0.4) : 0;
    gl.uniform4f(pMesh.u('uCy'), H, H, st.yw !== null ? st.yw + WASH_T : 999, 999);
    gl.uniform4f(pMesh.u('uCs'), 0.25, seatW, seatN, 0);
    const world = mul(reflected ? mirror(FLOOR_Y) : ident(), mul(trans(C, st.bob, 0), ROTZ));
    const parts = [{ m: bolt, y: 0, psi: 0, base: [0.60, 0.63, 0.68], rough: 0.30 }];
    if (st.yw !== null) parts.push({ m: washer, y: st.yw, psi: 0, base: [0.64, 0.66, 0.70], rough: 0.36 });
    if (st.yn !== null) parts.push({ m: nut, y: st.yn, psi: st.psi, base: [0.62, 0.65, 0.70], rough: 0.26 });
    for (const part of parts) {
      gl.uniformMatrix4fv(pMesh.u('uModel'), false, mul(world, mul(trans(0, part.y, 0), spin(part.psi))));
      gl.uniform1f(pMesh.u('uPartY'), part.y);
      gl.uniform3fv(pMesh.u('uBase'), part.base);
      gl.uniform1f(pMesh.u('uRough'), part.rough);
      gl.bindVertexArray(part.m.vao);
      gl.drawElements(gl.TRIANGLES, part.m.count, gl.UNSIGNED_INT, 0);
    }
  }

  function render(f) {
    const t = f.t;
    const w = canvas.width, h = canvas.height;
    gl.viewport(0, 0, w, h);
    const cam = camera(t, w / h, f.px, f.py, f.k), st = scene(t);
    // Direção da luz do cursor: vem do lado da câmera, deslocada para onde o mouse aponta.
    const z = [cam.eye[0] - cam.target[0], cam.eye[1] - cam.target[1], cam.eye[2] - cam.target[2]];
    const zl = Math.hypot(z[0], z[1], z[2]);
    z[0] /= zl; z[1] /= zl; z[2] /= zl;
    const xl = Math.hypot(z[2], z[0]);
    const x = [z[2] / xl, 0, -z[0] / xl];
    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    const ld = [0, 1, 2].map((i) => x[i] * f.px * 1.1 - y[i] * f.py * 0.9 + z[i] * 0.8);
    const ll = Math.hypot(ld[0], ld[1], ld[2]);
    const light = { dir: ld.map((v) => v / ll), intensity: 3.0 * f.k };
    const vp = mul(persp(28 * Math.PI / 180, w / h, 5, 3000), lookAt(cam.eye, cam.target, [0, 1, 0]));

    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    gl.useProgram(pBg.p);
    gl.uniform2f(pBg.u('uRes'), w, h);
    gl.uniform1f(pBg.u('uTime'), t);
    gl.bindVertexArray(empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.DEPTH_TEST);
    drawParts(vp, cam.eye, st, t, true, light);

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(pFloor.p);
    gl.uniformMatrix4fv(pFloor.u('uVP'), false, vp);
    gl.uniform3fv(pFloor.u('uCam'), cam.eye);
    gl.uniform2f(pFloor.u('uRes'), w, h);
    gl.uniform1f(pFloor.u('uTime'), t);
    gl.uniform4fv(pFloor.u('uCap'), new Float32Array([
      C, C - H, 9, 0.6,
      C - H, C - L_END, 5, 0.45,
      st.yw !== null ? C - st.yw : 0, st.yw !== null ? C - st.yw - WASH_T : 0, 10, st.yw !== null ? 0.5 : 0,
      st.yn !== null ? C - st.yn : 0, st.yn !== null ? C - st.yn - NUT_M : 0, 9, st.yn !== null ? 0.6 : 0
    ]));
    gl.bindVertexArray(floor.vao);
    gl.drawElements(gl.TRIANGLES, floor.count, gl.UNSIGNED_INT, 0);
    gl.disable(gl.BLEND);

    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    drawParts(vp, cam.eye, st, t, false, light);

    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.useProgram(pPost.p);
    gl.uniform2f(pPost.u('uRes'), w, h);
    gl.bindVertexArray(empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
  }

  // Só redesenha quando o instante muda ou a tela muda de tamanho.
  let raf = 0, last = null;
  const frame = () => {
    const f = getFrame();
    const changed = !last || Math.abs(f.t - last.t) > 1e-4 || Math.abs(f.px - last.px) > 1e-4 ||
      Math.abs(f.py - last.py) > 1e-4 || Math.abs(f.k - last.k) > 1e-4;
    if (resize() || changed) {
      render(f);
      last = { ...f };
    }
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  return {
    destroy() {
      cancelAnimationFrame(raf);
    }
  };
}
