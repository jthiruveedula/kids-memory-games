// The WebGL picture: meshes, a camera and a list of things to draw. It knows nothing of towns or rules.
import { SCENE_VS, SCENE_FS, DEPTH_VS, DEPTH_FS, SKY_VS, SKY_FS, BLOB_VS, BLOB_FS } from './shaders.js';
import { STRIDE } from './geom.js';
import { COL } from './palette.js';
import { pick } from './pick.js';
import { move, rotY, chain, grow, mul, perspective, ortho, lookAt, norm, sub, cross, scale, identity } from './math.js';

const SUN = norm([0.42, 0.74, -0.52]);
// From full detail to least; frames that stay slow move one step down.
export const QUALITY = [
  { ratio: 1.75, shadow: 2048, far: 150 },
  { ratio: 1.25, shadow: 1024, far: 115 },
  { ratio: 1, shadow: 1024, far: 90 },
  { ratio: 0.7, shadow: 0, far: 70 },
];
const ATTRS = [['aPos', 3, 0], ['aNormal', 3, 3], ['aColour', 3, 6], ['aMat', 2, 9]];
const ONE = [1, 1, 1], OFF = [0, 0, 0];

// Null when there is no WebGL: the game then offers its flat way to play.
export function createStage(canvas, scope, { onLost, onBack } = {}) {
  const options = { antialias: true, alpha: false, depth: true, stencil: false };
  const gl = canvas.getContext('webgl2', options) ?? canvas.getContext('webgl', options);
  if (!gl) return null;

  let res = null, lost = false, quality = 0, shown = null;
  let still = [], bounds = { x: 0, z: 0, half: 40 }, stale = true;
  let slow = 0, frames = 0, spent = 0;
  const stats = { quality: 0, ms: 0, calls: 0, vertices: 0 };

  function build() {
    const made = { buffers: new Map(), programs: [] };
    const program = (vs, fs) => {
      const p = gl.createProgram();
      for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
        const s = gl.createShader(type);
        gl.shaderSource(s, src);
        gl.compileShader(s);
        if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
        gl.attachShader(p, s);
        gl.deleteShader(s);
      }
      // The same places in every program, so buffers never need describing twice.
      ATTRS.forEach(([name], i) => gl.bindAttribLocation(p, i, name));
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'program');
      made.programs.push(p);
      const u = {};
      const n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const { name } = gl.getActiveUniform(p, i); u[name] = gl.getUniformLocation(p, name); }
      return { p, u };
    };
    const out = {
      made,
      scene: program(SCENE_VS, SCENE_FS),
      depth: program(DEPTH_VS, DEPTH_FS),
      sky: program(SKY_VS, SKY_FS),
      blob: program(BLOB_VS, BLOB_FS),
      tri: { data: new Float32Array([-1, -1, 3, -1, -1, 3]) },
      quad: { data: new Float32Array([-1, -1, -1, 1, 1, 1, -1, -1, 1, 1, 1, -1]) },
      shadow: null,
    };
    return out;
  }

  // A mesh is uploaded the first time it is drawn, and again after the context comes back.
  function buffer(mesh) {
    let b = res.made.buffers.get(mesh);
    if (!b) {
      b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(gl.ARRAY_BUFFER, mesh.data, gl.STATIC_DRAW);
      res.made.buffers.set(mesh, b);
    }
    return b;
  }
  function attributes(b) {
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    for (const [i, [, size, offset]] of ATTRS.entries()) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, STRIDE * 4, offset * 4);
    }
  }
  function flat(mesh) {
    const b = buffer(mesh);
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    for (let i = 1; i < 4; i++) gl.disableVertexAttribArray(i);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  }
  function draw({ mesh, model, paint = ONE, blink = OFF, tint = ONE }) {
    const { u } = res.scene;
    gl.uniformMatrix4fv(u.uModel, false, model ?? identity());
    gl.uniform3fv(u.uPaint, paint);
    gl.uniform3fv(u.uBlink, blink);
    gl.uniform3fv(u.uTint, tint);
    attributes(buffer(mesh));
    const n = mesh.data.length / STRIDE;
    gl.drawArrays(gl.TRIANGLES, 0, n);
    stats.calls++;
    stats.vertices += n;
  }

  // Shadows of everything that stands still are worked out once and kept.
  function bakeShadow(size) {
    const old = res.shadow;
    if (old) { gl.deleteTexture(old.texture); gl.deleteFramebuffer(old.frame); gl.deleteRenderbuffer(old.depth); }
    res.shadow = null;
    stale = false;
    if (!size || !still.length) return;
    size = Math.min(size, gl.getParameter(gl.MAX_TEXTURE_SIZE));
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    const depth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, size, size);
    const frame = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
    const { x, z, half } = bounds;
    const reach = half * 1.45;
    const matrix = mul(ortho(reach, 10, reach * 4), lookAt([x + SUN[0] * reach * 2, SUN[1] * reach * 2, z + SUN[2] * reach * 2], [x, 0, z]));
    gl.viewport(0, 0, size, size);
    gl.clearColor(1, 1, 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.useProgram(res.depth.p);
    gl.uniformMatrix4fv(res.depth.u.uViewProj, false, matrix);
    for (let i = 1; i < 4; i++) gl.disableVertexAttribArray(i);
    gl.enableVertexAttribArray(0);
    for (const c of still) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer(c));
      gl.vertexAttribPointer(0, 3, gl.FLOAT, false, STRIDE * 4, 0);
      gl.drawArrays(gl.TRIANGLES, 0, c.data.length / STRIDE);
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    res.shadow = { texture, frame, depth, matrix, size };
  }

  function resize() {
    const box = canvas.getBoundingClientRect();
    const ratio = Math.min(globalThis.devicePixelRatio || 1, QUALITY[quality].ratio);
    const w = Math.max(2, Math.round(box.width * ratio)), h = Math.max(2, Math.round(box.height * ratio));
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
  }
  function setQuality(q) {
    quality = Math.max(0, Math.min(QUALITY.length - 1, q));
    stats.quality = quality;
    if (res && (res.shadow?.size ?? 0) !== QUALITY[quality].shadow) stale = true;
    resize();
  }

  // camera: from cameras.js. draws: [{ mesh, model, paint, blink, tint, at, r }]; with `at` and `r` a thing
  // out of sight is skipped. blobs: [{ x, z, h, w, l, dark }], the soft shade under things that move.
  function render({ camera, draws = [], blobs = [] }) {
    if (lost || !res) return;
    resize();
    if (stale) bakeShadow(QUALITY[quality].shadow);
    shown = camera;
    const q = QUALITY[quality];
    const { eye, target, fov } = camera, over = camera.up ?? [0, 1, 0];
    const aspect = canvas.width / canvas.height;
    const viewProj = mul(perspective(fov, aspect, camera.near ?? 0.5, 420), lookAt(eye, target, over));
    const forward = norm(sub(target, eye)), right = norm(cross(forward, over)), up = cross(right, forward);
    const t = Math.tan(fov / 2);
    stats.calls = 0;
    stats.vertices = 0;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.disable(gl.DEPTH_TEST);
    gl.useProgram(res.sky.p);
    const sky = res.sky.u;
    gl.uniform3fv(sky.uRight, scale(right, t * aspect));
    gl.uniform3fv(sky.uUp, scale(up, t));
    gl.uniform3fv(sky.uForward, forward);
    gl.uniform3fv(sky.uSun, SUN);
    gl.uniform3fv(sky.uSky, COL.sky);
    gl.uniform3fv(sky.uHorizon, COL.horizon);
    flat(res.tri);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    gl.enable(gl.DEPTH_TEST);
    gl.useProgram(res.scene.p);
    const u = res.scene.u;
    gl.uniformMatrix4fv(u.uViewProj, false, viewProj);
    gl.uniform3fv(u.uEye, eye);
    gl.uniform3fv(u.uSun, SUN);
    gl.uniform3fv(u.uSky, COL.sky);
    gl.uniform3fv(u.uHorizon, COL.horizon);
    // Fog thins out when looking down from high up.
    gl.uniform1f(u.uFog, 1.3 / Math.max(q.far, (eye[1] - target[1]) * 3));
    gl.uniform1f(u.uShadowOn, res.shadow ? 1 : 0);
    gl.uniformMatrix4fv(u.uShadowMatrix, false, res.shadow?.matrix ?? identity());
    gl.uniform1f(u.uTexel, res.shadow ? 1 / res.shadow.size : 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, res.shadow?.texture ?? null);
    gl.uniform1i(u.uShadow, 0);

    const seen = (p, r) => {
      const d = sub(p, eye);
      const along = d[0] * forward[0] + d[1] * forward[1] + d[2] * forward[2];
      return along > -r && Math.hypot(...d) - r < Math.max(q.far * 1.4, eye[1] * 3);
    };
    for (const c of still) if (!c.center || seen(c.center, c.radius)) draw({ mesh: c });
    for (const d of draws) if (!d.at || seen(d.at, d.r ?? 3)) draw(d);

    if (blobs.length) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      gl.useProgram(res.blob.p);
      gl.uniformMatrix4fv(res.blob.u.uViewProj, false, viewProj);
      flat(res.quad);
      for (const b of blobs) {
        gl.uniformMatrix4fv(res.blob.u.uModel, false, chain(move(b.x, 0.03, b.z), rotY(b.h ?? 0), grow(b.w, 1, b.l)));
        gl.uniform1f(res.blob.u.uDark, b.dark ?? 0.5);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }
  }

  // Step down when frames stay slow. `ms` is the time between two frames.
  function pace(ms) {
    if (!(ms > 0) || ms > 500) return;
    frames++;
    spent += ms;
    if (frames < 40) return;
    stats.ms = spent / frames;
    slow = stats.ms > 30 ? slow + 1 : 0;
    frames = spent = 0;
    if (slow >= 2 && quality < QUALITY.length - 1) { slow = 0; setQuality(quality + 1); }
  }

  function free() {
    if (!res || lost) return;
    still = [];
    bakeShadow(0);
    for (const b of res.made.buffers.values()) gl.deleteBuffer(b);
    for (const p of res.made.programs) gl.deleteProgram(p);
    res = null;
  }

  scope.on(canvas, 'webglcontextlost', e => {
    e.preventDefault();
    lost = true;
    res = null;
    onLost?.();
  });
  scope.on(canvas, 'webglcontextrestored', () => {
    lost = false;
    res = build();
    stale = true;
    onBack?.();
  });

  try {
    res = build();
  } catch {
    return null;
  }
  scope.add(() => {
    free();
    gl.getExtension('WEBGL_lose_context')?.loseContext();
  });

  // A Mesh from geom.js, frozen for drawing. Build each once and reuse it.
  const mesh = m => ({ data: m.array() });
  return {
    stats, mesh, render, pace, resize, setQuality,
    // Things that stand still and cast shadows: meshes, or { data, center, radius } chunks.
    setStill(list, area) { still = list; bounds = area ?? bounds; stale = true; },
    // Give back a mesh that will not be drawn again.
    release(m) {
      const b = res?.made.buffers.get(m);
      if (b) { gl.deleteBuffer(b); res.made.buffers.delete(m); }
    },
    // The target under a pointer event, using the last camera drawn. See pick.js.
    pick(event, targets, min) {
      if (!shown) return null;
      const box = canvas.getBoundingClientRect();
      return pick(shown, targets, event.clientX - box.left, event.clientY - box.top, box.width, box.height, min);
    },
    get camera() { return shown; },
    get lost() { return lost; },
  };
}
