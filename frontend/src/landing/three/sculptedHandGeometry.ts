import * as THREE from "three";

/**
 * Procedural Anatomical Sculptor — "The Circle of Belonging"
 *
 * Generates a single seamless, museum-grade organic 3D human hand using a
 * Signed Distance Field (SDF) built from tapered bone capsules (sdRoundCone),
 * arched palm volume, thenar/hypothenar pads, subtle dorsal tendon ridges,
 * and five articulated fingers gracefully curled to hold the next hand's wrist.
 *
 * Extraction uses Dual Surface Nets (watertight quad→tri topology) followed by
 * volume-preserving Taubin smoothing, exact SDF gradient normals, and baked
 * SDF Ambient Occlusion vertex colors — zero blocky seams, zero external files,
 * 100% compatible with vite-plugin-singlefile.
 */

type Vec3 = [number, number, number];

// ── Smooth Boolean & SDF Primitives ─────────────────────────────────────────

function smin(a: number, b: number, k: number): number {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

function smax(a: number, b: number, k: number): number {
  return -smin(-a, -b, k);
}

/** Tapered rounded capsule (bone / phalanx / forearm). */
function sdRoundCone(
  px: number, py: number, pz: number,
  ax: number, ay: number, az: number,
  bx: number, by: number, bz: number,
  r1: number, r2: number
): number {
  const bax = bx - ax;
  const bay = by - ay;
  const baz = bz - az;
  const l2 = bax * bax + bay * bay + baz * baz;
  const rr = r1 - r2;
  const a2 = l2 - rr * rr;
  const il2 = 1.0 / Math.max(l2, 1e-6);

  const pax = px - ax;
  const pay = py - ay;
  const paz = pz - az;
  const y = pax * bax + pay * bay + paz * baz;
  const z = y - l2;

  const xx = pax * l2 - bax * y;
  const xy = pay * l2 - bay * y;
  const xz = paz * l2 - baz * y;
  const x2 = xx * xx + xy * xy + xz * xz;
  const y2 = y * y * l2;
  const z2 = z * z * l2;

  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) {
    return Math.sqrt(x2 + z2) * il2 - r2;
  }
  if (Math.sign(y) * a2 * y2 < k) {
    return Math.sqrt(x2 + y2) * il2 - r1;
  }
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}

/** Approximate smooth ellipsoid (muscle pads / palm sculpting). */
function sdEllipsoid(
  px: number, py: number, pz: number,
  cx: number, cy: number, cz: number,
  rx: number, ry: number, rz: number
): number {
  const x = (px - cx) / rx;
  const y = (py - cy) / ry;
  const z = (pz - cz) / rz;
  const k0 = Math.sqrt(x * x + y * y + z * z);
  if (k0 < 1e-6) return -Math.min(rx, ry, rz);
  const x2 = x / rx;
  const y2 = y / ry;
  const z2 = z / rz;
  const k1 = Math.sqrt(x2 * x2 + y2 * y2 + z2 * z2);
  return (k0 * (k0 - 1.0)) / Math.max(k1, 1e-6);
}

interface SegmentDef {
  a: Vec3;
  b: Vec3;
  r1: number;
  r2: number;
}

interface FingerChain {
  segments: SegmentDef[];
  blendK: number;
}

/**
 * Helper to build a 3-phalanx articulated finger curving naturally around
 * the neighbor's wrist cylinder located at local (0, wristY, 0).
 */
function buildGrippingFinger(
  mcp: Vec3,
  spreadX: number,
  lengths: [number, number, number],
  radii: [number, number, number, number],
  anglesDeg: [number, number, number],
  wristY: number
): FingerChain {
  const toRad = Math.PI / 180;
  let cx = mcp[0];
  let cy = mcp[1];
  let cz = mcp[2];
  let pitch = 0; // rotation from +Y toward -Z (curling inward over neighbor's wrist)
  const segments: SegmentDef[] = [];

  for (let i = 0; i < 3; i++) {
    pitch += anglesDeg[i] * toRad;
    const len = lengths[i];
    const ny = cy + Math.cos(pitch) * len;
    const nz = cz - Math.sin(pitch) * len;
    // Slight inward fan so fingertips embrace the wrist harmoniously
    const nx = cx + spreadX * (i === 0 ? 0.5 : i === 1 ? 0.15 : -0.15) * (len / 0.5);
    segments.push({
      a: [cx, cy, cz],
      b: [nx, ny, nz],
      r1: radii[i],
      r2: radii[i + 1],
    });
    cx = nx;
    cy = ny;
    cz = nz;
  }

  // Keep reference clear of wristY warning if tuned
  void wristY;
  return { segments, blendK: 0.042 };
}

