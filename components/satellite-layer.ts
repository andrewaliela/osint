/**
 * Altitude-lifted satellite layer for the OSINT globe.
 *
 * Adapted from OSIRIS (https://github.com/simplifaisoul/osiris),
 * `src/lib/satellite-layer.ts`, MIT licensed. The projection contract, the GPU
 * picking pass and the altitude compression curve are theirs; the glint
 * fragment shader is simplified for this surface. Credit is retained here as
 * required by the MIT licence.
 *
 * ── Why markers used to land off the globe ────────────────────────────────
 * The renderer does NOT compute screen positions itself. MapLibre owns the
 * camera, the globe curvature and the mercator↔globe transition. The only
 * correct thing to do is feed its own prelude, `projectTileFor3D`, with the
 * three values it expects:
 *
 *   1. `a_pos.xy` — base Web Mercator coordinates in [0..1], produced by
 *      `MercatorCoordinate.fromLngLat(lngLat, 0)`. MapLibre hands custom
 *      layers `tileMercatorCoords = [0, 0, 1, 1]`, so [0..1] is the contract;
 *      feeding tile-local or screen coordinates puts points beside the globe.
 *   2. `a_pos.z`  — elevation in METRES (never kilometres, never Earth radii).
 *      The globe prelude lifts the sphere by `1 + z / 6371008.8`.
 *   3. The five projection uniforms, copied verbatim from
 *      `args.defaultProjectionData` every frame. They are never bound for a
 *      custom layer's own program by MapLibre; with zeroed uniforms the draw
 *      silently lands off-screen.
 *
 * The real SGP4 sub-satellite point is the input position. Only height is a
 * labelled display transform (`displayElevation`); no position is invented.
 * The longitude/latitude must already be DEGREES — `satellite.js` emits
 * radians — otherwise every satellite collapses onto a tiny patch of the
 * globe. That conversion belongs to the feed and is validated there.
 *
 * Programs are compiled per prelude (not just per variant name) and the
 * projection data used for a pick is discarded whenever the prelude changes,
 * so rotating, zooming and switching globe/mercator cannot leave a stale
 * matrix behind. All markers are one instanced draw call; 15,000 points cost
 * one buffer upload per refresh, not 15,000 React components or DOM nodes.
 */

import type { CustomLayerInterface, CustomRenderMethodInput, Map as MlMap } from "maplibre-gl";
import { MercatorCoordinate } from "maplibre-gl";

const KM_TO_M = 1000;

/**
 * Real altitude is compressed into the band the camera can actually show.
 * Values and rationale come from OSIRIS (MIT): below the floor a marker
 * z-fights the globe; at true scale GEO leaves the frustum. The sqrt curve
 * spreads the crowded LEO shell. This is a display transform, not a
 * measurement — the honest altitude (when the source publishes one) is shown
 * in the selection card / popup.
 */
export const FLOOR_KM = 620;
export const CEILING_KM = 2500;
const MIN_ALT_KM = 150;
const MAX_ALT_KM = 36000;

export function displayElevation(altKm: number, exaggeration = 1): number {
  if (!Number.isFinite(altKm) || altKm <= 0) return 0;
  const clamped = Math.min(Math.max(altKm, MIN_ALT_KM), MAX_ALT_KM);
  const t = (Math.sqrt(clamped) - Math.sqrt(MIN_ALT_KM)) /
    (Math.sqrt(MAX_ALT_KM) - Math.sqrt(MIN_ALT_KM));
  return (FLOOR_KM + (CEILING_KM - FLOOR_KM) * t) * exaggeration * KM_TO_M;
}

export interface SatPoint {
  /** Real SGP4 sub-satellite longitude, degrees. */
  lng: number;
  /** Real SGP4 sub-satellite latitude, degrees. */
  lat: number;
  /** Altitude in km (real when published, otherwise a labelled visual value). */
  altKm: number;
  /** Packed 0xRRGGBB — the consumer maps the six real TLE categories to colour. */
  color: number;
  /** Point size multiplier. */
  size: number;
}

type OrbitPoint = { lng: number; lat: number; altKm: number };

