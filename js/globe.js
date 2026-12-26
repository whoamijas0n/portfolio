/**
 * Interactive 3D Network Globe — Obsidian Dossier (WebGL2 + GLSL Shaders)
 * Zero-dependency GPU-accelerated planetary renderer inspired by United Carriers:
 * - High-precision 360x180 verified RLE continental + coastline landmask (~8,200 GPU land points)
 * - Dual-tone Fresnel atmospheric scattering (oxblood-crimson + cool slate-steel counter-rim)
 * - Shaded matte obsidian core with analytical fwidth() graticule and tilted 3D orbital rings
 * - 14 elevated 3D geodesic arcs anchored in Usulután, El Salvador (13.34°N, 88.44°W) with smooth GPU packet trails
 * - Synchronized HiDPI 2D telemetry overlay, spring cursor parallax, inertial drag, and interactive node focus
 * - Strict performance & accessibility discipline: IntersectionObserver + visibilitychange pause,
 *   prefers-reduced-motion compliance, and automatic Canvas 2D fallback.
 */
(() => {
  'use strict';

  const DEG2RAD = Math.PI / 180;
  const RAD2DEG = 180 / Math.PI;
  const MASK_W = 360;
  const MASK_H = 180;

  // Verified 360x180 equirectangular land mask (base-36 RLE, alternating ocean/land starting with ocean)
  const WORLD_MASK_RLE =
    '20u,9,i,s,8a,k,6,16,81,k,7,1b,7z,h,6,1d,80,f,6,1e,82,b,7,1f,8l,1e,38,a,57,1b,32,j,57,17,2y,r,57,13,2u,13,' +
    '3f,b,n,6,i,12,2j,1z,2t,d,k,c,f,10,2f,2a,1h,7,y,f,k,e,d,y,1a,4,z,2k,16,12,b,8,o,f,c,u,18,f,q,2t,z,1d,c,b,b,' +
    'g,b,o,1b,l,h,35,q,27,7,h,9,l,1c,o,9,3i,j,29,7,h,8,k,1b,4m,d,2b,7,f,a,h,d,9,q,4m,e,2b,8,e,a,g,d,9,q,b,1,49,' +
    'h,28,d,a,b,e,1c,c,1,48,k,24,k,4,d,d,1b,d,1,48,l,21,i,5,i,a,1b,e,3,45,o,1z,h,a,f,9,1c,d,4,44,q,e,a,1a,h,c,' +
    '1y,d,6,3u,10,a,e,18,g,e,1n,2,9,3,2,6,7,3a,h,3,11,7,i,16,g,f,1l,4,e,5,7,39,h,4,10,5,m,17,e,h,1j,4,a,2,2,4,' +
    '6,3a,h,5,z,2,s,19,a,i,1j,3,a,2,a,3b,h,5,1v,1b,6,k,1e,3,2,3,9,3m,i,4,1x,1c,4,l,1c,4,3,4,6,3o,3,1,d,3,1z,1d,' +
    '1,n,1b,4,2,6,2,3s,2,1,d,2,21,22,1f,5,2,3u,1,1,d,1,24,21,1d,2,4,3w,1,1,2j,1p,6,6,1f,3y,2,1,2k,1n,7,6,1d,40,' +
    '2,1,2k,1o,6,6,1d,40,2,1,2k,1r,1o,3x,3,1,2k,1s,1n,w,6,b,5,2e,2p,1l,2,3,1p,e,3,e,9,9,6,2b,5,3,2j,1k,1v,8,5,' +
    '2,4,c,c,6,6,2a,6,4,2i,1j,1p,c,9,2,4,a,d,7,6,25,9,4,2j,1i,1q,b,b,3,3,9,3,h,6,24,2y,1f,1s,9,8,2,4,4,1,7,1,m,' +
    '5,1u,1,8,b,1,2n,1e,1t,9,8,2,5,3,2,3,3,n,4,1u,2,2,2,4,b,2,2n,1c,1u,9,f,2,4,2,4,m,4,1u,6,4,a,3,2o,1b,1u,7,f,' +
    '2,6,2,4,m,4,1x,4,3,9,3,2p,1b,1x,2,6,9,j,4,2,2e,4,3,6,6,2q,19,1y,2,3,c,p,2d,5,3,4,7,2r,18,1y,i,o,2d,c,6,2v,' +
    '15,1y,k,n,2e,3e,12,1z,m,l,2e,9,1,34,11,1z,y,9,2g,8,1,35,z,1z,3o,3e,2,1,q,3,3,1y,18,2,d,3,1z,3f,2,1,h,c,2,' +
    '1x,19,2,e,4,1x,3f,2,1,g,e,1,1w,1b,2,d,6,1u,3h,2,1,e,f,2,1v,1b,2,e,6,1s,3j,2,1,d,g,1,1u,1d,2,e,4,2,2,1p,3k,' +
    '1,2,c,2a,1f,1,f,1,5,a,1e,3,1,3j,1,2,b,2a,1f,2,l,a,1b,4,2,3n,a,e,4,1r,1h,1,m,a,18,6,1,3p,9,h,3,1o,1i,2,k,c,' +
    'h,2,j,42,8,7,3,a,2,1m,1i,2,j,e,f,5,f,45,8,5,3,g,1,1j,1i,2,h,f,d,8,e,2,2,42,9,2,4,d,7,1g,1i,2,g,h,b,9,e,2,' +
    '2,44,d,1z,1k,2,e,i,b,a,d,d,3,3v,a,1z,1l,1,d,k,9,b,e,c,3,3z,9,1w,1m,1,9,n,8,f,b,c,3,40,a,1u,1m,1,7,p,7,g,c,' +
    'b,3,44,6,1u,1n,1,4,s,6,h,b,4j,5,1v,1n,w,5,i,2,1,8,4k,4,a,4,1i,1u,o,4,j,2,2,6,4m,3,8,b,1d,1u,p,3,j,2,3,4,' +
    '4p,2,5,g,1b,1s,r,1,k,2,4,1,k,1,48,3,1,i,1b,1r,r,1,2,1,h,3,m,3,4c,j,1b,1q,u,2,h,2,l,4,4c,l,1a,1o,w,1,h,3,e,' +
    '1,6,3,4c,o,18,8,6,18,1g,2,d,3,4k,p,1n,15,1d,1,3,2,c,5,4j,q,1p,11,1e,3,2,2,a,5,4j,s,1o,10,1g,3,2,1,8,7,4i,' +
    'u,1n,z,1i,4,7,9,4i,v,1m,y,1j,5,6,8,4,3,4c,w,1l,x,1l,5,5,8,3,4,4c,y,1j,w,1n,4,6,7,2,4,8,1,44,11,1h,v,1o,4,' +
    '5,6,3,3,9,4,40,17,1c,v,1p,4,d,3,b,9,3t,18,1c,t,1r,3,d,3,c,a,3r,19,1c,s,1t,1,t,a,3r,19,1b,s,1t,4,r,b,3p,19,' +
    '1b,s,1v,6,o,b,3p,18,1b,s,21,1,s,7,3o,18,1c,r,2z,3,3o,16,1d,r,6q,15,1e,r,2u,1,3w,13,1f,r,2j,5,6,2,3w,12,1f,' +
    'r,8,2,28,6,6,2,3x,11,1e,s,7,3,23,b,5,4,3x,z,1f,s,7,3,22,c,5,4,3y,y,1f,q,8,4,21,f,3,5,3y,x,1f,p,8,5,20,p,' +
    '3y,w,1g,n,9,4,20,q,3y,v,1h,m,9,5,1y,t,3x,v,1h,m,9,5,1w,w,3w,u,1j,l,9,4,1v,y,3w,u,1j,l,9,4,1t,11,3v,q,1o,k,' +
    '9,4,1t,12,3u,p,1p,j,a,3,1u,12,3u,n,1r,i,28,13,3t,n,1s,g,2a,13,3s,m,1t,g,2a,13,3s,m,1t,f,2b,13,3s,m,1u,e,' +
    '2c,12,3s,l,1v,d,2d,12,3s,k,1w,c,2e,12,3r,k,1y,a,2f,e,3,k,3s,j,1z,8,2h,a,8,j,3s,g,23,3,2m,4,f,g,3s,g,5f,d,' +
    'm,1,35,g,5g,b,o,2,33,g,5h,a,o,4,31,d,5n,4,r,4,31,a,6l,3,32,9,6n,2,32,8,5u,3,o,2,34,9,5u,3,n,2,35,9,6i,4,' +
    '35,9,6h,4,35,a,6g,4,36,a,6h,1,38,9,9r,8,9s,8,9t,6,9u,5,9v,5,9w,5,9w,5,9wv';

  // Global telecommunications & IXP topology nodes
  const NODES = {
    SV:  { id: 'SV',  name: 'SV Usulután',    detail: '13.3°N 88.4°W', lat:  13.34, lon:  -88.44, primary: true, selectable: true },
    MEX: { id: 'MEX', name: 'MEX KIO-IX',     detail: '19.4°N 99.1°W', lat:  19.43, lon:  -99.13 },
    MIA: { id: 'MIA', name: 'MIA Americas',   detail: '25.8°N 80.2°W', lat:  25.76, lon:  -80.19, selectable: true },
    IAD: { id: 'IAD', name: 'IAD US-East',    detail: '39.0°N 77.5°W', lat:  39.04, lon:  -77.48, selectable: true },
    LAX: { id: 'LAX', name: 'LAX CoreSite',   detail: '34.1°N 118.2°W', lat: 34.05, lon: -118.24 },
    BOG: { id: 'BOG', name: 'BOG NAP-CO',     detail: '4.7°N 74.1°W',  lat:   4.71, lon:  -74.07 },
    GRU: { id: 'GRU', name: 'GRU IX.br',      detail: '23.6°S 46.6°W', lat: -23.55, lon:  -46.63 },
    MAD: { id: 'MAD', name: 'MAD ESPANIX',    detail: '40.4°N 3.7°W',  lat:  40.42, lon:   -3.70 },
    LON: { id: 'LON', name: 'LON LINX',       detail: '51.5°N 0.1°W',  lat:  51.51, lon:   -0.13 },
    FRA: { id: 'FRA', name: 'FRA DE-CIX',     detail: '50.1°N 8.7°E',  lat:  50.11, lon:    8.68, selectable: true },
    JNB: { id: 'JNB', name: 'JNB NAPAfrica',  detail: '26.2°S 28.1°E', lat: -26.20, lon:   28.05 },
    SIN: { id: 'SIN', name: 'SIN SGIX',       detail: '1.4°N 103.8°E', lat:   1.35, lon:  103.82, selectable: true },
    NRT: { id: 'NRT', name: 'NRT JPIX',       detail: '35.7°N 139.7°E', lat: 35.68, lon:  139.69, selectable: true },
    SYD: { id: 'SYD', name: 'SYD Equinix',    detail: '33.9°S 151.2°E', lat: -33.87, lon: 151.21 },
  };

  // 14 elevated 3D geodesic routes (7 anchored in SV + 7 global transit backbones)
  const ARC_PAIRS = [
    ['SV', 'MEX'],
    ['SV', 'MIA'],
    ['SV', 'IAD'],
    ['SV', 'LAX'],
    ['SV', 'BOG'],
    ['SV', 'GRU'],
    ['SV', 'MAD'],
    ['MIA', 'IAD'],
    ['IAD', 'LON'],
    ['LON', 'FRA'],
    ['MAD', 'JNB'],
    ['FRA', 'SIN'],
    ['SIN', 'NRT'],
    ['SIN', 'SYD'],
    ['LAX', 'NRT'],
  ];

  function latLonToVec3(latDeg, lonDeg) {
    const lat = latDeg * DEG2RAD;
    const lon = lonDeg * DEG2RAD;
    const cosLat = Math.cos(lat);
    return [cosLat * Math.sin(lon), Math.sin(lat), cosLat * Math.cos(lon)];
  }

  function decodeWorldMask() {
    const grid = new Uint8Array(MASK_W * MASK_H);
    const tokens = WORLD_MASK_RLE.split(',');
    let offset = 0;
    let val = 0;
    for (let i = 0; i < tokens.length; i++) {
      const count = parseInt(tokens[i], 36);
      if (val === 1) {
        grid.fill(1, offset, offset + count);
      }
      offset += count;
      val ^= 1;
    }

    // Mark coastline cells as value 2 (land adjacent to ocean)
    const enriched = new Uint8Array(grid.length);
    for (let r = 0; r < MASK_H; r++) {
      const rowOff = r * MASK_W;
      for (let c = 0; c < MASK_W; c++) {
        if (grid[rowOff + c] === 0) continue;
        const up = r > 0 ? grid[(r - 1) * MASK_W + c] : 1;
        const dn = r < MASK_H - 1 ? grid[(r + 1) * MASK_W + c] : 1;
        const lf = grid[rowOff + ((c - 1 + MASK_W) % MASK_W)];
        const rt = grid[rowOff + ((c + 1) % MASK_W)];
        enriched[rowOff + c] = up === 0 || dn === 0 || lf === 0 || rt === 0 ? 2 : 1;
      }
    }
    return enriched;
  }

  function buildLandPointCloud(mask, totalSamples) {
    const golden = Math.PI * (3 - Math.sqrt(5));
    const data = [];
    for (let i = 0; i < totalSamples; i++) {
      const y = 1 - (i / (totalSamples - 1)) * 2;
      const lat = Math.asin(y) * RAD2DEG;
      if (lat < -58 || lat > 84) continue;
      const lon = (((golden * i * RAD2DEG + 180) % 360) + 360) % 360 - 180;
      const row = Math.min(MASK_H - 1, Math.max(0, Math.floor(90 - lat)));
      const col = Math.min(MASK_W - 1, Math.max(0, Math.floor(lon + 180)));
      const cell = mask[row * MASK_W + col];
      if (cell > 0) {
        const v = latLonToVec3(lat, lon);
        const seed = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1;
        // [x, y, z, isCoast, seed]
        data.push(v[0], v[1], v[2], cell === 2 ? 1.0 : 0.0, seed);
      }
    }
    return new Float32Array(data);
  }

  function buildSphereMesh(latSegs, lonSegs, radius) {
    const positions = [];
    const indices = [];
    for (let y = 0; y <= latSegs; y++) {
      const v = y / latSegs;
      const phi = v * Math.PI;
      const sinPhi = Math.sin(phi);
      const cosPhi = Math.cos(phi);
      for (let x = 0; x <= lonSegs; x++) {
        const u = x / lonSegs;
        const theta = u * Math.PI * 2;
        const px = sinPhi * Math.sin(theta) * radius;
        const py = cosPhi * radius;
        const pz = sinPhi * Math.cos(theta) * radius;
        positions.push(px, py, pz);
      }
    }
    for (let y = 0; y < latSegs; y++) {
      for (let x = 0; x < lonSegs; x++) {
        const a = y * (lonSegs + 1) + x;
        const b = a + lonSegs + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    return {
      positions: new Float32Array(positions),
      indices: new Uint16Array(indices),
    };
  }

  function buildOrbitalRing(radius, tiltXDeg, tiltZDeg, segments) {
    const verts = [];
    const tx = tiltXDeg * DEG2RAD;
    const tz = tiltZDeg * DEG2RAD;
    const cx = Math.cos(tx), sx = Math.sin(tx);
    const cz = Math.cos(tz), sz = Math.sin(tz);
    for (let i = 0; i <= segments; i++) {
      const a = (i / segments) * Math.PI * 2;
      let x = Math.cos(a) * radius;
      let y = 0;
      let z = Math.sin(a) * radius;
      // Rotate X then Z
      const y1 = y * cx - z * sx;
      const z1 = y * sx + z * cx;
      const x2 = x * cz - y1 * sz;
      const y2 = x * sz + y1 * cz;
      verts.push(x2, y2, z1, i / segments);
    }
    return new Float32Array(verts);
  }

  function buildArcGeometry() {
    const steps = 54;
    const arcs = [];

    ARC_PAIRS.forEach(([fromId, toId], idx) => {
      const from = NODES[fromId];
      const to = NODES[toId];
      const start = latLonToVec3(from.lat, from.lon);
      const end = latLonToVec3(to.lat, to.lon);
      const dot = Math.max(-1, Math.min(1, start[0] * end[0] + start[1] * end[1] + start[2] * end[2]));
      const omega = Math.acos(dot);
      const sinOmega = Math.sin(omega) || 1;
      const maxLift = 0.065 + Math.min(0.24, (omega / Math.PI) * 0.29);

      const verts = [];
      const samples = [];
      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const a = Math.sin((1 - t) * omega) / sinOmega;
        const b = Math.sin(t * omega) / sinOmega;
        const lift = 1.006 + Math.sin(t * Math.PI) * maxLift;
        const vx = (a * start[0] + b * end[0]) * lift;
        const vy = (a * start[1] + b * end[1]) * lift;
        const vz = (a * start[2] + b * end[2]) * lift;
        verts.push(vx, vy, vz, t);
        samples.push([vx, vy, vz]);
      }

      arcs.push({
        fromId,
        toId,
        isPrimary: fromId === 'SV' || toId === 'SV',
        speed: 0.16 + (idx % 5) * 0.03,
        phase: (idx * 0.19) % 1,
        verts: new Float32Array(verts),
        samples,
        vertexCount: steps + 1,
      });
    });

    return arcs;
  }

  function buildSpaceDust(count) {
    const pts = [];
    for (let i = 0; i < count; i++) {
      // Deterministic Halton-like spread across NDC space
      const x = (((Math.sin(i * 91.3458) * 47453.5453) % 1 + 1) % 1) * 2 - 1;
      const y = (((Math.sin(i * 37.719) * 28461.127) % 1 + 1) % 1) * 2 - 1;
      const depth = (((Math.sin(i * 15.173) * 19384.213) % 1 + 1) % 1);
      const warm = i % 7 === 0 ? 1.0 : 0.0;
      pts.push(x, y, depth, warm);
    }
    return new Float32Array(pts);
  }

  function shortestAngleDelta(current, target) {
    let diff = (target - current) % (Math.PI * 2);
    if (diff > Math.PI) diff -= Math.PI * 2;
    if (diff < -Math.PI) diff += Math.PI * 2;
    return diff;
  }

  /* ── WebGL2 Shader Helpers ────────────────────────────────────────────── */
  function compileShader(gl, type, source) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  function createProgram(gl, vsSource, fsSource) {
    const vs = compileShader(gl, gl.VERTEX_SHADER, vsSource);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSource);
    if (!vs || !fs) return null;
    const prog = gl.createProgram();
    if (!prog) return null;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      gl.deleteProgram(prog);
      return null;
    }
    return prog;
  }

  const GLSL_COMMON_PROJ = `
    uniform vec2 uResolution;
    uniform vec2 uCenter;
    uniform float uRadius;
    uniform float uCamZ;
    uniform float uFocal;
    uniform vec2 uRot;

    vec3 rotateGlobe(vec3 p) {
      float cy = cos(uRot.x);
      float sy = sin(uRot.x);
      vec3 p1 = vec3(p.x * cy + p.z * sy, p.y, -p.x * sy + p.z * cy);

      float cx = cos(uRot.y);
      float sx = sin(uRot.y);
      return vec3(p1.x, p1.y * cx - p1.z * sx, p1.y * sx + p1.z * cx);
    }

    vec4 projectGlobe(vec3 vp) {
      float inv = uFocal / max(0.35, uCamZ - vp.z);
      float sx = uCenter.x + vp.x * inv * uRadius;
      float sy = uCenter.y - vp.y * inv * uRadius;
      float ndcX = (sx / uResolution.x) * 2.0 - 1.0;
      float ndcY = 1.0 - (sy / uResolution.y) * 2.0;
      float ndcZ = ((uCamZ - vp.z) - 0.5) / 6.5 * 2.0 - 1.0;
      return vec4(ndcX, ndcY, ndcZ, 1.0);
    }
  `;

  // 1. Background Atmosphere + Dithering Quad Shader (eliminates 8-bit dark banding cleanly on GPU)
  const BG_VS = `#version 300 es
    precision highp float;
    in vec2 aPos;
    out vec2 vUv;
    void main() {
      vUv = aPos * 0.5 + 0.5;
      gl_Position = vec4(aPos, 0.999, 1.0);
    }
  `;

  const BG_FS = `#version 300 es
    precision highp float;
    in vec2 vUv;
    uniform vec2 uResolution;
    uniform vec2 uCenter;
    uniform float uRadius;
    out vec4 outColor;

    float hash12(vec2 p) {
      vec3 p3 = fract(vec3(p.xyx) * 0.1031);
      p3 += dot(p3, p3.yzx + 33.33);
      return fract((p3.x + p3.y) * p3.z);
    }

    void main() {
      vec2 frag = vec2(vUv.x * uResolution.x, (1.0 - vUv.y) * uResolution.y);
      vec2 d = (frag - uCenter) / max(1.0, uRadius);
      float dist = length(d);

      // Warm oxblood-crimson planetary corona weighted toward lower-left horizon
      float warmBias = smoothstep(0.65, -0.75, d.x * 0.72 - d.y * 0.45);
      float corona = exp(-max(0.0, dist - 0.88) * 2.4) * smoothstep(2.25, 0.72, dist);
      vec3 warmCol = vec3(0.82, 0.22, 0.17) * corona * (0.20 + 0.24 * warmBias);

      // Cool slate-steel counter-horizon weighted toward upper-right rim
      float coolBias = smoothstep(-0.35, 0.85, d.x * 0.65 - d.y * 0.75);
      float coolHalo = exp(-max(0.0, dist - 0.90) * 1.95) * smoothstep(2.40, 0.78, dist);
      vec3 coolCol = vec3(0.28, 0.40, 0.58) * coolHalo * (0.14 + 0.26 * coolBias);

      // Triangular dithering (1 LSB) to eliminate dark-surface gradient banding
      float n1 = hash12(gl_FragCoord.xy);
      float n2 = hash12(gl_FragCoord.xy + 19.37);
      float dither = (n1 - n2) / 255.0;

      vec3 col = warmCol + coolCol + dither;
      float alpha = clamp(max(col.r, max(col.g, col.b)) * 1.4, 0.0, 0.9);
      outColor = vec4(col, alpha);
    }
  `;

  // 2. Distant Spatial Reference Field
  const DUST_VS = `#version 300 es
    precision highp float;
    in vec4 aDust;
    uniform vec2 uParallax;
    uniform float uDpr;
    uniform float uTime;
    out float vAlpha;
    out float vWarm;

    void main() {
      float depth = 0.25 + aDust.z * 0.75;
      vec2 pos = aDust.xy + uParallax * depth * 0.032;
      gl_Position = vec4(pos, 0.99, 1.0);
      gl_PointSize = (1.1 + aDust.z * 1.45) * uDpr;
      float twinkle = 0.8 + 0.2 * sin(uTime * 0.9 + aDust.z * 31.4);
      vAlpha = (0.045 + aDust.z * 0.13) * twinkle;
      vWarm = aDust.w;
    }
  `;

  const DUST_FS = `#version 300 es
    precision highp float;
    in float vAlpha;
    in float vWarm;
    out vec4 outColor;
    void main() {
      float d = length(gl_PointCoord - 0.5);
      float m = smoothstep(0.5, 0.15, d);
      vec3 c = mix(vec3(0.84, 0.85, 0.88), vec3(0.88, 0.42, 0.38), vWarm * 0.55);
      outColor = vec4(c, m * vAlpha);
    }
  `;

  // 3. Matte Obsidian Core Sphere + Analytical fwidth() Graticule + Inner Fresnel Rim
  const SPHERE_VS = `#version 300 es
    precision highp float;
    in vec3 aPos;
    ${GLSL_COMMON_PROJ}
    out vec3 vLocal;
    out vec3 vViewPos;
    out vec3 vNormal;
    void main() {
      vLocal = normalize(aPos);
      vec3 vp = rotateGlobe(aPos);
      vViewPos = vp;
      vNormal = normalize(vp);
      gl_Position = projectGlobe(vp);
    }
  `;

  const SPHERE_FS = `#version 300 es
    precision highp float;
    in vec3 vLocal;
    in vec3 vViewPos;
    in vec3 vNormal;
    uniform float uCamZ;
    out vec4 outColor;

    void main() {
      vec3 N = normalize(vNormal);
      vec3 V = normalize(vec3(0.0, 0.0, uCamZ) - vViewPos);
      float NdotV = max(dot(N, V), 0.0);

      // Directional studio lighting: warm-neutral front-left key + cool back-right rim
      vec3 keyDir = normalize(vec3(-0.56, 0.40, 0.72));
      vec3 rimDir = normalize(vec3(0.76, 0.52, -0.18));
      float key = max(dot(N, keyDir), 0.0);
      float rim = max(dot(N, rimDir), 0.0);

      vec3 shadowCol = vec3(0.042, 0.044, 0.058);
      vec3 midCol    = vec3(0.122, 0.128, 0.160);
      vec3 base = mix(shadowCol, midCol, pow(key, 0.78));

      // Subtle cool slate limb bounce on upper-right hemisphere
      base += vec3(0.095, 0.135, 0.20) * pow(rim, 2.0) * (1.0 - NdotV * 0.6);

      // Analytical lat/lon graticule every 15 degrees with derivative anti-aliasing
      vec3 lp = normalize(vLocal);
      float latDeg = asin(clamp(lp.y, -1.0, 1.0)) * 57.2957795;
      float lonDeg = atan(lp.x, lp.z) * 57.2957795;

      float latStep = latDeg / 15.0;
      float lonStep = lonDeg / 15.0;
      float latDist = abs(fract(latStep + 0.5) - 0.5) / max(fwidth(latStep), 0.001);
      float lonDist = abs(fract(lonStep + 0.5) - 0.5) / max(fwidth(lonStep), 0.001);
      float poleFade = smoothstep(82.0, 62.0, abs(latDeg));
      float gridLine = max(1.0 - smoothstep(0.0, 1.35, latDist), (1.0 - smoothstep(0.0, 1.35, lonDist)) * poleFade);
      float eqBoost = 1.0 - smoothstep(0.0, 1.5, abs(latDeg) / max(fwidth(latDeg), 0.08));
      base += vec3(0.95, 0.93, 0.91) * (gridLine * 0.068 + eqBoost * 0.055) * smoothstep(0.05, 0.55, NdotV);

      // Crisp Fresnel atmospheric horizon sheen (United Carriers signature rim)
      float fresnel = pow(1.0 - NdotV, 3.1);
      float warmSide = smoothstep(0.45, -0.65, N.x * 0.78 - N.y * 0.35);
      vec3 fresnelWarm = vec3(0.88, 0.28, 0.22) * fresnel * (0.40 + 0.58 * warmSide);
      vec3 fresnelCool = vec3(0.44, 0.58, 0.80) * fresnel * (0.38 * (1.0 - warmSide));
      vec3 fresnelIvory = vec3(0.96, 0.94, 0.92) * pow(1.0 - NdotV, 5.5) * 0.52;

      vec3 finalCol = base + fresnelWarm + fresnelCool + fresnelIvory;
      outColor = vec4(finalCol, 1.0);
    }
  `;

  // 4. Outer Volumetric Atmosphere Rim Shell (back-face rendered, additive)
  const ATMO_VS = `#version 300 es
    precision highp float;
    in vec3 aPos;
    ${GLSL_COMMON_PROJ}
    out vec3 vNormal;
    out vec3 vViewPos;
    void main() {
      vec3 vp = rotateGlobe(aPos);
      vViewPos = vp;
      vNormal = normalize(vp);
      gl_Position = projectGlobe(vp);
    }
  `;

  const ATMO_FS = `#version 300 es
    precision highp float;
    in vec3 vNormal;
    in vec3 vViewPos;
    uniform float uCamZ;
    out vec4 outColor;
    void main() {
      vec3 N = normalize(vNormal);
      vec3 V = normalize(vec3(0.0, 0.0, uCamZ) - vViewPos);
      // Back-face shell (R=1.15): nv=0 at outer silhouette edge (smooth zero fade), peaks softly hugging R=1.0 horizon
      float nv = clamp(-dot(N, V), 0.0, 1.0);
      float rim = pow(nv, 2.35) * smoothstep(0.0, 0.26, nv) * 2.15;
      float warmSide = smoothstep(0.55, -0.60, N.x * 0.80 - N.y * 0.32);
      vec3 warmCol = vec3(0.82, 0.22, 0.17) * (0.28 + 0.42 * warmSide);
      vec3 coolCol = vec3(0.26, 0.39, 0.58) * (0.28 * (1.0 - warmSide));
      vec3 glow = (warmCol + coolCol) * rim;
      outColor = vec4(glow, clamp(max(glow.r, max(glow.g, glow.b)), 0.0, 0.85));
    }
  `;

  // 5. High-Density Continental Point Cloud (Coastline Highlight + Focused Node Warmth)
  const LAND_VS = `#version 300 es
    precision highp float;
    in vec3 aPos;
    in float aCoast;
    in float aSeed;
    ${GLSL_COMMON_PROJ}
    uniform float uDpr;
    uniform vec3 uFocusVec;
    out float vCoast;
    out float vLight;
    out float vFocus;
    out float vAlpha;

    void main() {
      // Lift points 0.4% above sphere surface to eliminate Z-fighting completely
      vec3 vp = rotateGlobe(aPos * 1.004);
      vec3 N = normalize(vp);
      gl_Position = projectGlobe(vp);

      float facing = smoothstep(-0.12, 0.32, N.z);
      float key = max(dot(N, normalize(vec3(-0.52, 0.38, 0.76))), 0.0);
      float focusProximity = smoothstep(0.90, 0.996, dot(normalize(aPos), normalize(uFocusVec)));

      float baseSize = (aCoast > 0.5 ? 3.25 : 2.35) * (0.78 + N.z * 0.45);
      float radiusScale = clamp(uRadius / 340.0, 0.76, 1.3);
      gl_PointSize = (baseSize + focusProximity * 1.25) * radiusScale * uDpr;

      vCoast = aCoast;
      vLight = 0.58 + key * 0.42;
      vFocus = focusProximity;
      vAlpha = facing * (aCoast > 0.5 ? 0.98 : (0.62 + aSeed * 0.28));
    }
  `;

  const LAND_FS = `#version 300 es
    precision highp float;
    in float vCoast;
    in float vLight;
    in float vFocus;
    in float vAlpha;
    out vec4 outColor;

    void main() {
      if (vAlpha < 0.02) discard;
      float d = length(gl_PointCoord - 0.5);
      float mask = smoothstep(0.5, 0.14, d);
      if (mask < 0.01) discard;

      vec3 interiorCol = vec3(0.76, 0.74, 0.71) * vLight;
      vec3 coastCol    = vec3(0.98, 0.965, 0.945) * (0.78 + 0.22 * vLight);
      vec3 col = mix(interiorCol, coastCol, vCoast);

      // Subtle warm crimson-ivory lift around focused hub
      col = mix(col, vec3(0.98, 0.72, 0.66), vFocus * 0.58);

      outColor = vec4(col, mask * vAlpha);
    }
  `;

  // 6. Tilted 3D Orbital Rings
  const RING_VS = `#version 300 es
    precision highp float;
    in vec4 aRing;
    ${GLSL_COMMON_PROJ}
    out float vZ;
    out float vT;
    void main() {
      vec3 vp = rotateGlobe(aRing.xyz);
      vZ = vp.z;
      vT = aRing.w;
      gl_Position = projectGlobe(vp);
    }
  `;

  const RING_FS = `#version 300 es
    precision highp float;
    in float vZ;
    in float vT;
    uniform float uTime;
    uniform float uPhase;
    out vec4 outColor;
    void main() {
      float front = smoothstep(-0.65, 0.65, vZ);
      float head = fract(uTime * 0.045 + uPhase);
      float dist = fract(head - vT);
      float spark = exp(-dist * 26.0) * smoothstep(0.18, 0.0, dist);
      vec3 col = mix(vec3(0.95, 0.93, 0.91), vec3(0.88, 0.42, 0.38), spark * 0.75);
      float alpha = (0.028 + front * 0.068) + spark * 0.34 * front;
      outColor = vec4(col, alpha);
    }
  `;

  // 7. Geodesic 3D Arcs + Smooth Tapered GPU Packet Pulses
  const ARC_VS = `#version 300 es
    precision highp float;
    in vec4 aArc;
    ${GLSL_COMMON_PROJ}
    out float vT;
    out float vZ;
    void main() {
      vec3 vp = rotateGlobe(aArc.xyz);
      vT = aArc.w;
      vZ = vp.z;
      gl_Position = projectGlobe(vp);
    }
  `;

  const ARC_FS = `#version 300 es
    precision highp float;
    in float vT;
    in float vZ;
    uniform float uTime;
    uniform float uSpeed;
    uniform float uPhase;
    uniform float uHighlight;
    uniform float uReduced;
    out vec4 outColor;

    void main() {
      float vis = smoothstep(-0.35, 0.25, vZ);
      if (vis < 0.01) discard;

      // Soft taper near endpoints
      float endFade = smoothstep(0.0, 0.08, vT) * smoothstep(1.0, 0.92, vT);

      // Base geodesic crimson ribbon
      float baseAlpha = mix(0.32, 0.76, uHighlight) * endFade * vis;
      vec3 crimson = vec3(0.84, 0.23, 0.18);
      vec3 ember   = vec3(0.94, 0.48, 0.42);
      vec3 bone    = vec3(0.98, 0.96, 0.94);

      vec3 col = mix(crimson, ember, uHighlight * 0.42);
      float alpha = baseAlpha;

      // Smooth traveling signal packet with exponential decay tail
      float head = fract(uTime * uSpeed + uPhase);
      float delta = fract(head - vT);
      float tail = exp(-delta * 11.5) * smoothstep(0.32, 0.0, delta);
      float spark = exp(-delta * 58.0) * smoothstep(0.07, 0.0, delta);
      float packetScale = mix(1.0, 0.65, uReduced);
      col = mix(col, ember, tail * 0.90 * packetScale);
      col = mix(col, bone, spark * 0.96 * packetScale);
      alpha = max(alpha, (tail * mix(0.76, 1.0, uHighlight) + spark) * packetScale * vis);

      outColor = vec4(col, alpha);
    }
  `;

  /* ── Shared Projection Helper (matches GLSL bit-for-bit) ──────────────── */
  function projectPoint(v, rotY, rotX, centerX, centerY, radius, camZ, focal) {
    const cosY = Math.cos(rotY), sinY = Math.sin(rotY);
    const x1 = v[0] * cosY + v[2] * sinY;
    const z1 = -v[0] * sinY + v[2] * cosY;

    const cosX = Math.cos(rotX), sinX = Math.sin(rotX);
    const y2 = v[1] * cosX - z1 * sinX;
    const z2 = v[1] * sinX + z1 * cosX;

    const inv = focal / Math.max(0.35, camZ - z2);
    return {
      x: centerX + x1 * inv * radius,
      y: centerY - y2 * inv * radius,
      z: z2,
    };
  }

  function initNetworkGlobe() {
    const canvas = document.getElementById('network-globe');
    if (!canvas) return;

    const labelsCanvas = document.getElementById('network-globe-labels');
    const labelsCtx = labelsCanvas ? labelsCanvas.getContext('2d') : null;
    const heroSection = document.getElementById('inicio');
    const heroTextCol = heroSection ? heroSection.querySelector('.hero-content-grid > div') : null;
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const mask = decodeWorldMask();
    const landCloud = buildLandPointCloud(mask, 28500);
    const arcs = buildArcGeometry();
    const nodeList = Object.values(NODES).map((n) => ({ ...n, vec: latLonToVec3(n.lat, n.lon) }));
    const nodeById = new Map(nodeList.map((n) => [n.id, n]));

    // Camera & framing state
    const CAM_Z = 3.15;
    const FOCAL = Math.sqrt(CAM_Z * CAM_Z - 1);

    let width = 800;
    let height = 700;
    let dpr = 1;
    let centerX = 560;
    let centerY = 350;
    let radius = 320;

    // Rotation & spring physics state
    // Initial view frames Americas + Atlantic so Usulután (SV) and primary arcs greet immediately
    let rotY = 74 * DEG2RAD;
    let rotX = 18 * DEG2RAD;
    let velY = 0;
    let velX = 0;

    // Target angular slerp when focusing a node
    let targetRotY = null;
    let targetRotX = null;
    let focusHoldTimer = 0;

    // Cursor spring parallax (Emil Kowalski spring dynamics)
    let pointerNormX = 0;
    let pointerNormY = 0;
    let springX = 0;
    let springY = 0;
    let springVX = 0;
    let springVY = 0;

    let activeNodeId = 'SV';
    let hoveredNodeId = null;
    let isDragging = false;
    let isTouchGesture = false;
    let touchAxis = null;
    let dragMoved = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let lastPtrX = 0;
    let lastPtrY = 0;
    let activePointerId = null;

    let isVisible = true;
    let isTabVisible = !document.hidden;
    let rafId = null;
    let lastTime = 0;
    let elapsed = 0;

    // Projected screen positions cache for direct canvas node hit-testing
    let projectedNodes = [];
    // Live hero copy bounds relative to canvas (used on < 1024px to prevent label/text overlap)
    let textBox = null;

    function computeFraming() {
      const isDesktop = window.innerWidth >= 1024;
      if (isDesktop) {
        // Monumental right-aligned United Carriers framing (centered cleanly across full 100dvh)
        const desiredX = width > 1680 ? Math.min(width * 0.69, width * 0.5 + 375) : width * 0.725;
        centerX = desiredX;
        centerY = height * 0.51;
        radius = Math.max(250, Math.min(440, Math.min(height * 0.455, width * 0.34)));
      } else if (width > height) {
        // Mobile/tablet landscape (< 1024px, e.g. 844x390): compact right-aligned stage
        radius = Math.max(165, Math.min(275, Math.min(height * 0.52, width * 0.33)));
        centerX = width * 0.76;
        centerY = height * 0.52;
      } else if (width >= 640) {
        // Tablet portrait (640px-1023px): monumental right-center globe balancing bottom-left copy
        radius = Math.max(250, Math.min(395, Math.min(width * 0.47, height * 0.36)));
        centerX = width * 0.75;
        centerY = Math.max(68 + radius * 0.52, height * 0.44);
      } else {
        // Mobile portrait (< 640px): United Carriers inspired asymmetric upper-right bleed behind lower copy
        radius = Math.max(190, Math.min(305, Math.max(width * 0.62, height * 0.29)));
        centerX = width * 0.72;
        const yFactor = height < 720 ? 0.34 : 0.39;
        const minTopClear = height < 720 ? 68 + radius * 0.44 : 68 + radius * 0.56;
        centerY = Math.max(minTopClear, height * yFactor);
      }
    }

    /* ── Attempt WebGL2 Renderer Setup (with seamless Canvas 2D Fallback) ── */
    let gl = null;
    let glRes = null;
    let fallbackCtx = null;
    let fallbackPoints = null;

    function initWebGL() {
      try {
        gl = canvas.getContext('webgl2', {
          alpha: true,
          antialias: true,
          powerPreference: 'high-performance',
          premultipliedAlpha: true,
        });
      } catch {
        gl = null;
      }
      if (!gl) return false;

      const bgProg = createProgram(gl, BG_VS, BG_FS);
      const dustProg = createProgram(gl, DUST_VS, DUST_FS);
      const sphereProg = createProgram(gl, SPHERE_VS, SPHERE_FS);
      const atmoProg = createProgram(gl, ATMO_VS, ATMO_FS);
      const landProg = createProgram(gl, LAND_VS, LAND_FS);
      const ringProg = createProgram(gl, RING_VS, RING_FS);
      const arcProg = createProgram(gl, ARC_VS, ARC_FS);

      if (!bgProg || !dustProg || !sphereProg || !atmoProg || !landProg || !ringProg || !arcProg) {
        gl = null;
        return false;
      }

      // Quad VAO
      const bgVao = gl.createVertexArray();
      gl.bindVertexArray(bgVao);
      const bgBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, bgBuf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const bgLoc = gl.getAttribLocation(bgProg, 'aPos');
      gl.enableVertexAttribArray(bgLoc);
      gl.vertexAttribPointer(bgLoc, 2, gl.FLOAT, false, 0, 0);

      // Space dust VAO
      const dustData = buildSpaceDust(200);
      const dustVao = gl.createVertexArray();
      gl.bindVertexArray(dustVao);
      const dustBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, dustBuf);
      gl.bufferData(gl.ARRAY_BUFFER, dustData, gl.STATIC_DRAW);
      const dustLoc = gl.getAttribLocation(dustProg, 'aDust');
      gl.enableVertexAttribArray(dustLoc);
      gl.vertexAttribPointer(dustLoc, 4, gl.FLOAT, false, 0, 0);

      // Core sphere VAO
      const sphereMesh = buildSphereMesh(48, 64, 1.0);
      const sphereVao = gl.createVertexArray();
      gl.bindVertexArray(sphereVao);
      const sphereVbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, sphereVbo);
      gl.bufferData(gl.ARRAY_BUFFER, sphereMesh.positions, gl.STATIC_DRAW);
      const sphereLoc = gl.getAttribLocation(sphereProg, 'aPos');
      gl.enableVertexAttribArray(sphereLoc);
      gl.vertexAttribPointer(sphereLoc, 3, gl.FLOAT, false, 0, 0);
      const sphereIbo = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, sphereIbo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, sphereMesh.indices, gl.STATIC_DRAW);

      // Outer Fresnel atmosphere shell VAO (radius 1.15)
      const atmoMesh = buildSphereMesh(36, 48, 1.15);
      const atmoVao = gl.createVertexArray();
      gl.bindVertexArray(atmoVao);
      const atmoVbo = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, atmoVbo);
      gl.bufferData(gl.ARRAY_BUFFER, atmoMesh.positions, gl.STATIC_DRAW);
      const atmoLoc = gl.getAttribLocation(atmoProg, 'aPos');
      gl.enableVertexAttribArray(atmoLoc);
      gl.vertexAttribPointer(atmoLoc, 3, gl.FLOAT, false, 0, 0);
      const atmoIbo = gl.createBuffer();
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, atmoIbo);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, atmoMesh.indices, gl.STATIC_DRAW);

      // Land point cloud VAO
      const landVao = gl.createVertexArray();
      gl.bindVertexArray(landVao);
      const landBuf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, landBuf);
      gl.bufferData(gl.ARRAY_BUFFER, landCloud, gl.STATIC_DRAW);
      const stride = 5 * 4;
      const landPosLoc = gl.getAttribLocation(landProg, 'aPos');
      const landCoastLoc = gl.getAttribLocation(landProg, 'aCoast');
      const landSeedLoc = gl.getAttribLocation(landProg, 'aSeed');
      gl.enableVertexAttribArray(landPosLoc);
      gl.vertexAttribPointer(landPosLoc, 3, gl.FLOAT, false, stride, 0);
      gl.enableVertexAttribArray(landCoastLoc);
      gl.vertexAttribPointer(landCoastLoc, 1, gl.FLOAT, false, stride, 12);
      gl.enableVertexAttribArray(landSeedLoc);
      gl.vertexAttribPointer(landSeedLoc, 1, gl.FLOAT, false, stride, 16);

      // Orbital rings VAOs
      const ringSpecs = [
        { data: buildOrbitalRing(1.13, 24, -14, 128), phase: 0.12 },
        { data: buildOrbitalRing(1.25, -19, 18, 128), phase: 0.64 },
      ];
      const ringVaos = ringSpecs.map((spec) => {
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, spec.data, gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(ringProg, 'aRing');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0);
        return { vao, count: spec.data.length / 4, phase: spec.phase };
      });

      // Geodesic arc VAOs
      const arcVaos = arcs.map((arc) => {
        const vao = gl.createVertexArray();
        gl.bindVertexArray(vao);
        const buf = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, buf);
        gl.bufferData(gl.ARRAY_BUFFER, arc.verts, gl.STATIC_DRAW);
        const loc = gl.getAttribLocation(arcProg, 'aArc');
        gl.enableVertexAttribArray(loc);
        gl.vertexAttribPointer(loc, 4, gl.FLOAT, false, 0, 0);
        return { vao, arc };
      });

      gl.bindVertexArray(null);

      function getCommonUniforms(prog) {
        return {
          uResolution: gl.getUniformLocation(prog, 'uResolution'),
          uCenter: gl.getUniformLocation(prog, 'uCenter'),
          uRadius: gl.getUniformLocation(prog, 'uRadius'),
          uCamZ: gl.getUniformLocation(prog, 'uCamZ'),
          uFocal: gl.getUniformLocation(prog, 'uFocal'),
          uRot: gl.getUniformLocation(prog, 'uRot'),
        };
      }

      glRes = {
        bg: {
          prog: bgProg,
          vao: bgVao,
          uResolution: gl.getUniformLocation(bgProg, 'uResolution'),
          uCenter: gl.getUniformLocation(bgProg, 'uCenter'),
          uRadius: gl.getUniformLocation(bgProg, 'uRadius'),
        },
        dust: {
          prog: dustProg,
          vao: dustVao,
          count: dustData.length / 4,
          uParallax: gl.getUniformLocation(dustProg, 'uParallax'),
          uDpr: gl.getUniformLocation(dustProg, 'uDpr'),
          uTime: gl.getUniformLocation(dustProg, 'uTime'),
        },
        sphere: {
          prog: sphereProg,
          vao: sphereVao,
          indexCount: sphereMesh.indices.length,
          u: getCommonUniforms(sphereProg),
        },
        atmo: {
          prog: atmoProg,
          vao: atmoVao,
          indexCount: atmoMesh.indices.length,
          u: getCommonUniforms(atmoProg),
        },
        land: {
          prog: landProg,
          vao: landVao,
          count: landCloud.length / 5,
          u: getCommonUniforms(landProg),
          uDpr: gl.getUniformLocation(landProg, 'uDpr'),
          uFocusVec: gl.getUniformLocation(landProg, 'uFocusVec'),
        },
        ring: {
          prog: ringProg,
          vaos: ringVaos,
          u: getCommonUniforms(ringProg),
          uTime: gl.getUniformLocation(ringProg, 'uTime'),
          uPhase: gl.getUniformLocation(ringProg, 'uPhase'),
        },
        arc: {
          prog: arcProg,
          vaos: arcVaos,
          u: getCommonUniforms(arcProg),
          uTime: gl.getUniformLocation(arcProg, 'uTime'),
          uSpeed: gl.getUniformLocation(arcProg, 'uSpeed'),
          uPhase: gl.getUniformLocation(arcProg, 'uPhase'),
          uHighlight: gl.getUniformLocation(arcProg, 'uHighlight'),
          uReduced: gl.getUniformLocation(arcProg, 'uReduced'),
        },
      };

      return true;
    }

    function initCanvas2DFallback() {
      gl = null;
      glRes = null;
      fallbackCtx = canvas.getContext('2d');
      if (!fallbackPoints) {
        fallbackPoints = [];
        for (let i = 0; i < landCloud.length; i += 5) {
          fallbackPoints.push([landCloud[i], landCloud[i + 1], landCloud[i + 2], landCloud[i + 3]]);
        }
      }
    }

    const webglReady = initWebGL();
    if (!webglReady) {
      initCanvas2DFallback();
    }

    canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      initCanvas2DFallback();
      drawFrame();
    });

    function bindCommon(u, effRotY, effRotX) {
      gl.uniform2f(u.uResolution, width, height);
      gl.uniform2f(u.uCenter, centerX, centerY);
      gl.uniform1f(u.uRadius, radius);
      gl.uniform1f(u.uCamZ, CAM_Z);
      gl.uniform1f(u.uFocal, FOCAL);
      gl.uniform2f(u.uRot, effRotY, effRotX);
    }

    function drawWebGL(effRotY, effRotX) {
      const highlightId = hoveredNodeId || activeNodeId;
      const focusNode = nodeById.get(highlightId) || nodeById.get('SV');
      const reduced = reducedMotionQuery.matches ? 1.0 : 0.0;

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      // Pass 1: Atmospheric horizon corona + 1-LSB GPU dithering
      gl.disable(gl.DEPTH_TEST);
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(glRes.bg.prog);
      gl.bindVertexArray(glRes.bg.vao);
      gl.uniform2f(glRes.bg.uResolution, width, height);
      gl.uniform2f(glRes.bg.uCenter, centerX, centerY);
      gl.uniform1f(glRes.bg.uRadius, radius);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);

      // Pass 2: Distant spatial dust field
      gl.useProgram(glRes.dust.prog);
      gl.bindVertexArray(glRes.dust.vao);
      gl.uniform2f(glRes.dust.uParallax, springX, springY);
      gl.uniform1f(glRes.dust.uDpr, dpr);
      gl.uniform1f(glRes.dust.uTime, elapsed);
      gl.drawArrays(gl.POINTS, 0, glRes.dust.count);

      // Pass 3: Outer volumetric Fresnel atmosphere rim (premultiplied additive, back-face culled)
      gl.enable(gl.CULL_FACE);
      gl.cullFace(gl.FRONT);
      gl.blendFunc(gl.ONE, gl.ONE);
      gl.useProgram(glRes.atmo.prog);
      gl.bindVertexArray(glRes.atmo.vao);
      bindCommon(glRes.atmo.u, effRotY, effRotX);
      gl.drawElements(gl.TRIANGLES, glRes.atmo.indexCount, gl.UNSIGNED_SHORT, 0);

      // Pass 4: Solid matte obsidian core sphere + graticule + inner Fresnel
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.depthFunc(gl.LEQUAL);
      gl.cullFace(gl.BACK);
      gl.disable(gl.BLEND);
      gl.useProgram(glRes.sphere.prog);
      gl.bindVertexArray(glRes.sphere.vao);
      bindCommon(glRes.sphere.u, effRotY, effRotX);
      gl.drawElements(gl.TRIANGLES, glRes.sphere.indexCount, gl.UNSIGNED_SHORT, 0);

      // Pass 5: Tilted 3D orbital rings
      gl.disable(gl.CULL_FACE);
      gl.enable(gl.BLEND);
      gl.depthMask(false);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.useProgram(glRes.ring.prog);
      bindCommon(glRes.ring.u, effRotY, effRotX);
      gl.uniform1f(glRes.ring.uTime, elapsed);
      for (let i = 0; i < glRes.ring.vaos.length; i++) {
        const rv = glRes.ring.vaos[i];
        gl.bindVertexArray(rv.vao);
        gl.uniform1f(glRes.ring.uPhase, rv.phase);
        gl.drawArrays(gl.LINE_STRIP, 0, rv.count);
      }

      // Pass 6: High-density GPU continental + coastline point cloud
      gl.useProgram(glRes.land.prog);
      gl.bindVertexArray(glRes.land.vao);
      bindCommon(glRes.land.u, effRotY, effRotX);
      gl.uniform1f(glRes.land.uDpr, dpr);
      gl.uniform3f(glRes.land.uFocusVec, focusNode.vec[0], focusNode.vec[1], focusNode.vec[2]);
      gl.drawArrays(gl.POINTS, 0, glRes.land.count);

      // Pass 7: Elevated 3D geodesic arcs + smooth GPU packet pulses (additive)
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.useProgram(glRes.arc.prog);
      bindCommon(glRes.arc.u, effRotY, effRotX);
      gl.uniform1f(glRes.arc.uTime, elapsed);
      gl.uniform1f(glRes.arc.uReduced, reduced);
      for (let i = 0; i < glRes.arc.vaos.length; i++) {
        const av = glRes.arc.vaos[i];
        const isLit = av.arc.fromId === highlightId || av.arc.toId === highlightId;
        gl.bindVertexArray(av.vao);
        gl.uniform1f(glRes.arc.uSpeed, av.arc.speed);
        gl.uniform1f(glRes.arc.uPhase, av.arc.phase);
        gl.uniform1f(glRes.arc.uHighlight, isLit ? 1.0 : 0.0);
        gl.drawArrays(gl.LINE_STRIP, 0, av.arc.vertexCount);
      }

      gl.depthMask(true);
      gl.bindVertexArray(null);
    }

    const fallbackOrbitalRing = buildOrbitalRing(1.13, 24, -14, 96);

    function drawFallback2D(effRotY, effRotX) {
      if (!fallbackCtx) return;
      const ctx = fallbackCtx;
      ctx.clearRect(0, 0, width, height);

      // Dual-tone atmospheric planetary corona (oxblood-crimson + cool slate-steel)
      const warmHalo = ctx.createRadialGradient(
        centerX - radius * 0.18,
        centerY + radius * 0.14,
        radius * 0.78,
        centerX - radius * 0.1,
        centerY + radius * 0.1,
        radius * 1.32
      );
      warmHalo.addColorStop(0, 'rgba(200, 50, 40, 0.24)');
      warmHalo.addColorStop(0.45, 'rgba(122, 31, 26, 0.13)');
      warmHalo.addColorStop(1, 'rgba(7, 7, 9, 0)');
      ctx.fillStyle = warmHalo;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius * 1.34, 0, Math.PI * 2);
      ctx.fill();

      const coolHalo = ctx.createRadialGradient(
        centerX + radius * 0.34,
        centerY - radius * 0.34,
        radius * 0.65,
        centerX + radius * 0.24,
        centerY - radius * 0.24,
        radius * 1.28
      );
      coolHalo.addColorStop(0, 'rgba(66, 98, 146, 0.24)');
      coolHalo.addColorStop(0.5, 'rgba(38, 54, 82, 0.10)');
      coolHalo.addColorStop(1, 'rgba(7, 7, 9, 0)');
      ctx.fillStyle = coolHalo;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius * 1.32, 0, Math.PI * 2);
      ctx.fill();

      // Back half of orbital ring
      ctx.strokeStyle = 'rgba(243, 239, 234, 0.06)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      let ringPen = false;
      for (let i = 0; i < fallbackOrbitalRing.length; i += 4) {
        const p = projectPoint(
          [fallbackOrbitalRing[i], fallbackOrbitalRing[i + 1], fallbackOrbitalRing[i + 2]],
          effRotY, effRotX, centerX, centerY, radius, CAM_Z, FOCAL
        );
        if (p.z < 0) {
          if (!ringPen) { ctx.moveTo(p.x, p.y); ringPen = true; } else ctx.lineTo(p.x, p.y);
        } else { ringPen = false; }
      }
      ctx.stroke();

      // Matte obsidian sphere with sculptural directional shading
      const sphereGrad = ctx.createRadialGradient(
        centerX - radius * 0.32,
        centerY - radius * 0.28,
        radius * 0.06,
        centerX,
        centerY,
        radius
      );
      sphereGrad.addColorStop(0, '#232530');
      sphereGrad.addColorStop(0.55, '#13141a');
      sphereGrad.addColorStop(0.86, '#0c0c10');
      sphereGrad.addColorStop(1, '#1a1114');
      ctx.fillStyle = sphereGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fill();

      // Inner Fresnel rim glow (warm crimson-ivory horizon edge)
      const rimGrad = ctx.createRadialGradient(centerX, centerY, radius * 0.80, centerX, centerY, radius);
      rimGrad.addColorStop(0, 'rgba(200, 50, 40, 0)');
      rimGrad.addColorStop(0.72, 'rgba(200, 50, 40, 0.14)');
      rimGrad.addColorStop(0.92, 'rgba(224, 107, 98, 0.32)');
      rimGrad.addColorStop(1, 'rgba(243, 239, 234, 0.42)');
      ctx.fillStyle = rimGrad;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fill();

      // Crisp 3D graticule
      ctx.strokeStyle = 'rgba(243, 239, 234, 0.065)';
      ctx.lineWidth = 0.75;
      for (let lat = -60; lat <= 60; lat += 30) {
        ctx.beginPath();
        let down = false;
        for (let lon = -180; lon <= 180; lon += 10) {
          const p = projectPoint(latLonToVec3(lat, lon), effRotY, effRotX, centerX, centerY, radius, CAM_Z, FOCAL);
          if (p.z > 0.02) {
            if (!down) { ctx.moveTo(p.x, p.y); down = true; } else ctx.lineTo(p.x, p.y);
          } else { down = false; }
        }
        ctx.stroke();
      }
      for (let lon = -180; lon < 180; lon += 30) {
        ctx.beginPath();
        let down = false;
        for (let lat = -80; lat <= 80; lat += 10) {
          const p = projectPoint(latLonToVec3(lat, lon), effRotY, effRotX, centerX, centerY, radius, CAM_Z, FOCAL);
          if (p.z > 0.02) {
            if (!down) { ctx.moveTo(p.x, p.y); down = true; } else ctx.lineTo(p.x, p.y);
          } else { down = false; }
        }
        ctx.stroke();
      }

      // High-density land & bright coastline points
      if (fallbackPoints) {
        for (let i = 0; i < fallbackPoints.length; i++) {
          const fp = fallbackPoints[i];
          const p = projectPoint(fp, effRotY, effRotX, centerX, centerY, radius, CAM_Z, FOCAL);
          if (p.z <= 0.02) continue;
          const coast = fp[3] > 0.5;
          const alpha = Math.min(0.96, (coast ? 0.44 : 0.24) + p.z * (coast ? 0.56 : 0.44));
          ctx.fillStyle = coast
            ? `rgba(248, 244, 239, ${alpha.toFixed(2)})`
            : `rgba(196, 191, 184, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, coast ? 1.55 : 1.05, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Front half of orbital ring
      ctx.strokeStyle = 'rgba(243, 239, 234, 0.14)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ringPen = false;
      for (let i = 0; i < fallbackOrbitalRing.length; i += 4) {
        const p = projectPoint(
          [fallbackOrbitalRing[i], fallbackOrbitalRing[i + 1], fallbackOrbitalRing[i + 2]],
          effRotY, effRotX, centerX, centerY, radius, CAM_Z, FOCAL
        );
        if (p.z >= 0) {
          if (!ringPen) { ctx.moveTo(p.x, p.y); ringPen = true; } else ctx.lineTo(p.x, p.y);
        } else { ringPen = false; }
      }
      ctx.stroke();

      // Geodesic arcs + luminous traveling signal packets
      const highlightId = hoveredNodeId || activeNodeId;
      for (let a = 0; a < arcs.length; a++) {
        const arc = arcs[a];
        const isLit = arc.fromId === highlightId || arc.toId === highlightId;
        const pts = arc.samples.map((s) => projectPoint(s, effRotY, effRotX, centerX, centerY, radius, CAM_Z, FOCAL));

        ctx.beginPath();
        let down = false;
        for (let s = 0; s < pts.length; s++) {
          if (pts[s].z > -0.05) {
            if (!down) { ctx.moveTo(pts[s].x, pts[s].y); down = true; } else ctx.lineTo(pts[s].x, pts[s].y);
          } else { down = false; }
        }
        ctx.strokeStyle = isLit ? 'rgba(224, 107, 98, 0.82)' : 'rgba(200, 50, 40, 0.34)';
        ctx.lineWidth = isLit ? 1.5 : 1.0;
        ctx.stroke();

        const headT = (elapsed * arc.speed + arc.phase) % 1;
        const headIdx = Math.min(pts.length - 1, Math.floor(headT * (pts.length - 1)));
        for (let tr = 0; tr < 6; tr++) {
          const idx = headIdx - tr;
          if (idx < 0) continue;
          const pt = pts[idx];
          if (pt.z <= 0) continue;
          const k = 1 - tr / 6;
          ctx.fillStyle = tr === 0
            ? 'rgba(248, 244, 239, 0.96)'
            : `rgba(224, 107, 98, ${(k * 0.72).toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, tr === 0 ? 2.5 : 1.2 + k * 0.9, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    function drawLabelsOverlay(effRotY, effRotX) {
      if (!labelsCtx) return;
      const ctx = labelsCtx;
      ctx.clearRect(0, 0, width, height);

      const highlightId = hoveredNodeId || activeNodeId;
      const isDesktop = width >= 1024;

      // Project all nodes for drawing & hit-testing
      projectedNodes = [];
      for (let i = 0; i < nodeList.length; i++) {
        const node = nodeList[i];
        const p = projectPoint(node.vec, effRotY, effRotX, centerX, centerY, radius, CAM_Z, FOCAL);
        projectedNodes.push({ node, x: p.x, y: p.y, z: p.z });
      }

      ctx.textBaseline = 'middle';

      for (let i = 0; i < projectedNodes.length; i++) {
        const item = projectedNodes[i];
        if (item.z <= 0.08) continue;

        const { node, x, y, z } = item;
        const isHome = Boolean(node.primary);
        const isActive = node.id === highlightId;
        const edgeAlpha = Math.min(1, (z - 0.08) / 0.28);

        // Expanding radar rings on Usulután (SV) and focused hub
        if (isHome || isActive) {
          const speed = isHome ? 0.48 : 0.38;
          const pulse = (elapsed * speed + (isHome ? 0 : 0.5)) % 1;
          const ringR = 5.5 + pulse * (isHome ? 20 : 15);
          const ringA = (1 - pulse) * (isHome ? 0.58 : 0.42) * edgeAlpha;
          ctx.strokeStyle = `rgba(200, 50, 40, ${ringA.toFixed(3)})`;
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(x, y, ringR, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Precision focus reticle around active node
        if (isActive) {
          const b = 9;
          const arm = 3.5;
          ctx.strokeStyle = `rgba(243, 239, 234, ${(0.55 * edgeAlpha).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x - b, y - b + arm); ctx.lineTo(x - b, y - b); ctx.lineTo(x - b + arm, y - b);
          ctx.moveTo(x + b - arm, y - b); ctx.lineTo(x + b, y - b); ctx.lineTo(x + b, y - b + arm);
          ctx.moveTo(x - b, y + b - arm); ctx.lineTo(x - b, y + b); ctx.lineTo(x - b + arm, y + b);
          ctx.moveTo(x + b - arm, y + b); ctx.lineTo(x + b, y + b); ctx.lineTo(x + b, y + b - arm);
          ctx.stroke();
        }

        // Node beacon dot
        const dotR = isHome ? 4.4 : (isActive ? 3.5 : 2.3);
        ctx.fillStyle = isHome || isActive
          ? `rgba(200, 50, 40, ${edgeAlpha.toFixed(3)})`
          : `rgba(243, 239, 234, ${(0.86 * edgeAlpha).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, dotR, 0, Math.PI * 2);
        ctx.fill();

        if (isHome || isActive) {
          ctx.strokeStyle = `rgba(243, 239, 234, ${(0.95 * edgeAlpha).toFixed(3)})`;
          ctx.lineWidth = 1.25;
          ctx.stroke();
        }

        // Crisp HiDPI callout labels (avoid clutter near viewport edges and live hero copy bounds on < 1024px)
        const nearRightEdge = x > width - (isDesktop ? 110 : 128);
        const showFullTag = (isActive || isHome) && z > 0.22;
        const showShortTag = !showFullTag && z > 0.34 && isDesktop;

        let tagFade = 1;
        if (!isDesktop) {
          const topFade = Math.max(0, Math.min(1, (y - 60) / 22));
          if (height >= width) {
            const textZoneTop = textBox ? textBox.top - 22 : height * (width < 640 ? 0.49 : 0.56);
            const bottomFade = Math.max(0, Math.min(1, (textZoneTop - y) / 36));
            tagFade = bottomFade * topFade;
          } else if (textBox) {
            // Landscape (< 1024px): keep label clear of left editorial column
            const inTextY = y >= textBox.top - 16 && y <= textBox.bottom + 16;
            const rightFade = inTextY ? Math.max(0, Math.min(1, (x - (textBox.right + 12)) / 36)) : 1;
            tagFade = rightFade * topFade;
          } else {
            tagFade = topFade;
          }
        }
        const pillAlpha = edgeAlpha * tagFade;

        if (showFullTag && pillAlpha > 0.04) {
          const tagText = node.name.toUpperCase();
          ctx.font = '500 10.5px "JetBrains Mono", ui-monospace, monospace';
          const tw = ctx.measureText(tagText).width;
          const padX = 7;
          const boxW = tw + padX * 2;
          const boxH = 20;
          const dir = nearRightEdge ? -1 : 1;
          const leadX = x + dir * 14;
          const rawBoxX = dir > 0 ? leadX + 6 : leadX - 6 - boxW;
          const boxX = isDesktop ? rawBoxX : Math.max(12, Math.min(width - boxW - 12, rawBoxX));
          const boxY = y - boxH * 0.5;

          // Hairline leader
          ctx.strokeStyle = `rgba(243, 239, 234, ${(0.34 * pillAlpha).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(x + dir * (isActive ? 10 : 6), y);
          ctx.lineTo(dir > 0 ? boxX : boxX + boxW, y);
          ctx.stroke();

          // Architectural dark tag pill
          ctx.fillStyle = `rgba(11, 11, 13, ${(0.84 * pillAlpha).toFixed(3)})`;
          ctx.strokeStyle = isHome || isActive
            ? `rgba(200, 50, 40, ${(0.62 * pillAlpha).toFixed(3)})`
            : `rgba(243, 239, 234, ${(0.22 * pillAlpha).toFixed(3)})`;
          ctx.lineWidth = 1;
          ctx.beginPath();
          if (typeof ctx.roundRect === 'function') {
            ctx.roundRect(boxX, boxY, boxW, boxH, 4);
          } else {
            ctx.rect(boxX, boxY, boxW, boxH);
          }
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = `rgba(243, 239, 234, ${(0.95 * pillAlpha).toFixed(3)})`;
          ctx.fillText(tagText, boxX + padX, y + 0.5);
        } else if (showShortTag) {
          ctx.font = '500 9.5px "JetBrains Mono", ui-monospace, monospace';
          ctx.fillStyle = `rgba(166, 162, 155, ${(0.78 * edgeAlpha).toFixed(3)})`;
          ctx.fillText(node.id, nearRightEdge ? x - 26 : x + 7, y + 0.5);
        }
      }
    }

    function drawFrame() {
      const effRotY = rotY + springX * 0.14;
      const effRotX = Math.max(-0.58, Math.min(0.76, rotX + springY * 0.10));

      if (gl && glRes) {
        drawWebGL(effRotY, effRotX);
      } else {
        drawFallback2D(effRotY, effRotX);
      }
      drawLabelsOverlay(effRotY, effRotX);
    }

    function focusNode(nodeId) {
      const node = nodeById.get(nodeId);
      if (!node) return;

      activeNodeId = nodeId;
      const lonOffset = window.innerWidth >= 1024 ? -8 : -4;
      targetRotY = -(node.lon + lonOffset) * DEG2RAD;
      targetRotX = Math.max(-0.48, Math.min(0.68, node.lat * DEG2RAD));
      velY = 0;
      velX = 0;
      focusHoldTimer = 2.6;
      startLoop();
    }

    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const maxDpr = window.innerWidth < 768 ? 1.5 : 2;
      dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
      width = rect.width;
      height = rect.height;

      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);

      if (labelsCanvas && labelsCtx) {
        labelsCanvas.width = canvas.width;
        labelsCanvas.height = canvas.height;
        labelsCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      if (fallbackCtx) {
        fallbackCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      if (heroTextCol) {
        const tr = heroTextCol.getBoundingClientRect();
        textBox = {
          top: tr.top - rect.top,
          bottom: tr.bottom - rect.top,
          left: tr.left - rect.left,
          right: tr.right - rect.left,
        };
      } else {
        textBox = null;
      }

      computeFraming();
      drawFrame();
    }

    function tick(now) {
      if (!isVisible || !isTabVisible) {
        rafId = null;
        lastTime = 0;
        return;
      }

      if (!lastTime) lastTime = now;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      // Respect prefers-reduced-motion with gentle slowed drift instead of freezing
      const motionScale = reducedMotionQuery.matches ? 0.35 : 1.0;

      // Damped spring physics for subtle pointer parallax
      if (!reducedMotionQuery.matches) {
        const stiffness = 26;
        const damping = 7.8;
        const ax = (pointerNormX - springX) * stiffness - springVX * damping;
        const ay = (pointerNormY - springY) * stiffness - springVY * damping;
        springVX += ax * dt;
        springVY += ay * dt;
        springX += springVX * dt;
        springY += springVY * dt;
      } else {
        springX = 0;
        springY = 0;
      }

      const activelySpinning = isDragging && (!isTouchGesture || touchAxis === 'x');
      if (!activelySpinning) {
        if (targetRotY !== null && targetRotX !== null) {
          // Smooth exponential angular slerp to clicked node
          const dY = shortestAngleDelta(rotY, targetRotY);
          const dX = targetRotX - rotX;
          const ease = 1 - Math.exp(-5.4 * dt);
          rotY += dY * ease;
          rotX += dX * ease;
          if (Math.abs(dY) < 0.002 && Math.abs(dX) < 0.002) {
            rotY = targetRotY;
            rotX = targetRotX;
            targetRotY = null;
            targetRotX = null;
          }
        } else {
          if (focusHoldTimer > 0) {
            focusHoldTimer = Math.max(0, focusHoldTimer - dt);
          } else {
            // Continuous autonomous planetary rotation
            rotY -= dt * 0.18 * motionScale;
          }
          rotY += velY;
          rotX = Math.max(-0.55, Math.min(0.74, rotX + velX));
          velY *= Math.pow(0.045, dt);
          velX *= Math.pow(0.025, dt);
          if (Math.abs(velY) < 0.00008) velY = 0;
          if (Math.abs(velX) < 0.00008) velX = 0;
        }
      }

      elapsed += dt * motionScale;

      drawFrame();
      rafId = requestAnimationFrame(tick);
    }

    function startLoop() {
      if (rafId === null && isVisible && isTabVisible) {
        lastTime = 0;
        rafId = requestAnimationFrame(tick);
      }
    }

    function hitTestNode(clientX, clientY) {
      const rect = canvas.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      let best = null;
      let bestDist = 20;
      for (let i = 0; i < projectedNodes.length; i++) {
        const item = projectedNodes[i];
        if (item.z <= 0.14) continue;
        const d = Math.hypot(px - item.x, py - item.y);
        if (d < bestDist) {
          bestDist = d;
          best = item.node.id;
        }
      }
      return best;
    }

    // Subtle pointer parallax across the full Hero section (desktop fine pointer)
    if (heroSection && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      heroSection.addEventListener('pointermove', (e) => {
        if (isDragging) return;
        const rect = heroSection.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        pointerNormX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        pointerNormY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      }, { passive: true });

      heroSection.addEventListener('pointerleave', () => {
        pointerNormX = 0;
        pointerNormY = 0;
      }, { passive: true });
    }

    // Tactile inertial drag + direct node click on canvas (multi-touch guarded, vertical-scroll safe)
    canvas.addEventListener('pointerdown', (e) => {
      if (isDragging) return;
      const touch = e.pointerType === 'touch';
      isDragging = true;
      isTouchGesture = touch;
      touchAxis = null;
      dragMoved = false;
      activePointerId = e.pointerId;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;

      if (!touch) {
        targetRotY = null;
        targetRotX = null;
        focusHoldTimer = 0.6;
        velY = 0;
        velX = 0;
        canvas.setPointerCapture?.(e.pointerId);
        canvas.classList.add('is-dragging');
      }
      startLoop();
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!isDragging) {
        if (e.pointerType === 'mouse') {
          const hit = hitTestNode(e.clientX, e.clientY);
          if (hit !== hoveredNodeId) {
            hoveredNodeId = hit;
            canvas.style.cursor = hit ? 'pointer' : '';
            if (reducedMotionQuery.matches) drawFrame();
          }
        }
        return;
      }
      if (e.pointerId !== activePointerId) return;

      if (isTouchGesture) {
        if (touchAxis === null) {
          const totalDx = e.clientX - dragStartX;
          const totalDy = e.clientY - dragStartY;
          if (Math.hypot(totalDx, totalDy) < 6) return;
          if (Math.abs(totalDx) >= Math.abs(totalDy) * 1.15) {
            touchAxis = 'x';
            dragMoved = true;
            targetRotY = null;
            targetRotX = null;
            focusHoldTimer = 0.15;
            velY = 0;
            velX = 0;
            lastPtrX = e.clientX;
            lastPtrY = e.clientY;
          } else {
            touchAxis = 'y';
            return;
          }
        }
        if (touchAxis !== 'x') return;

        const dx = e.clientX - lastPtrX;
        lastPtrX = e.clientX;
        lastPtrY = e.clientY;
        velY = dx * 0.0056;
        velX = 0;
        rotY += velY;
        drawFrame();
        return;
      }

      const dx = e.clientX - lastPtrX;
      const dy = e.clientY - lastPtrY;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragMoved = true;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;

      velY = dx * 0.0052;
      velX = dy * 0.0044;
      rotY += velY;
      rotX = Math.max(-0.55, Math.min(0.74, rotX + velX));
      drawFrame();
    });

    function endDrag(e) {
      if (!isDragging || e.pointerId !== activePointerId) return;
      const wasTouch = isTouchGesture;
      const wasHorizontalTouch = wasTouch && touchAxis === 'x';
      const wasCancelled = e.type === 'pointercancel';
      isDragging = false;
      isTouchGesture = false;
      touchAxis = null;
      activePointerId = null;
      canvas.classList.remove('is-dragging');
      if (canvas.hasPointerCapture?.(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
      if (wasCancelled && !wasHorizontalTouch) {
        velY = 0;
        velX = 0;
      }
      if (!dragMoved && !wasCancelled) {
        const hit = hitTestNode(e.clientX, e.clientY);
        if (hit) focusNode(hit);
      }
      startLoop();
    }

    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    // Pause GPU/CPU completely when Hero scrolls off-screen
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        if (isVisible && isTabVisible) {
          drawFrame();
          startLoop();
        } else if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
          lastTime = 0;
        }
      },
      { threshold: 0 }
    );
    io.observe(heroSection || canvas);

    // Pause on hidden browser tabs
    document.addEventListener('visibilitychange', () => {
      isTabVisible = !document.hidden;
      if (isTabVisible && isVisible) {
        drawFrame();
        startLoop();
      } else if (!isTabVisible && rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
        lastTime = 0;
      }
    });

    reducedMotionQuery.addEventListener?.('change', () => {
      drawFrame();
      startLoop();
    });

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    if (heroTextCol) ro.observe(heroTextCol);
    document.fonts?.ready?.then(resize);

    resize();
    startLoop();
  }

  document.addEventListener('DOMContentLoaded', initNetworkGlobe);
})();