/**
 * Creates the hand SDF for a right hand anchored with its wrist center at
 * local (0, 0, 0), palm extending along +Y, dorsal side toward +Z, palmar
 * gripping side toward -Z, thumb on +X, pinky on -X.
 *
 * Designed specifically to cradle the NEXT hand's wrist center at (0, chordLen, 0).
 */
function createHandSDF(chordLen: number) {
  // Wrist center of the NEXT hand sits exactly at (0, chordLen, 0)
  // Radius of each wrist is ~0.23 (width) x ~0.165 (thickness).
  // So palm + knuckles reach slightly toward the wrist, dorsal side sits up at
  // z ≈ +0.26, and fingers curl cleanly OVER the front-top & wrap snugly down
  // around the wrist at z ≈ -0.18..+0.26 with a crisp visible shadow gap!

  const palmTop = chordLen - 0.78; // ~1.595 — places knuckles close enough for a true wrap grip

  // Build 4 anatomically proportioned, softly elongated sculptural fingers
  // arching cleanly OVER the neighbor's wrist at (0, chordLen, 0) and curving
  // unmistakably around its far side. Slight fingertip thickness keeps mobile silky.
  const indexFinger = buildGrippingFinger(
    [0.27, palmTop - 0.04, 0.14],
    0.018,
    [0.44, 0.34, 0.25],
    [0.092, 0.078, 0.069, 0.058],
    [-4, 40, 68],
    chordLen
  );

  const middleFinger = buildGrippingFinger(
    [0.09, palmTop + 0.02, 0.17],
    0.005,
    [0.48, 0.36, 0.26],
    [0.096, 0.081, 0.072, 0.060],
    [-6, 40, 70],
    chordLen
  );

  const ringFinger = buildGrippingFinger(
    [-0.10, palmTop - 0.03, 0.15],
    -0.010,
    [0.45, 0.34, 0.25],
    [0.090, 0.076, 0.067, 0.056],
    [-4, 40, 68],
    chordLen
  );

  const pinkyFinger = buildGrippingFinger(
    [-0.27, palmTop - 0.13, 0.11],
    -0.024,
    [0.39, 0.30, 0.22],
    [0.080, 0.068, 0.060, 0.050],
    [-2, 38, 64],
    chordLen
  );

  // Opposing sculpted thumb curving out clearly along +X and cradling the neighbor wrist
  const thumbSegments: SegmentDef[] = [
    { a: [0.31, 0.72, 0.04], b: [0.58, 1.24, 0.02], r1: 0.158, r2: 0.112 },
    { a: [0.58, 1.24, 0.02], b: [0.54, 1.82, -0.06], r1: 0.108, r2: 0.088 },
    { a: [0.54, 1.82, -0.06], b: [0.22, chordLen - 0.08, -0.16], r1: 0.085, r2: 0.066 },
  ];

  // Forearm & wrist core (tucked smoothly under the gripping fingers — NO chopped stump!)
  const armBase: SegmentDef = { a: [0.0, -0.16, 0.0], b: [0.0, 0.20, 0.0], r1: 0.165, r2: 0.172 };
  const wristCore: SegmentDef = { a: [0.0, 0.20, 0.0], b: [0.0, 0.62, 0.02], r1: 0.172, r2: 0.215 };

  // Metacarpal rays forming a real arched human palm (NOT a flat extruded slab!)
  const palmRays: SegmentDef[] = [
    { a: [0.18, 0.56, 0.02], b: [0.27, palmTop - 0.04, 0.13], r1: 0.142, r2: 0.112 },
    { a: [0.06, 0.54, 0.03], b: [0.09, palmTop + 0.02, 0.16], r1: 0.152, r2: 0.116 },
    { a: [-0.07, 0.54, 0.02], b: [-0.10, palmTop - 0.03, 0.14], r1: 0.146, r2: 0.110 },
    { a: [-0.18, 0.58, 0.00], b: [-0.27, palmTop - 0.13, 0.10], r1: 0.130, r2: 0.098 },
  ];

  // Finger groups kept tight (small smin k between neighboring fingers) so
  // every finger reads crisply separated even from a distance.
  const fingerChains = [indexFinger, middleFinger, ringFinger, pinkyFinger];

  return (px: number, py: number, pz: number): number => {
    // Soft anatomical wrist flattening (wider in X, slimmer in Z)
    const zWristScale = py < 0.55 ? 1.28 : 1.0 + 0.28 * Math.max(0, 1 - (py - 0.55) / 0.65);

    // 1. Forearm & wrist
    let dArm = sdRoundCone(px, py, pz * zWristScale, armBase.a[0], armBase.a[1], armBase.a[2], armBase.b[0], armBase.b[1], armBase.b[2], armBase.r1, armBase.r2);
    const dWrist = sdRoundCone(px, py, pz * zWristScale, wristCore.a[0], wristCore.a[1], wristCore.a[2], wristCore.b[0], wristCore.b[1], wristCore.b[2], wristCore.r1, wristCore.r2);
    dArm = smin(dArm, dWrist, 0.12);

    // Soft rounded wrist termination (no sharp amputated edge peeking past gripping fingers!)
    dArm = smin(dArm, sdRoundCone(px, py, pz * zWristScale, 0, -0.14, 0, 0, 0.04, 0, 0.145, 0.165), 0.06);
    const softCut = -(py + 0.29);
    dArm = smax(dArm, softCut, 0.09);

    // 2. Palm metacarpal volume (convex dorsal arch, gentle palmar hollow)
    let dPalm = 10.0;
    for (let i = 0; i < palmRays.length; i++) {
      const m = palmRays[i];
      // Slight palm flattening along Z for authentic skeletal thinness
      const dm = sdRoundCone(
        px, py, pz * 1.18,
        m.a[0], m.a[1], m.a[2] * 1.18,
        m.b[0], m.b[1], m.b[2] * 1.18,
        m.r1, m.r2
      );
      dPalm = i === 0 ? dm : smin(dPalm, dm, 0.11);
    }

    // Soft sculpted palm core pad bridging metacarpals
    const dPalmArch = sdEllipsoid(px, py, pz, 0.02, 1.06, 0.05, 0.37, 0.54, 0.155);
    dPalm = smin(dPalm, dPalmArch, 0.12);

    // Thenar (thumb muscle pad) & hypothenar (ulnar palm cushion)
    const dThenar = sdEllipsoid(px, py, pz, 0.28, 0.88, -0.04, 0.19, 0.30, 0.14);
    const dHypo = sdEllipsoid(px, py, pz, -0.26, 0.90, -0.03, 0.15, 0.31, 0.12);
    dPalm = smin(dPalm, dThenar, 0.11);
    dPalm = smin(dPalm, dHypo, 0.10);

    // Combine forearm + wrist + palm smoothly
    let d = smin(dArm, dPalm, 0.14);

    // 3. Thumb blended into radial thenar pad
    let dThumb = 10.0;
    for (let i = 0; i < thumbSegments.length; i++) {
      const s = thumbSegments[i];
      const ds = sdRoundCone(px, py, pz, s.a[0], s.a[1], s.a[2], s.b[0], s.b[1], s.b[2], s.r1, s.r2);
      dThumb = i === 0 ? ds : smin(dThumb, ds, 0.045);
    }
    d = smin(d, dThumb, 0.085);

    // 4. Four gripping fingers — tight inter-finger union (0.016) preserves crisp separation!
    let dFingers = 10.0;
    for (let f = 0; f < fingerChains.length; f++) {
      const chain = fingerChains[f];
      let df = 10.0;
      for (let sIdx = 0; sIdx < chain.segments.length; sIdx++) {
        const s = chain.segments[sIdx];
        const ds = sdRoundCone(px, py, pz, s.a[0], s.a[1], s.a[2], s.b[0], s.b[1], s.b[2], s.r1, s.r2);
        df = sIdx === 0 ? ds : smin(df, ds, chain.blendK);
      }
      dFingers = f === 0 ? df : smin(dFingers, df, 0.014);
    }

    // Smooth knuckle junction blending fingers into the palm without webbing too far up
    d = smin(d, dFingers, 0.055);

    return d;
  };
}