export interface SatelliteLayer extends CustomLayerInterface {
  setPoints(points: SatPoint[]): void;
  setExaggeration(value: number): void;
  /** Index into the last setPoints() array, or null when nothing is under (x, y). */
  pick(x: number, y: number): number | null;
  /** Real observed track of the selected object; null clears it. */
  setOrbit(segments: OrbitPoint[][] | null, color?: number): void;
  setSelected(index: number | null): void;
}

const VERT = `
in vec2 a_corner;
in vec3 a_pos;      // x, y = mercator [0..1]; z = display elevation (metres)
in vec3 a_color;
in float a_size;
uniform vec2 u_viewport;
uniform int u_selected;
out vec2 v_corner;
out vec3 v_color;
out float v_hot;
void main() {
  vec4 clip = projectTileFor3D(a_pos.xy, a_pos.z);
  float px = clamp(a_size * 260.0 / max(clip.w, 0.0001), 2.5, 16.0);
  v_hot = gl_InstanceID == u_selected ? 1.0 : 0.0;
  px += v_hot * 9.0;
  gl_Position = clip + vec4(a_corner * px / u_viewport * 2.0 * clip.w, 0.0, 0.0);
  v_corner = a_corner;
  v_color = a_color;
}`;

/* A small glint: bright core, soft halo and a faint rim. No time uniform is
   used, so the layer adds no continuous repaint loop to the globe. */
const FRAG = `
precision mediump float;
in vec2 v_corner;
in vec3 v_color;
in float v_hot;
out vec4 fragColor;
void main() {
  float r = length(v_corner);
  if (r > 1.0) discard;
  if (v_hot > 0.5) {
    float ring = smoothstep(0.55, 0.75, r) * smoothstep(1.0, 0.85, r);
    vec3 c = mix(v_color, vec3(1.0), 0.55);
    fragColor = vec4(c, max(ring, smoothstep(0.45, 0.0, r)) * 0.95);
    return;
  }
  float core = smoothstep(0.34, 0.0, r);
  float halo = smoothstep(1.0, 0.30, r) * 0.42;
  float rim = smoothstep(0.64, 0.54, r) * smoothstep(0.30, 0.44, r) * 0.55;
  vec3 c = mix(v_color, vec3(1.0), core * 0.85);
  fragColor = vec4(c, clamp(core + halo + rim, 0.0, 1.0));
}`;

const PICK_VERT = `
in vec2 a_corner;
in vec3 a_pos;
in float a_size;
uniform vec2 u_viewport;
flat out vec3 v_id;
out vec2 v_corner;
void main() {
  vec4 clip = projectTileFor3D(a_pos.xy, a_pos.z);
  float px = clamp(a_size * 260.0 / max(clip.w, 0.0001), 2.5, 16.0) + 4.0;
  gl_Position = clip + vec4(a_corner * px / u_viewport * 2.0 * clip.w, 0.0, 0.0);
  int id = gl_InstanceID + 1;
  v_id = vec3(float(id & 255), float((id >> 8) & 255), float((id >> 16) & 255)) / 255.0;
  v_corner = a_corner;
}`;

const PICK_FRAG = `
precision mediump float;
flat in vec3 v_id;
in vec2 v_corner;
out vec4 fragColor;
void main() {
  if (length(v_corner) > 1.0) discard;
  fragColor = vec4(v_id, 1.0);
}`;

const ORBIT_VERT = `
in vec3 a_pos;
void main() { gl_Position = projectTileFor3D(a_pos.xy, a_pos.z); }`;

const ORBIT_FRAG = `
precision mediump float;
uniform vec3 u_color;
out vec4 fragColor;
void main() { fragColor = vec4(u_color, 0.85); }`;

type ShaderInput = CustomRenderMethodInput["shaderData"];
type Projection = NonNullable<CustomRenderMethodInput["defaultProjectionData"]>;
type Kind = "marker" | "pick" | "orbit";

