// The programs that run on the graphics card. Written for WebGL 1, so they run everywhere.
const HEAD = 'precision mediump float;\n';
const SKY = `
vec3 skyColour(vec3 d) {
  float up = clamp(d.y, 0.0, 1.0);
  vec3 c = mix(uHorizon, uSky, pow(up, 0.55));
  float s = max(dot(d, uSun), 0.0);
  return c + vec3(1.0, 0.85, 0.6) * (pow(s, 600.0) * 0.9 + pow(s, 12.0) * 0.12);
}`;

export const SCENE_VS = `
attribute vec3 aPos;
attribute vec3 aNormal;
attribute vec3 aColour;
attribute vec2 aMat;
uniform mat4 uViewProj;
uniform mat4 uModel;
uniform mat4 uShadowMatrix;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vColour;
varying vec2 vMat;
varying vec4 vShadow;
void main() {
  vec4 w = uModel * vec4(aPos, 1.0);
  vWorld = w.xyz;
  vNormal = mat3(uModel[0].xyz, uModel[1].xyz, uModel[2].xyz) * aNormal;
  vColour = aColour;
  vMat = aMat;
  vShadow = uShadowMatrix * vec4(w.xyz + normalize(vNormal) * 0.08, 1.0);
  gl_Position = uViewProj * w;
}`;

export const SCENE_FS = `${HEAD}
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vColour;
varying vec2 vMat;
varying vec4 vShadow;
uniform vec3 uEye;
uniform vec3 uSun;
uniform vec3 uSky;
uniform vec3 uHorizon;
uniform vec3 uPaint;
uniform vec3 uTint;
uniform vec3 uBlink;
uniform float uFog;
uniform float uShadowOn;
uniform float uTexel;
uniform sampler2D uShadow;
${SKY}
float unpack(vec4 c) { return dot(c, vec4(1.0, 1.0 / 255.0, 1.0 / 65025.0, 1.0 / 16581375.0)); }
float lit() {
  if (uShadowOn < 0.5) return 1.0;
  vec3 p = vShadow.xyz / vShadow.w * 0.5 + 0.5;
  if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) return 1.0;
  float sum = 0.0;
  for (int i = 0; i < 4; i++) {
    vec2 o = vec2(i < 2 ? -0.75 : 0.75, (i == 0 || i == 2) ? -0.75 : 0.75) * uTexel;
    sum += step(p.z - 0.0022, unpack(texture2D(uShadow, p.xy + o)));
  }
  return sum * 0.25;
}
float hash(vec2 p) { return fract(sin(dot(mod(p, 289.0), vec2(12.99, 78.23))) * 437.58); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  float shine = vMat.x;
  float glow = floor(vMat.y + 0.5);
  vec3 n = normalize(vNormal);
  vec3 toEye = uEye - vWorld;
  float dist = length(toEye);
  vec3 v = toEye / dist;
  vec3 base = vColour;
  if (glow == 5.0) base = uPaint * 1.3;
  if (glow == 7.0) {
    float near = clamp(1.0 - dist / 40.0, 0.0, 1.0);
    base *= 1.0 + (noise(vWorld.xz * 7.0) - 0.5) * 0.16 * near + (noise(vWorld.xz * 0.45) - 0.5) * 0.14;
  }
  float sun = max(dot(n, uSun), 0.0);
  float shade = sun > 0.0 ? lit() : 0.0;
  vec3 ambient = mix(vec3(0.46, 0.40, 0.34), vec3(0.56, 0.62, 0.74), n.y * 0.5 + 0.5);
  vec3 c = base * (ambient + vec3(1.0, 0.92, 0.78) * sun * shade * 0.66);
  if (shine > 0.05) {
    float nv = max(dot(n, v), 0.0);
    float edge = pow(1.0 - nv, 4.0);
    vec3 r = reflect(-v, n);
    vec3 env = r.y > 0.0 ? skyColour(r) : mix(uHorizon * 0.5, vec3(0.2, 0.18, 0.17), clamp(-r.y * 3.0, 0.0, 1.0));
    if (glow == 6.0) c *= 0.55;
    // Glass shows the sky, brightest towards its top edge.
    if (glow == 6.0) env = mix(env, skyColour(normalize(vec3(r.x, abs(r.y) + 0.35, r.z))), 0.7);
    float mirror = glow == 6.0 ? 0.38 + edge * 0.45 : shine * shine * (0.04 + edge * 0.28);
    c = mix(c, env, clamp(mirror, 0.0, 0.85));
    vec3 h = normalize(uSun + v);
    c += vec3(1.0, 0.94, 0.84) * pow(max(dot(n, h), 0.0), 20.0 + shine * 100.0) * shine * shade * 0.7;
  }
  if (glow == 1.0) c = base * uTint * (0.92 + 0.2 * max(dot(n, v), 0.0));
  if (glow == 2.0) c = mix(c * 0.9, vec3(1.0, 0.22, 0.14), uBlink.x);
  if (glow == 3.0) c = mix(c, vec3(1.0, 0.7, 0.1), uBlink.y);
  if (glow == 4.0) c = mix(c, vec3(1.0, 0.7, 0.1), uBlink.z);
  float fog = 1.0 - exp(-pow(dist * uFog, 2.0));
  gl_FragColor = vec4(mix(c, uHorizon, fog), 1.0);
}`;

export const DEPTH_VS = `
attribute vec3 aPos;
uniform mat4 uViewProj;
void main() { gl_Position = uViewProj * vec4(aPos, 1.0); }`;
export const DEPTH_FS = `
precision highp float;
void main() {
  vec4 e = fract(gl_FragCoord.z * vec4(1.0, 255.0, 65025.0, 16581375.0));
  gl_FragColor = e - e.yzww * vec4(1.0 / 255.0, 1.0 / 255.0, 1.0 / 255.0, 0.0);
}`;

export const SKY_VS = `
attribute vec2 aPos;
uniform vec3 uRight;
uniform vec3 uUp;
uniform vec3 uForward;
varying vec3 vRay;
void main() {
  vRay = uForward + uRight * aPos.x + uUp * aPos.y;
  gl_Position = vec4(aPos, 0.9999, 1.0);
}`;
export const SKY_FS = `${HEAD}
varying vec3 vRay;
uniform vec3 uSun;
uniform vec3 uSky;
uniform vec3 uHorizon;
${SKY}
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.99, 78.23))) * 437.58); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  vec3 d = normalize(vRay);
  vec3 c = skyColour(d);
  if (d.y > 0.02) {
    vec2 p = d.xz / (d.y + 0.12) * 1.6;
    float k = noise(p) * 0.55 + noise(p * 2.3) * 0.3 + noise(p * 5.1) * 0.15;
    c = mix(c, vec3(1.0, 0.98, 0.95), smoothstep(0.52, 0.78, k) * clamp(d.y * 6.0, 0.0, 0.85));
  }
  gl_FragColor = vec4(c, 1.0);
}`;

// The soft patch of shade under anything that moves.
export const BLOB_VS = `
attribute vec2 aPos;
uniform mat4 uViewProj;
uniform mat4 uModel;
varying vec2 vAt;
void main() {
  vAt = aPos;
  gl_Position = uViewProj * uModel * vec4(aPos.x, 0.0, aPos.y, 1.0);
}`;
export const BLOB_FS = `${HEAD}
varying vec2 vAt;
uniform float uDark;
void main() {
  vec2 a = vAt * vAt;
  float r = pow(dot(a, a), 0.25);
  gl_FragColor = vec4(0.06, 0.05, 0.09, uDark * (1.0 - smoothstep(0.45, 1.0, r)));
}`;
