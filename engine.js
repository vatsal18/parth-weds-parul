// every picture is asked for once and shared. a lost or stalled download is tried again, so nothing is ever shown half there
const shelf = new Map(), pause = ms => new Promise(r => setTimeout(r, ms));
const line = []; let busy = 0; // eight at a time: on a weak signal, a few that finish beat forty that all time out
const turn = () => new Promise(go => { line.push(go); next(); }), next = () => { while (busy < 8 && line.length) { busy++; line.shift()(); } };
const ask = async (src, k) => { await turn(); try { return await new Promise((ok, no) => { const im = new Image(), t = setTimeout(() => { im.src = ''; no(); }, 15000 * (k + 1)); im.src = src; im.decode().then(() => { clearTimeout(t); ok(im); }, () => { clearTimeout(t); no(); }); }); } finally { busy--; next(); } };
export const picture = src => { if (!shelf.has(src)) shelf.set(src, (async () => { for (let k = 0; ; k++) try { return await ask(src, k); } catch { if (k === 6) throw new Error(src); await pause(Math.min(6000, 400 * 2 ** k)); } })()); return shelf.get(src); };
// A tiny WebGL2 layer (about 5 KB) used in place of a 3D library.
export function engine(canvas) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance', stencil: false }); if (!gl) return null;
  const par = gl.getExtension('KHR_parallel_shader_compile');
  const compile = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  function program(vs, fs) {
    const id = gl.createProgram(), p = { id, u: null }; let a, b; // compiled only when asked, so the opening never queues behind later scenes
    p.start = () => { if (a) return p; a = compile(gl.VERTEX_SHADER, '#version 300 es\nprecision highp float;\n#define attribute in\n#define varying out\nuniform mat4 projectionMatrix,viewMatrix,modelMatrix;in vec3 position;in vec2 uv;\n' + vs);
      b = compile(gl.FRAGMENT_SHADER, '#version 300 es\nprecision highp float;\n#define varying in\n#define texture2D texture\n#define gl_FragColor outColor\nout vec4 outColor;\n' + fs);
    gl.attachShader(id, a); gl.attachShader(id, b); gl.linkProgram(id); return p; };
    p.ready = () => { if (p.u) return true; if (!a) return false; if (par && !gl.getProgramParameter(id, par.COMPLETION_STATUS_KHR)) return false;
      if (!gl.getProgramParameter(id, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(id), gl.getShaderInfoLog(a), gl.getShaderInfoLog(b)); p.ready = () => false; return false; }
      p.u = {}; p.a = {}; let unit = 0; for (let i = 0, n = gl.getProgramParameter(id, gl.ACTIVE_UNIFORMS); i < n; i++) { const { name, type } = gl.getActiveUniform(id, i); p.u[name] = { l: gl.getUniformLocation(id, name), type, unit: type === gl.SAMPLER_2D ? unit++ : 0 }; }
      for (let i = 0, n = gl.getProgramParameter(id, gl.ACTIVE_ATTRIBUTES); i < n; i++) { const { name } = gl.getActiveAttrib(id, i); p.a[name] = gl.getAttribLocation(id, name); } return true; };
    return p;
  }
  const buf = (d, t = gl.ARRAY_BUFFER) => { const b = gl.createBuffer(); gl.bindBuffer(t, b); gl.bufferData(t, d, gl.STATIC_DRAW); return b; };
  // geometry: { index, attr: { name: [size, data] }, inst: { name: [size, data] }, count }
  const cache = new Map(), once = d => { let b = cache.get(d); if (!b) cache.set(d, b = buf(d instanceof Float32Array ? d : new Float32Array(d))); return b; };
  function vao(geo, p) {
    const v = gl.createVertexArray(); gl.bindVertexArray(v);
    for (const [set, div] of [[geo.attr, 0], [geo.inst || {}, 1]]) for (const k in set) if (p.a[k] >= 0) { const b = once(set[k][1]); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.enableVertexAttribArray(p.a[k]); gl.vertexAttribPointer(p.a[k], set[k][0], gl.FLOAT, false, 0, 0); gl.vertexAttribDivisor(p.a[k], div); }
    buf(new Uint16Array(geo.index), gl.ELEMENT_ARRAY_BUFFER); gl.bindVertexArray(null); return v;
  }
  function texture(src, repeat, ok) {
    const t = { id: gl.createTexture(), done: false }; gl.bindTexture(gl.TEXTURE_2D, t.id); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    t.wait = picture(src).then(im => { gl.bindTexture(gl.TEXTURE_2D, t.id); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); t.done = true; }); return t;
  }
  function target() { const t = { id: gl.createTexture(), fb: gl.createFramebuffer(), rb: gl.createRenderbuffer(), done: true }; t.size = (w, h) => { t.w = w; t.h = h; gl.bindTexture(gl.TEXTURE_2D, t.id); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    gl.bindRenderbuffer(gl.RENDERBUFFER, t.rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t.id, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, t.rb); gl.bindFramebuffer(gl.FRAMEBUFFER, null); }; return t; }
  const set = (u, v) => { switch (u.type) { case gl.FLOAT: gl.uniform1f(u.l, v); break; case gl.FLOAT_VEC2: gl.uniform2fv(u.l, v); break; case gl.FLOAT_VEC3: gl.uniform3fv(u.l, v); break; case gl.FLOAT_VEC4: gl.uniform4fv(u.l, v); break; case gl.FLOAT_MAT4: gl.uniformMatrix4fv(u.l, false, v); break; case gl.SAMPLER_2D: gl.activeTexture(gl.TEXTURE0 + u.unit); gl.bindTexture(gl.TEXTURE_2D, v.id); gl.uniform1i(u.l, u.unit); } };
  gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
  const stats = { draws: 0, tris: 0 };
  // items: { geo, low, prog, own, model, glow, show(mirror) }
  function draw(items, shared, to, mirror, force) { // force: draw even what the scene hides, to warm it up
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.fb : null); gl.viewport(0, 0, to ? to.w : canvas.width, to ? to.h : canvas.height); gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT); let last = null, blend = false;
    for (const it of items) {
      if (!force && it.show && !it.show(mirror) || !it.prog.ready()) continue; if (it.own && it.own.uMap && !it.own.uMap.done) continue; const p = it.prog;
      if (p !== last) { gl.useProgram(p.id); last = p; for (const k in shared) if (p.u[k]) set(p.u[k], shared[k]); }
      for (const k in it.own) if (p.u[k]) set(p.u[k], it.own[k]); if (p.u.modelMatrix) set(p.u.modelMatrix, it.model);
      if (!!it.glow !== blend) { blend = !!it.glow; gl.depthMask(!blend); if (blend) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); } else gl.disable(gl.BLEND); }
      const geo = mirror && it.low || it.geo, key = mirror && it.low ? 'vl' : 'v'; it[key] = it[key] || vao(geo, p); gl.bindVertexArray(it[key]); const n = geo.index.length; stats.draws++; stats.tris += n / 3 * (geo.count || 1);
      geo.count ? gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0, geo.count) : gl.drawElements(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, 0);
    }
    if (blend) { gl.disable(gl.BLEND); gl.depthMask(true); } gl.bindVertexArray(null);
  }
  return { gl, program, texture, target, draw, stats };
}

