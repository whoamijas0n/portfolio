/**
 * Interactive Orthographic Network Globe — Obsidian Dossier
 * Zero-dependency Canvas 2D renderer with Fibonacci-sphere real continent lattice,
 * 12 crimson global telecom/BGP routing arcs anchored in Usulután, El Salvador
 * (13.34°N, 88.44°W), continuous auto-rotation, tactile pointer dragging with
 * inertia, and automatic off-screen IntersectionObserver pausing.
 */
(() => {
  'use strict';

  const DEG2RAD = Math.PI / 180;
  const RAD2DEG = 180 / Math.PI;

  // Simplified WGS84 continent polygons [lon, lat]
  const LAND_POLYGONS = [
    // North & Central America
    [[-168,66],[-162,70],[-140,70],[-125,70],[-110,68],[-95,69],[-82,65],[-78,61],
     [-64,60],[-55,52],[-60,46],[-67,44],[-71,42],[-75,38],[-76,35],[-81,31],
     [-80,25],[-82,26],[-84,30],[-90,29],[-97,26],[-97,20],[-90,21],[-87,21],
     [-88,16],[-83,15],[-83,10],[-78,8],[-80,8],[-85,10],[-90,14],[-95,16],
     [-105,19],[-110,24],[-114,31],[-117,32],[-122,37],[-124,42],[-124,48],
     [-132,54],[-140,60],[-152,60],[-162,55],[-166,60]],
    // Greenland
    [[-52,60],[-44,60],[-35,66],[-22,70],[-18,77],[-26,82],[-44,83],[-60,81],[-68,76],[-56,70],[-53,64]],
    // Caribbean
    [[-84,22],[-75,20],[-74,21],[-82,23]],
    // South America
    [[-78,9],[-72,11],[-62,10],[-50,1],[-35,-6],[-38,-14],[-40,-22],[-48,-26],
     [-53,-34],[-58,-38],[-65,-42],[-67,-50],[-69,-55],[-74,-52],[-73,-40],
     [-71,-30],[-71,-18],[-77,-12],[-81,-5],[-80,1],[-78,5]],
    // Europe
    [[-9,37],[-9,43],[-2,43],[-5,48],[2,51],[8,54],[10,58],[5,60],[10,64],[16,69],
     [28,71],[38,68],[42,66],[58,68],[60,55],[48,46],[40,44],[35,46],[29,41],
     [24,38],[20,39],[16,41],[14,45],[9,44],[4,43],[0,39],[-5,36]],
    // UK, Ireland, Iceland
    [[-6,50],[2,51],[1,55],[-2,58],[-6,57],[-5,53]],
    [[-10,52],[-6,52],[-6,55],[-10,55]],
    [[-24,64],[-14,64],[-14,66],[-24,66]],
    // Africa
    [[-17,15],[-16,21],[-10,30],[-6,35],[3,37],[11,37],[12,33],[20,32],[32,31],
     [35,24],[43,12],[51,11],[48,4],[41,-2],[40,-12],[35,-24],[28,-33],[18,-34],
     [14,-22],[12,-12],[9,-1],[9,4],[2,6],[-8,5],[-14,10]],
    // Madagascar
    [[44,-25],[47,-25],[50,-13],[48,-12],[44,-18]],
    // Asia
    [[27,41],[36,37],[35,32],[35,28],[44,13],[53,16],[59,22],[56,26],[50,29],
     [56,27],[66,25],[72,21],[77,8],[80,13],[88,22],[92,21],[98,16],[101,6],
     [104,1],[103,10],[109,13],[108,21],[116,23],[121,25],[122,31],[120,36],
     [126,38],[129,35],[129,40],[136,44],[141,52],[140,58],[155,60],[162,62],
     [172,66],[178,66],[160,70],[135,72],[105,76],[82,73],[68,72],[60,68],[58,54],[48,46],[39,42]],
    // Japan, Maritime SE Asia, Australia, New Zealand
    [[130,31],[136,34],[141,38],[145,44],[141,45],[139,38],[132,34]],
    [[96,5],[106,-6],[115,-8],[114,-7],[105,-5],[98,4]],
    [[109,1],[118,5],[117,-3],[110,-3]],
    [[120,14],[124,18],[126,7],[122,7]],
    [[132,-2],[142,-5],[150,-10],[143,-9],[135,-4]],
    [[114,-22],[122,-17],[130,-12],[136,-12],[142,-11],[146,-19],[153,-28],
     [150,-37],[141,-38],[136,-35],[129,-32],[122,-34],[115,-34],[113,-26]],
    [[167,-46],[172,-43],[178,-37],[174,-36],[170,-42]],
  ];

  // Global telecommunications & IXP nodes
  const NODES = {
    SV:  { id: 'SV',  lat:  13.34, lon:  -88.44, primary: true },
    MEX: { id: 'MEX', lat:  19.43, lon:  -99.13 },
    MIA: { id: 'MIA', lat:  25.76, lon:  -80.19 },
    IAD: { id: 'IAD', lat:  39.04, lon:  -77.48 },
    LAX: { id: 'LAX', lat:  34.05, lon: -118.24 },
    BOG: { id: 'BOG', lat:   4.71, lon:  -74.07 },
    GRU: { id: 'GRU', lat: -23.55, lon:  -46.63 },
    MAD: { id: 'MAD', lat:  40.42, lon:   -3.70 },
    LON: { id: 'LON', lat:  51.51, lon:   -0.13 },
    FRA: { id: 'FRA', lat:  50.11, lon:    8.68 },
    JNB: { id: 'JNB', lat: -26.20, lon:   28.05 },
    SIN: { id: 'SIN', lat:   1.35, lon:  103.82 },
    NRT: { id: 'NRT', lat:  35.68, lon:  139.69 },
    SYD: { id: 'SYD', lat: -33.87, lon:  151.21 },
  };

  // 12 crimson routing arcs covering all hemispheres (6 anchored in SV + 6 global transit links)
  const ARC_PAIRS = [
    ['SV', 'MEX'],
    ['SV', 'MIA'],
    ['SV', 'IAD'],
    ['SV', 'BOG'],
    ['SV', 'GRU'],
    ['SV', 'MAD'],
    ['IAD', 'LON'],
    ['LON', 'FRA'],
    ['MAD', 'JNB'],
    ['FRA', 'SIN'],
    ['SIN', 'SYD'],
    ['LAX', 'NRT'],
  ];

  function pointInPolygon(lon, lat, poly) {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const xi = poly[i][0];
      const yi = poly[i][1];
      const xj = poly[j][0];
      const yj = poly[j][1];
      if ((yi > lat) !== (yj > lat) && lon < ((xj - xi) * (lat - yi)) / ((yj - yi) || 1e-9) + xi) {
        inside = !inside;
      }
    }
    return inside;
  }

  function latLonToVec3(latDeg, lonDeg) {
    const lat = latDeg * DEG2RAD;
    const lon = lonDeg * DEG2RAD;
    const cosLat = Math.cos(lat);
    return [cosLat * Math.sin(lon), Math.sin(lat), cosLat * Math.cos(lon)];
  }

  function buildLandLattice() {
    const total = 4600;
    const golden = Math.PI * (3 - Math.sqrt(5));
    const pts = [];
    for (let i = 0; i < total; i++) {
      const y = 1 - (i / (total - 1)) * 2;
      const lat = Math.asin(y) * RAD2DEG;
      if (lat < -58 || lat > 83) continue;
      const lon = (((golden * i * RAD2DEG + 180) % 360) + 360) % 360 - 180;
      for (let p = 0; p < LAND_POLYGONS.length; p++) {
        if (pointInPolygon(lon, lat, LAND_POLYGONS[p])) {
          pts.push(latLonToVec3(lat, lon));
          break;
        }
      }
    }
    return pts;
  }

  function buildArcs() {
    return ARC_PAIRS.map(([fromId, toId], idx) => {
      const from = NODES[fromId];
      const to = NODES[toId];
      const start = latLonToVec3(from.lat, from.lon);
      const end = latLonToVec3(to.lat, to.lon);
      const dot = Math.max(-1, Math.min(1, start[0] * end[0] + start[1] * end[1] + start[2] * end[2]));
      const omega = Math.acos(dot);
      const sinOmega = Math.sin(omega) || 1;
      const steps = 36;
      const maxLift = 0.075 + Math.min(0.2, (omega / Math.PI) * 0.25);
      const samples = [];

      for (let s = 0; s <= steps; s++) {
        const t = s / steps;
        const a = Math.sin((1 - t) * omega) / sinOmega;
        const b = Math.sin(t * omega) / sinOmega;
        const lift = 1 + Math.sin(t * Math.PI) * maxLift;
        samples.push([
          (a * start[0] + b * end[0]) * lift,
          (a * start[1] + b * end[1]) * lift,
          (a * start[2] + b * end[2]) * lift,
        ]);
      }

      return {
        isPrimary: fromId === 'SV' || toId === 'SV',
        samples,
        speed: 0.14 + (idx % 4) * 0.032,
        phase: (idx * 0.17) % 1,
      };
    });
  }

  function initNetworkGlobe() {
    const canvas = document.getElementById('network-globe');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const coordsEl = document.getElementById('globe-coords');
    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    const landPoints = buildLandLattice();
    const nodeList = Object.values(NODES).map((n) => ({ ...n, vec: latLonToVec3(n.lat, n.lon) }));
    const homeNode = nodeList.find((n) => n.primary);
    const peerNodes = nodeList.filter((n) => !n.primary);
    const arcs = buildArcs();

    // Centered initially over Americas & Atlantic so El Salvador & links greet the visitor
    let rotY = -(-74 * DEG2RAD);
    let rotX = 16 * DEG2RAD;
    let velY = 0;
    let velX = 0;

    let isDragging = false;
    let lastX = 0;
    let lastY = 0;
    let isVisible = true;
    let rafId = null;
    let lastTime = 0;
    let elapsed = 0;

    let width = 460;
    let height = 460;
    let dpr = 1;

    function resize() {
      const rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      drawFrame();
    }

    function project(v, cx, cy, R) {
      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const x1 = v[0] * cosY + v[2] * sinY;
      const z1 = -v[0] * sinY + v[2] * cosY;

      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);
      const y2 = v[1] * cosX - z1 * sinX;
      const z2 = v[1] * sinX + z1 * cosX;

      return {
        x: cx + x1 * R,
        y: cy - y2 * R,
        z: z2,
      };
    }

    function drawGraticule(cx, cy, R) {
      ctx.strokeStyle = 'rgba(243, 239, 234, 0.045)';
      ctx.lineWidth = 0.75;

      for (let lat = -60; lat <= 60; lat += 30) {
        ctx.beginPath();
        let penDown = false;
        for (let lon = -180; lon <= 180; lon += 10) {
          const p = project(latLonToVec3(lat, lon), cx, cy, R);
          if (p.z > 0) {
            if (!penDown) {
              ctx.moveTo(p.x, p.y);
              penDown = true;
            } else {
              ctx.lineTo(p.x, p.y);
            }
          } else {
            penDown = false;
          }
        }
        ctx.stroke();
      }

      for (let lon = -180; lon < 180; lon += 30) {
        ctx.beginPath();
        let penDown = false;
        for (let lat = -80; lat <= 80; lat += 8) {
          const p = project(latLonToVec3(lat, lon), cx, cy, R);
          if (p.z > 0) {
            if (!penDown) {
              ctx.moveTo(p.x, p.y);
              penDown = true;
            } else {
              ctx.lineTo(p.x, p.y);
            }
          } else {
            penDown = false;
          }
        }
        ctx.stroke();
      }
    }

    function drawFrame() {
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.5;
      const R = Math.min(width, height) * 0.435;

      // Subtle atmospheric halo (restrained matte charcoal + faint crimson horizon graze)
      const halo = ctx.createRadialGradient(cx, cy, R * 0.72, cx, cy, R * 1.18);
      halo.addColorStop(0, 'rgba(200, 50, 40, 0.075)');
      halo.addColorStop(0.65, 'rgba(20, 20, 23, 0.04)');
      halo.addColorStop(1, 'rgba(11, 11, 13, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(cx, cy, R * 1.18, 0, Math.PI * 2);
      ctx.fill();

      // Matte sphere body with directional charcoal lighting
      const sphereGrad = ctx.createRadialGradient(cx - R * 0.34, cy - R * 0.32, R * 0.08, cx, cy, R);
      sphereGrad.addColorStop(0, '#1a1a20');
      sphereGrad.addColorStop(0.58, '#111115');
      sphereGrad.addColorStop(1, '#09090b');
      ctx.fillStyle = sphereGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, R, 0, Math.PI * 2);
      ctx.fill();

      // Crisp 1px horizon outline
      ctx.strokeStyle = 'rgba(243, 239, 234, 0.14)';
      ctx.lineWidth = 1;
      ctx.stroke();

      drawGraticule(cx, cy, R);

      // Land lattice dots
      for (let i = 0; i < landPoints.length; i++) {
        const p = project(landPoints[i], cx, cy, R);
        if (p.z <= 0) {
          ctx.fillStyle = 'rgba(166, 162, 155, 0.12)';
          ctx.fillRect(p.x - 0.65, p.y - 0.65, 1.3, 1.3);
        } else {
          const alpha = 0.28 + p.z * 0.64;
          const rad = 1.05 + p.z * 0.85;
          ctx.fillStyle = `rgba(243, 239, 234, ${alpha.toFixed(2)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // 12 Crimson geodesic routing arcs + gliding packets
      for (let a = 0; a < arcs.length; a++) {
        const arc = arcs[a];
        const pts = arc.samples.map((v) => project(v, cx, cy, R));

        ctx.beginPath();
        let penDown = false;
        for (let s = 0; s < pts.length; s++) {
          if (pts[s].z > -0.06) {
            if (!penDown) {
              ctx.moveTo(pts[s].x, pts[s].y);
              penDown = true;
            } else {
              ctx.lineTo(pts[s].x, pts[s].y);
            }
          } else {
            penDown = false;
          }
        }
        ctx.strokeStyle = arc.isPrimary ? 'rgba(200, 50, 40, 0.48)' : 'rgba(200, 50, 40, 0.30)';
        ctx.lineWidth = arc.isPrimary ? 1.25 : 0.95;
        ctx.stroke();

        // Moving signal pulse + short 3-step trail
        const t = (elapsed * arc.speed + arc.phase) % 1;
        const headIdx = Math.min(pts.length - 1, Math.floor(t * (pts.length - 1)));
        for (let trail = 0; trail < 3; trail++) {
          const idx = headIdx - trail;
          if (idx < 0) continue;
          const pt = pts[idx];
          if (pt.z > 0) {
            const alpha = trail === 0 ? 0.95 : trail === 1 ? 0.52 : 0.24;
            const radius = trail === 0 ? (arc.isPrimary ? 2.4 : 2.0) : 1.4;
            ctx.fillStyle = `rgba(224, 107, 98, ${alpha})`;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, radius, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

      // Peer IXP markers
      ctx.font = '500 10px "JetBrains Mono", ui-monospace, monospace';
      for (let i = 0; i < peerNodes.length; i++) {
        const node = peerNodes[i];
        const p = project(node.vec, cx, cy, R);
        if (p.z <= 0.1) continue;

        ctx.fillStyle = 'rgba(243, 239, 234, 0.88)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2);
        ctx.fill();

        if (p.z > 0.36) {
          ctx.fillStyle = 'rgba(166, 162, 155, 0.85)';
          ctx.fillText(node.id, p.x + 6, p.y + 3);
        }
      }

      // Home node: Usulután, El Salvador (crimson beacon)
      if (homeNode) {
        const hp = project(homeNode.vec, cx, cy, R);
        if (hp.z > 0) {
          const pulse = (elapsed * 0.55) % 1;
          const ringR = 4.5 + pulse * 14;
          const ringA = (1 - pulse) * 0.55;
          ctx.strokeStyle = `rgba(200, 50, 40, ${ringA.toFixed(2)})`;
          ctx.lineWidth = 1.25;
          ctx.beginPath();
          ctx.arc(hp.x, hp.y, ringR, 0, Math.PI * 2);
          ctx.stroke();

          ctx.fillStyle = '#c83228';
          ctx.beginPath();
          ctx.arc(hp.x, hp.y, 4.3, 0, Math.PI * 2);
          ctx.fill();

          ctx.strokeStyle = '#f3efea';
          ctx.lineWidth = 1.25;
          ctx.stroke();

          ctx.fillStyle = '#f3efea';
          ctx.fillText('SV', hp.x + 8, hp.y + 3);
        }
      }

      if (coordsEl) {
        const curLon = (((-rotY * RAD2DEG + 180) % 360) + 360) % 360 - 180;
        const curLat = rotX * RAD2DEG;
        const latHem = curLat >= 0 ? 'N' : 'S';
        const lonHem = curLon >= 0 ? 'E' : 'W';
        coordsEl.textContent = `${Math.abs(curLat).toFixed(1)}°${latHem}  ${Math.abs(curLon).toFixed(1)}°${lonHem}`;
      }
    }

    function tick(now) {
      if (!isVisible) {
        rafId = null;
        lastTime = 0;
        return;
      }

      if (!lastTime) lastTime = now;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const gentleScale = reducedMotionQuery.matches ? 0.35 : 1;

      if (!isDragging) {
        elapsed += dt * gentleScale;
        rotY -= dt * 0.16 * gentleScale;
        rotY += velY;
        rotX = Math.max(-0.55, Math.min(0.75, rotX + velX));
        velY *= 0.93;
        velX *= 0.9;
        if (Math.abs(velY) < 0.00008) velY = 0;
        if (Math.abs(velX) < 0.00008) velX = 0;
      } else {
        elapsed += dt * gentleScale;
      }

      drawFrame();
      rafId = requestAnimationFrame(tick);
    }

    function startLoop() {
      if (rafId === null && isVisible) {
        lastTime = 0;
        rafId = requestAnimationFrame(tick);
      }
    }

    // Tactile inertial drag (mouse, trackpad, touch)
    canvas.addEventListener('pointerdown', (e) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      velY = 0;
      velX = 0;
      canvas.setPointerCapture(e.pointerId);
      canvas.classList.add('is-dragging');
      startLoop();
    });

    canvas.addEventListener('pointermove', (e) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      velY = dx * 0.0055;
      velX = dy * 0.0045;
      rotY += velY;
      rotX = Math.max(-0.55, Math.min(0.75, rotX + velX));
      drawFrame();
    });

    function endDrag(e) {
      if (!isDragging) return;
      isDragging = false;
      canvas.classList.remove('is-dragging');
      if (canvas.hasPointerCapture?.(e.pointerId)) {
        canvas.releasePointerCapture(e.pointerId);
      }
      startLoop();
    }

    canvas.addEventListener('pointerup', endDrag);
    canvas.addEventListener('pointercancel', endDrag);

    // Pause automatically when Hero scrolls off-screen to keep CPU/GPU at 0%
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        if (isVisible) {
          drawFrame();
          startLoop();
        } else if (rafId !== null) {
          cancelAnimationFrame(rafId);
          rafId = null;
          lastTime = 0;
        }
      },
      { threshold: 0.02 }
    );
    io.observe(canvas);

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    resize();
    startLoop();
  }

  document.addEventListener('DOMContentLoaded', initNetworkGlobe);
})();