function compile(gl: WebGL2RenderingContext, type: number, src: string): WebGLShader {
  const sh = gl.createShader(type)!;
  gl.shaderSource(sh, src);
  gl.compileShader(sh);
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
    const log = gl.getShaderInfoLog(sh);
    gl.deleteShader(sh);
    throw new Error(`satellite shader: ${log ?? "compile failed"}`);
  }
  return sh;
}

/** Stable 32-bit hash so a full prelude can be used as a compact cache key. */
function preludeHash(src: string): string {
  let h = 2166136261;
  for (let i = 0; i < src.length; i++) {
    h ^= src.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

export function createSatelliteLayer(id: string): SatelliteLayer {
  let gl: WebGL2RenderingContext | null = null;
  let map: MlMap | null = null;
  let buffer: WebGLBuffer | null = null;
  let quad: WebGLBuffer | null = null;
  let activeShader: ShaderInput | null = null;
  let lastProjection: Projection | null = null;
  let activeKey = "";

  let pickProgram: WebGLProgram | null = null;
  let pickFbo: WebGLFramebuffer | null = null;
  let pickTex: WebGLTexture | null = null;
  let pickDepth: WebGLRenderbuffer | null = null;
  let pickSize = { w: 0, h: 0 };

  let orbitProgram: WebGLProgram | null = null;
  let orbitBuffers: { buf: WebGLBuffer; count: number }[] = [];
  let orbitSegments: OrbitPoint[][] | null = null;
  let orbitColor = 0x00e5ff;
  let orbitDirty = false;

  const programs = new Map<string, Map<Kind, WebGLProgram>>();
  let selected = -1;
  let vertices: Float32Array = new Float32Array(0);
  let count = 0;
  let exaggeration = 1;
  let points: SatPoint[] = [];
  let dirty = false;
  let failed = false;

  const link = (shader: ShaderInput, kind: Kind): WebGLProgram => {
    const vert = kind === "pick" ? PICK_VERT : kind === "orbit" ? ORBIT_VERT : VERT;
    const frag = kind === "pick" ? PICK_FRAG : kind === "orbit" ? ORBIT_FRAG : FRAG;
    const vs = compile(gl!, gl!.VERTEX_SHADER, `#version 300 es\n${shader.vertexShaderPrelude}\n${shader.define ?? ""}\n${vert}`);
    const fs = compile(gl!, gl!.FRAGMENT_SHADER, `#version 300 es\n${frag}`);
    const pr = gl!.createProgram()!;
    gl!.attachShader(pr, vs);
    gl!.attachShader(pr, fs);
    gl!.linkProgram(pr);
    gl!.deleteShader(vs);
    gl!.deleteShader(fs);
    if (!gl!.getProgramParameter(pr, gl!.LINK_STATUS)) {
      const log = gl!.getProgramInfoLog(pr);
      gl!.deleteProgram(pr);
      throw new Error(`satellite program: ${log ?? "link failed"}`);
    }
    return pr;
  };

  // MapLibre swaps the prelude with the projection (and again inside its
  // adaptive globe as zoom changes). A program linked against the wrong
  // prelude projects markers beside the globe, so key on the prelude itself.
  const getProgram = (shader: ShaderInput, kind: Kind): WebGLProgram => {
    const key = `${shader.variantName}\0${preludeHash(shader.vertexShaderPrelude)}\0${shader.define ?? ""}`;
    if (key !== activeKey) {
      // The camera matrices belonging to the old prelude must never be reused
      // for the new one — that is the stale-matrix failure after a toggle.
      lastProjection = null;
      activeKey = key;
    }
    let byKind = programs.get(key);
    if (!byKind) {
      byKind = new Map<Kind, WebGLProgram>();
      programs.set(key, byKind);
    }
    let program = byKind.get(kind);
    if (!program) {
      program = link(shader, kind);
      byKind.set(kind, program);
    }
    while (programs.size > 4) {
      const oldest = programs.keys().next().value!;
      programs.get(oldest)!.forEach((pr) => gl?.deleteProgram(pr));
      programs.delete(oldest);
    }
    return program;
  };

  const ensurePickTargets = (w: number, h: number) => {
    if (!gl || (pickSize.w === w && pickSize.h === h && pickFbo)) return;
    if (pickTex) gl.deleteTexture(pickTex);
    if (pickDepth) gl.deleteRenderbuffer(pickDepth);
    if (pickFbo) gl.deleteFramebuffer(pickFbo);
    pickTex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, pickTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    pickDepth = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, pickDepth);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
    pickFbo = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, pickFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pickTex, 0);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, pickDepth);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    pickSize = { w, h };
  };

  const bindAttributes = (pr: WebGLProgram) => {
    const cornerLoc = gl!.getAttribLocation(pr, "a_corner");
    gl!.bindBuffer(gl!.ARRAY_BUFFER, quad);
    gl!.enableVertexAttribArray(cornerLoc);
    gl!.vertexAttribPointer(cornerLoc, 2, gl!.FLOAT, false, 0, 0);
    gl!.vertexAttribDivisor(cornerLoc, 0);

    gl!.bindBuffer(gl!.ARRAY_BUFFER, buffer);
    const STRIDE = 7 * 4;
    for (const [name, size, offset] of [["a_pos", 3, 0], ["a_color", 3, 12], ["a_size", 1, 24]] as const) {
      const loc = gl!.getAttribLocation(pr, name);
      if (loc < 0) continue;
      gl!.enableVertexAttribArray(loc);
      gl!.vertexAttribPointer(loc, size, gl!.FLOAT, false, STRIDE, offset);
      gl!.vertexAttribDivisor(loc, 1);
    }
    return cornerLoc;
  };

  const clearDivisors = (pr: WebGLProgram, cornerLoc: number) => {
    gl!.vertexAttribDivisor(cornerLoc, 0);
    for (const n of ["a_pos", "a_color", "a_size"]) {
      const loc = gl!.getAttribLocation(pr, n);
      if (loc >= 0) gl!.vertexAttribDivisor(loc, 0);
    }
  };

  const setProjectionUniforms = (pr: WebGLProgram, proj: Projection) => {
    const u = (name: string) => gl!.getUniformLocation(pr, name);
    gl!.uniformMatrix4fv(u("u_projection_matrix"), false, proj.mainMatrix);
    gl!.uniform4f(u("u_projection_tile_mercator_coords"),
      proj.tileMercatorCoords[0], proj.tileMercatorCoords[1],
      proj.tileMercatorCoords[2], proj.tileMercatorCoords[3]);
    gl!.uniform4f(u("u_projection_clipping_plane"),
      proj.clippingPlane[0], proj.clippingPlane[1],
      proj.clippingPlane[2], proj.clippingPlane[3]);
    gl!.uniform1f(u("u_projection_transition"), proj.projectionTransition);
    gl!.uniformMatrix4fv(u("u_projection_fallback_matrix"), false, proj.fallbackMatrix);
  };

  /** One interleaved buffer, rebuilt only when the feed or exaggeration changes. */
  const packVertices = (): Float32Array => {
    const STRIDE = 7;
    const out = new Float32Array(points.length * STRIDE);
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      // Degrees in, base-mercator [0..1] out — the custom-layer contract.
      const m = MercatorCoordinate.fromLngLat({ lng: p.lng, lat: p.lat }, 0);
      const o = i * STRIDE;
      out[o] = m.x;
      out[o + 1] = m.y;
      out[o + 2] = displayElevation(p.altKm, exaggeration);
      out[o + 3] = ((p.color >> 16) & 0xff) / 255;
      out[o + 4] = ((p.color >> 8) & 0xff) / 255;
      out[o + 5] = (p.color & 0xff) / 255;
      out[o + 6] = p.size;
    }
    return out;
  };

  const packOrbit = (seg: OrbitPoint[]): Float32Array => {
    const out = new Float32Array(seg.length * 3);
    for (let i = 0; i < seg.length; i++) {
      const m = MercatorCoordinate.fromLngLat({ lng: seg[i].lng, lat: seg[i].lat }, 0);
      out[i * 3] = m.x;
      out[i * 3 + 1] = m.y;
      out[i * 3 + 2] = displayElevation(seg[i].altKm, exaggeration);
    }
    return out;
  };

  const release = () => {
    if (gl) {
      programs.forEach((byKind) => byKind.forEach((pr) => gl!.deleteProgram(pr)));
      if (buffer) gl.deleteBuffer(buffer);
      if (quad) gl.deleteBuffer(quad);
      if (pickTex) gl.deleteTexture(pickTex);
      if (pickDepth) gl.deleteRenderbuffer(pickDepth);
      if (pickFbo) gl.deleteFramebuffer(pickFbo);
      for (const o of orbitBuffers) gl.deleteBuffer(o.buf);
    }
    programs.clear();
    buffer = null;
    quad = null;
    activeShader = null;
    lastProjection = null;
    activeKey = "";
    pickProgram = null;
    pickTex = null;
    pickDepth = null;
    pickFbo = null;
    pickSize = { w: 0, h: 0 };
    orbitProgram = null;
    orbitBuffers = [];
    orbitSegments = null;
    gl = null;
    map = null;
    failed = false;
    count = 0;
  };

  return {
    id,
    type: "custom",
    // Depth-tested against the globe: a satellite behind the Earth is occluded.
    renderingMode: "3d",

    onAdd(m: MlMap, context: WebGL2RenderingContext) {
      map = m;
      gl = context;
      buffer = gl.createBuffer();
      quad = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, quad);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
        -1, -1, 1, -1, -1, 1,
        -1, 1, 1, -1, 1, 1,
      ]), gl.STATIC_DRAW);
      dirty = true;
    },

    onRemove() {
      release();
    },

    setPoints(next: SatPoint[]) {
      points = next;
      dirty = true;
      map?.triggerRepaint();
    },

    setExaggeration(value: number) {
      exaggeration = value;
      dirty = true;
      orbitDirty = true;
      map?.triggerRepaint();
    },

    setSelected(index: number | null) {
      selected = index ?? -1;
      map?.triggerRepaint();
    },

    setOrbit(segments, color) {
      orbitSegments = segments;
      if (color !== undefined) orbitColor = color;
      orbitDirty = true;
      map?.triggerRepaint();
    },

    /** Colour-buffer pick using the same projection maths as the visible pass. */
    pick(x: number, y: number): number | null {
      if (!gl || !activeShader || !buffer || !lastProjection || count === 0 || failed) return null;
      // Capture it before compiling: getProgram deliberately drops the cached
      // matrix when the prelude changes, but a pick must use the camera that
      // drew the last frame.
      const proj = lastProjection;
      try {
        pickProgram = getProgram(activeShader, "pick");
      } catch {
        return null;
      }
      const w = gl.drawingBufferWidth;
      const h = gl.drawingBufferHeight;
      ensurePickTargets(w, h);
      if (!pickFbo) return null;

      const ratio = w / (gl.canvas as HTMLCanvasElement).clientWidth;
      const px = Math.round(x * ratio);
      const py = Math.round(h - y * ratio); // GL origin is bottom-left

      const prevFbo = gl.getParameter(gl.FRAMEBUFFER_BINDING);
      gl.bindFramebuffer(gl.FRAMEBUFFER, pickFbo);
      gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.disable(gl.BLEND);
      gl.disable(gl.DEPTH_TEST);
      gl.useProgram(pickProgram);
      setProjectionUniforms(pickProgram, proj);
      gl.uniform2f(gl.getUniformLocation(pickProgram, "u_viewport"), w, h);
      const cornerLoc = bindAttributes(pickProgram);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, count);
      clearDivisors(pickProgram, cornerLoc);

      const R = 7;
      const x0 = Math.max(0, px - R);
      const y0 = Math.max(0, py - R);
      const bw = Math.min(w - x0, R * 2 + 1);
      const bh = Math.min(h - y0, R * 2 + 1);
      let best: number | null = null;
      if (bw > 0 && bh > 0) {
        const buf = new Uint8Array(bw * bh * 4);
        gl.readPixels(x0, y0, bw, bh, gl.RGBA, gl.UNSIGNED_BYTE, buf);
        let bestDist = Infinity;
        for (let iy = 0; iy < bh; iy++) {
          for (let ix = 0; ix < bw; ix++) {
            const o = (iy * bw + ix) * 4;
            const instance = buf[o] | (buf[o + 1] << 8) | (buf[o + 2] << 16);
            if (instance === 0) continue;
            const dx = x0 + ix - px;
            const dy = y0 + iy - py;
            const dist = dx * dx + dy * dy;
            if (dist < bestDist) {
              bestDist = dist;
              best = instance - 1;
            }
          }
        }
      }

      gl.bindFramebuffer(gl.FRAMEBUFFER, prevFbo);
      gl.viewport(0, 0, w, h);
      gl.enable(gl.BLEND);
      gl.enable(gl.DEPTH_TEST);
      return best !== null && best >= 0 && best < count ? best : null;
    },

    render(_context, args: CustomRenderMethodInput) {
      if (!gl || !buffer || failed) return;
      if (!points.length) {
        count = 0;
        lastProjection = null;
        return;
      }
      const shader = args?.shaderData;
      if (!shader?.vertexShaderPrelude) return;

      let program: WebGLProgram;
      try {
        program = getProgram(shader, "marker");
        orbitProgram = orbitSegments?.length ? getProgram(shader, "orbit") : null;
        activeShader = shader;
      } catch {
        // Without MapLibre's prelude this layer must degrade silently: the
        // circle fallback in the HUD still lists the layer and its feed state.
        failed = true;
        return;
      }

      // MapLibre does not bind the prelude's uniforms for a custom program.
      // Without fresh values projectTileFor3D reads zeroes and every point
      // lands off the globe. Skip the frame rather than draw with stale data.
      const proj = args.defaultProjectionData;
      if (!proj) return;
      lastProjection = proj;

      if (dirty) {
        vertices = packVertices();
        count = points.length;
        gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
        gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.DYNAMIC_DRAW);
        dirty = false;
      }
      if (!count) return;

      gl.useProgram(program);
      setProjectionUniforms(program, proj);

      // The track first, so the marker draws over its own line.
      if (orbitDirty && orbitProgram) {
        for (const o of orbitBuffers) gl.deleteBuffer(o.buf);
        orbitBuffers = (orbitSegments ?? []).filter((seg) => seg.length > 1).map((seg) => {
          const data = packOrbit(seg);
          const buf = gl!.createBuffer()!;
          gl!.bindBuffer(gl!.ARRAY_BUFFER, buf);
          gl!.bufferData(gl!.ARRAY_BUFFER, data, gl!.STATIC_DRAW);
          return { buf, count: seg.length };
        });
        orbitDirty = false;
      }
      if (orbitProgram && orbitBuffers.length) {
        gl.useProgram(orbitProgram);
        setProjectionUniforms(orbitProgram, proj);
        gl.uniform3f(gl.getUniformLocation(orbitProgram, "u_color"),
          ((orbitColor >> 16) & 0xff) / 255, ((orbitColor >> 8) & 0xff) / 255, (orbitColor & 0xff) / 255);
        const loc = gl.getAttribLocation(orbitProgram, "a_pos");
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
        gl.depthMask(false);
        for (const o of orbitBuffers) {
          gl.bindBuffer(gl.ARRAY_BUFFER, o.buf);
          gl.enableVertexAttribArray(loc);
          gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
          gl.vertexAttribDivisor(loc, 0);
          gl.drawArrays(gl.LINE_STRIP, 0, o.count);
        }
        gl.depthMask(true);
        gl.useProgram(program);
        setProjectionUniforms(program, proj);
      }

      const cornerLoc = bindAttributes(program);
      gl.uniform2f(gl.getUniformLocation(program, "u_viewport"), gl.drawingBufferWidth, gl.drawingBufferHeight);
      gl.uniform1i(gl.getUniformLocation(program, "u_selected"), selected);

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      // Depth-tested against the globe, but not depth-writing: satellites do
      // not occlude each other into a solid shell.
      gl.depthMask(false);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 6, count);
      gl.depthMask(true);
      clearDivisors(program, cornerLoc);
    },
  };
}