/* ---------- shapes ---------- */
export const quad = (w = 1, h = 1) => ({ index: [0, 1, 2, 2, 1, 3], attr: { position: [3, [-w / 2, h / 2, 0, w / 2, h / 2, 0, -w / 2, -h / 2, 0, w / 2, -h / 2, 0]], uv: [2, [0, 1, 1, 1, 0, 0, 1, 0]] } });
export function grid(nx, ny) { const P = [], U = [], I = []; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { P.push(i / nx - .5, j / ny - .5, 0); U.push(i / nx, j / ny); if (i < nx && j < ny) { const a = j * (nx + 1) + i; I.push(a, a + 1, a + nx + 1, a + 1, a + nx + 2, a + nx + 1); } } return { index: I, attr: { position: [3, P], uv: [2, U] } }; }
export function lathe(pts, seg) { const P = [], U = [], I = [], m = pts.length; for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); pts.forEach(([r, y], j) => { P.push(r * c, y, r * s); U.push(i / seg, j / (m - 1)); if (i < seg && j < m - 1) { const k = i * m + j; I.push(k, k + 1, k + m, k + 1, k + m + 1, k + m); } }); } return { index: I, attr: { position: [3, P], uv: [2, U] } }; }
export function disc(r, seg) { const P = [0, 0, 0], U = [.5, .5], I = []; for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); P.push(r * c, 0, r * s); U.push(.5 + c / 2, .5 - s / 2); if (i < seg) I.push(0, i + 1, i + 2); } return { index: I, attr: { position: [3, P], uv: [2, U] } }; }
export const place = (x = 0, y = 0, z = 0, ry = 0, s = 1) => { const c = Math.cos(ry) * s, n = Math.sin(ry) * s; return new Float32Array([c, 0, -n, 0, 0, s, 0, 0, n, 0, c, 0, x, y, z, 1]); };