// ── Dual Surface Nets Isosurface Extractor ──────────────────────────────────

const CUBE_EDGES: [number, number][] = [
  [0, 1], [1, 3], [3, 2], [2, 0],
  [4, 5], [5, 7], [7, 6], [6, 4],
  [0, 4], [1, 5], [2, 6], [3, 7],
];

const CUBE_CORNERS: [number, number, number][] = [
  [0, 0, 0], [1, 0, 0], [0, 1, 0], [1, 1, 0],
  [0, 0, 1], [1, 0, 1], [0, 1, 1], [1, 1, 1],
];

function extractSurfaceNets(
  sdf: (x: number, y: number, z: number) => number,
  boundsMin: Vec3,
  boundsMax: Vec3,
  step: number
): THREE.BufferGeometry {
  const nx = Math.ceil((boundsMax[0] - boundsMin[0]) / step) + 1;
  const ny = Math.ceil((boundsMax[1] - boundsMin[1]) / step) + 1;
  const nz = Math.ceil((boundsMax[2] - boundsMin[2]) / step) + 1;

  // Evaluate scalar field on grid
  const field = new Float32Array(nx * ny * nz);
  const idx = (x: number, y: number, z: number) => x + nx * (y + ny * z);

  for (let z = 0; z < nz; z++) {
    const wz = boundsMin[2] + z * step;
    for (let y = 0; y < ny; y++) {
      const wy = boundsMin[1] + y * step;
      const base = nx * (y + ny * z);
      for (let x = 0; x < nx; x++) {
        field[base + x] = sdf(boundsMin[0] + x * step, wy, wz);
      }
    }
  }

  // Vertex index map for active cells
  const cellToVert = new Int32Array(nx * ny * nz);
  cellToVert.fill(-1);

  const positions: number[] = [];
  const cornerVals = new Float32Array(8);

  // Place one surface vertex per sign-changing cell (average of edge crossings)
  for (let z = 0; z < nz - 1; z++) {
    for (let y = 0; y < ny - 1; y++) {
      for (let x = 0; x < nx - 1; x++) {
        let mask = 0;
        for (let c = 0; c < 8; c++) {
          const [dx, dy, dz] = CUBE_CORNERS[c];
          const val = field[idx(x + dx, y + dy, z + dz)];
          cornerVals[c] = val;
          if (val < 0) mask |= 1 << c;
        }
        if (mask === 0 || mask === 255) continue;

        let ex = 0;
        let ey = 0;
        let ez = 0;
        let count = 0;

        for (let e = 0; e < 12; e++) {
          const [c0, c1] = CUBE_EDGES[e];
          const v0 = cornerVals[c0];
          const v1 = cornerVals[c1];
          if ((v0 < 0) === (v1 < 0)) continue;
          const t = v0 / (v0 - v1);
          const p0 = CUBE_CORNERS[c0];
          const p1 = CUBE_CORNERS[c1];
          ex += p0[0] + t * (p1[0] - p0[0]);
          ey += p0[1] + t * (p1[1] - p0[1]);
          ez += p0[2] + t * (p1[2] - p0[2]);
          count++;
        }

        if (count === 0) continue;
        const vertIndex = positions.length / 3;
        cellToVert[idx(x, y, z)] = vertIndex;
        positions.push(
          boundsMin[0] + (x + ex / count) * step,
          boundsMin[1] + (y + ey / count) * step,
          boundsMin[2] + (z + ez / count) * step
        );
      }
    }
  }

  const indices: number[] = [];

  const emitQuad = (a: number, b: number, c: number, d: number, flip: boolean) => {
    if (a < 0 || b < 0 || c < 0 || d < 0) return;
    if (flip) {
      indices.push(a, c, b, a, d, c);
    } else {
      indices.push(a, b, c, a, c, d);
    }
  };

  // Emit quads for each sign-changing interior grid edge along X, Y, Z
  for (let z = 1; z < nz - 1; z++) {
    for (let y = 1; y < ny - 1; y++) {
      for (let x = 1; x < nx - 1; x++) {
        const v0 = field[idx(x, y, z)] < 0;

        // X edge
        const vx = field[idx(x + 1, y, z)] < 0;
        if (v0 !== vx && x < nx - 1) {
          emitQuad(
            cellToVert[idx(x, y - 1, z - 1)],
            cellToVert[idx(x, y, z - 1)],
            cellToVert[idx(x, y, z)],
            cellToVert[idx(x, y - 1, z)],
            !v0
          );
        }

        // Y edge
        const vy = field[idx(x, y + 1, z)] < 0;
        if (v0 !== vy && y < ny - 1) {
          emitQuad(
            cellToVert[idx(x - 1, y, z - 1)],
            cellToVert[idx(x - 1, y, z)],
            cellToVert[idx(x, y, z)],
            cellToVert[idx(x, y, z - 1)],
            !v0
          );
        }

        // Z edge
        const vz = field[idx(x, y, z + 1)] < 0;
        if (v0 !== vz && z < nz - 1) {
          emitQuad(
            cellToVert[idx(x - 1, y - 1, z)],
            cellToVert[idx(x, y - 1, z)],
            cellToVert[idx(x, y, z)],
            cellToVert[idx(x - 1, y, z)],
            !v0
          );
        }
      }
    }
  }

  // ── 2 iterations of Taubin volume-preserving smoothing (zero finger shrinkage!) ──
  const vertCount = positions.length / 3;
  const posArr = new Float32Array(positions);
  const accum = new Float32Array(positions.length);
  const counts = new Uint16Array(vertCount);

  const smoothPass = (lambda: number) => {
    accum.fill(0);
    counts.fill(0);
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i];
      const b = indices[i + 1];
      const c = indices[i + 2];
      const pairs = [
        [a, b], [b, c], [c, a],
      ];
      for (const [u, v] of pairs) {
        accum[u * 3] += posArr[v * 3];
        accum[u * 3 + 1] += posArr[v * 3 + 1];
        accum[u * 3 + 2] += posArr[v * 3 + 2];
        counts[u]++;
        accum[v * 3] += posArr[u * 3];
        accum[v * 3 + 1] += posArr[u * 3 + 1];
        accum[v * 3 + 2] += posArr[u * 3 + 2];
        counts[v]++;
      }
    }
    for (let v = 0; v < vertCount; v++) {
      const c = counts[v];
      if (c === 0) continue;
      const ox = posArr[v * 3];
      const oy = posArr[v * 3 + 1];
      const oz = posArr[v * 3 + 2];
      posArr[v * 3] = ox + lambda * (accum[v * 3] / c - ox);
      posArr[v * 3 + 1] = oy + lambda * (accum[v * 3 + 1] / c - oy);
      posArr[v * 3 + 2] = oz + lambda * (accum[v * 3 + 2] / c - oz);
    }
  };

  smoothPass(0.45);
  smoothPass(-0.47);
  smoothPass(0.40);
  smoothPass(-0.41);
  smoothPass(0.24);

  // ── Exact SDF Gradient Normals + Baked Ambient Occlusion ──
  const normals = new Float32Array(positions.length);
  const colors = new Float32Array(positions.length);
  const eps = 0.012;

  for (let v = 0; v < vertCount; v++) {
    const px = posArr[v * 3];
    const py = posArr[v * 3 + 1];
    const pz = posArr[v * 3 + 2];

    const gx = sdf(px + eps, py, pz) - sdf(px - eps, py, pz);
    const gy = sdf(px, py + eps, pz) - sdf(px, py - eps, pz);
    const gz = sdf(px, py, pz + eps) - sdf(px, py, pz - eps);
    const len = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
    const nxv = gx / len;
    const nyv = gy / len;
    const nzv = gz / len;

    normals[v * 3] = nxv;
    normals[v * 3 + 1] = nyv;
    normals[v * 3 + 2] = nzv;

    // 4-step SDF Ambient Occlusion for crisp museum crevice shadows
    let occ = 0;
    let sca = 1.0;
    const steps = [0.06, 0.14, 0.24, 0.36];
    for (let s = 0; s < steps.length; s++) {
      const h = steps[s];
      const sd = sdf(px + nxv * h, py + nyv * h, pz + nzv * h);
      occ += (h - sd) * sca;
      sca *= 0.65;
    }
    const ao = Math.max(0.46, Math.min(1.0, 1.0 - 1.35 * occ));
    colors[v * 3] = ao;
    colors[v * 3 + 1] = ao;
    colors[v * 3 + 2] = ao;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
  geo.setAttribute("normal", new THREE.BufferAttribute(normals, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeBoundingSphere();
  return geo;
}

/**
 * Generates the reusable sculpted hand BufferGeometry tailored to wrap around
 * the next hand's wrist center located exactly at local (0, chordLen, 0).
 */
export function buildSculptedHandGeometry(
  chordLen: number,
  highDetail: boolean
): THREE.BufferGeometry {
  const sdf = createHandSDF(chordLen);
  const step = highDetail ? 0.042 : 0.060;
  return extractSurfaceNets(
    sdf,
    [-0.66, -0.40, -0.62],
    [0.86, chordLen + 0.36, 0.54],
    step
  );
}
