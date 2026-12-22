import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { HAND_RIGHT_GLB_BASE64 } from "../assets/handRightGlbBase64";

export type HandMaterialFinish = "ivory" | "orange" | "gold";
export type HandPosePreset = "sculptural-poise" | "gentle-grip";

export interface BuiltSculptedHand {
  group: THREE.Group;
  dispose: () => void;
}

/** Decodes embedded base64 GLB bytes into an ArrayBuffer (zero HTTP fetches). */
function decodeBase64ToArrayBuffer(b64: string): ArrayBuffer {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

/**
 * Generates a delicate procedural ceramic/anodized skin micro-grain bump texture.
 */
export function createSculptureMicroTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const img = ctx.createImageData(size, size);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const v = 122 + Math.floor(Math.random() * 12);
      d[i] = v;
      d[i + 1] = v;
      d[i + 2] = v;
      d[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.needsUpdate = true;
  return tex;
}

/** Distance from P to segment AB + clamped parameter t ∈ [0, 1]. */
function pointToSegmentDist(
  p: THREE.Vector3,
  a: THREE.Vector3,
  b: THREE.Vector3
): { dist: number; t: number } {
  const abx = b.x - a.x;
  const aby = b.y - a.y;
  const abz = b.z - a.z;
  const len2 = abx * abx + aby * aby + abz * abz;
  let t = 0;
  if (len2 > 1e-10) {
    t = ((p.x - a.x) * abx + (p.y - a.y) * aby + (p.z - a.z) * abz) / len2;
    t = Math.max(0, Math.min(1, t));
  }
  const dx = p.x - (a.x + abx * t);
  const dy = p.y - (a.y + aby * t);
  const dz = p.z - (a.z + abz * t);
  return { dist: Math.sqrt(dx * dx + dy * dy + dz * dz), t };
}

/**
 * Builds a clean, curved almond-shaped fingernail plate in REST-space coordinates
 * mapped directly to a raycasted dorsal fingertip surface, then returns a BufferGeometry
 * suitable for parenting directly to the corresponding `*-phalanx-distal` bone.
 */
function buildCurvedNailPlate(
  length: number,
  width: number,
  archHeight: number,
  thickness: number
): THREE.BufferGeometry {
  const segU = 10;
  const segV = 10;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let layer = 0; layer < 2; layer++) {
    const zBase = layer === 0 ? thickness : 0;
    for (let iv = 0; iv <= segV; iv++) {
      const v = iv / segV; // 0 = cuticle base, 1 = free tip
      // Softly rounded human oval nail contour (no pointy teardrop!)
      const uT = (v - 0.5) * 2; // -1..+1
      const wEnv = Math.pow(Math.max(0.08, 1 - uT * uT * 0.78), 0.42);
      const halfW = width * 0.46 * wEnv;
      // Gentle longitudinal curve following the fingertip pad
      const longCurve = -Math.pow(Math.max(0, v - 0.35), 1.8) * archHeight * 0.9;

      for (let iu = 0; iu <= segU; iu++) {
        const u = (iu / segU) * 2 - 1; // -1..+1
        const x = u * halfW;
        const y = (v - 0.32) * length;
        const crown = Math.pow(Math.max(0, 1 - u * u), 0.75) * archHeight;
        const z = zBase + crown + longCurve;
        positions.push(x, y, z);
        uvs.push(iu / segU, v);
      }
    }
  }

  const stride = segU + 1;
  const layerVerts = (segV + 1) * stride;

  // Top face (+Z outward)
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * stride + iu;
      const b = a + 1;
      const c = a + stride + 1;
      const d = a + stride;
      indices.push(a, b, c, a, c, d);
    }
  }

  // Bottom face
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = layerVerts + iv * stride + iu;
      const b = a + 1;
      const c = a + stride + 1;
      const d = a + stride;
      indices.push(a, c, b, a, d, c);
    }
  }

  // Perimeter rim
  const edge = (o0: number, i0: number, o1: number, i1: number) => {
    indices.push(o0, i0, i1, o0, i1, o1);
  };
  for (let iu = 0; iu < segU; iu++) {
    edge(iu, layerVerts + iu, iu + 1, layerVerts + iu + 1);
    const oTip = segV * stride + iu;
    edge(oTip + 1, layerVerts + oTip + 1, oTip, layerVerts + oTip);
  }
  for (let iv = 0; iv < segV; iv++) {
    const l0 = iv * stride;
    const l1 = (iv + 1) * stride;
    edge(l1, layerVerts + l1, l0, layerVerts + l0);
    const r0 = iv * stride + segU;
    const r1 = (iv + 1) * stride + segU;
    edge(r0, layerVerts + r0, r1, layerVerts + r1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Loads the MIT-licensed Blender-sculpted WebXR right hand GLB (`generic-hand/right.glb`),
 * preserves its clean Blender normals & GPU SkinnedMesh topology, adds subtle
 * palmar-crease & joint-cavity AO vertex shading in rest space, mounts 5 sculpted
 * almond fingernails directly to the distal finger bones, and poses the 25-bone rig
 * using smooth physiological rotations.
 *
 * Asset license: MIT — Copyright (c) 2019 Amazon (@webxr-input-profiles/assets).
 * See frontend/src/landing/assets/HAND_MODEL_LICENSE.md.
 */
export async function buildAnatomicalHand(options: {
  finish: HandMaterialFinish;
  pose: HandPosePreset;
  microTexture: THREE.Texture;
}): Promise<BuiltSculptedHand> {
  const loader = new GLTFLoader();
  const buffer = decodeBase64ToArrayBuffer(HAND_RIGHT_GLB_BASE64);

  const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
    loader.parse(buffer, "", resolve, reject);
  });

  const disposables: { dispose: () => void }[] = [];

  let skinnedMesh: THREE.SkinnedMesh | null = null;
  const bones = new Map<string, THREE.Bone>();

  gltf.scene.traverse((obj) => {
    if ((obj as THREE.SkinnedMesh).isSkinnedMesh) {
      skinnedMesh = obj as THREE.SkinnedMesh;
    }
    if ((obj as THREE.Bone).isBone) {
      bones.set(obj.name, obj as THREE.Bone);
    }
  });

  if (!skinnedMesh) {
    throw new Error("Hand GLB missing SkinnedMesh.");
  }

  const mesh = skinnedMesh as THREE.SkinnedMesh;
  mesh.frustumCulled = false;
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  // Clone geometry so each material/pose instance keeps independent vertex shading
  const geo = mesh.geometry.clone();
  mesh.geometry = geo;
  disposables.push(geo);

  // ── Subtle Rest-Space Palmar Crease & Knuckle Cavity AO (preserves clean Blender normals!) ──
  gltf.scene.updateMatrixWorld(true);
  const restPos = geo.attributes.position as THREE.BufferAttribute;
  const restNorm = geo.attributes.normal as THREE.BufferAttribute;
  const colors = new Float32Array(restPos.count * 3);

  const getRestBone = (name: string) => {
    const b = bones.get(name);
    if (!b) return null;
    // Convert world bone origin into mesh local space
    const wp = b.getWorldPosition(new THREE.Vector3());
    return mesh.worldToLocal(wp);
  };

  const wristB = getRestBone("wrist") ?? new THREE.Vector3(0.039, 0.056, 0.009);
  const idxMcp = getRestBone("index-finger-phalanx-proximal") ?? new THREE.Vector3(0.032, -0.033, -0.014);
  const pkyMcp = getRestBone("pinky-finger-phalanx-proximal") ?? new THREE.Vector3(0.025, -0.018, 0.044);
  const thmMeta = getRestBone("thumb-metacarpal") ?? new THREE.Vector3(0.025, 0.02, -0.025);

  const jointNames = [
    "index-finger-phalanx-intermediate",
    "middle-finger-phalanx-intermediate",
    "ring-finger-phalanx-intermediate",
    "pinky-finger-phalanx-intermediate",
    "index-finger-phalanx-distal",
    "middle-finger-phalanx-distal",
    "ring-finger-phalanx-distal",
    "pinky-finger-phalanx-distal",
  ];
  const joints = jointNames.map(getRestBone).filter(Boolean) as THREE.Vector3[];

  const vp = new THREE.Vector3();
  const vn = new THREE.Vector3();

  // Raw GLB rest axes: palmar normal points toward -X, dorsal toward +X, tips toward -Y.
  for (let i = 0; i < restPos.count; i++) {
    vp.fromBufferAttribute(restPos, i);
    vn.fromBufferAttribute(restNorm, i);
    let ao = 1.0;

    // Restrained palmar creases on inside of palm (vn.x < -0.25)
    if (vn.x < -0.25) {
      const w = Math.min(1, (-vn.x - 0.25) / 0.65);

      // Thenar / life crease sweeping around thumb base
      const a0 = new THREE.Vector3(vp.x, idxMcp.y * 0.55 + thmMeta.y * 0.45, idxMcp.z * 0.65);
      const a1 = new THREE.Vector3(vp.x, wristB.y * 0.65, wristB.z - 0.004);
      const { dist: dLife, t: tLife } = pointToSegmentDist(vp, a0, a1);
      if (tLife > 0.05 && tLife < 0.92 && dLife < 0.008) {
        ao -= Math.exp(-(dLife * dLife) / (0.0028 * 0.0028)) * 0.16 * w;
      }

      // Subtle distal transverse palmar crease
      const b0 = new THREE.Vector3(vp.x, idxMcp.y + 0.014, idxMcp.z * 0.55);
      const b1 = new THREE.Vector3(vp.x, pkyMcp.y + 0.008, pkyMcp.z * 0.95);
      const { dist: dTr, t: tTr } = pointToSegmentDist(vp, b0, b1);
      if (tTr > 0.04 && tTr < 0.96 && dTr < 0.007) {
        ao -= Math.exp(-(dTr * dTr) / (0.0024 * 0.0024)) * 0.14 * w;
      }

      // Delicate flexion crease shading at finger joints
      for (const j of joints) {
        const dy = Math.abs(vp.y - j.y);
        const dz = Math.abs(vp.z - j.z);
        if (dy < 0.0038 && dz < 0.009) {
          ao -= Math.exp(-(dy * dy) / (0.0014 * 0.0014)) * 0.12 * w;
        }
      }
    }

    // Subtle dorsal joint band accent on back of knuckles (vn.x > 0.3)
    if (vn.x > 0.3) {
      const w = Math.min(1, (vn.x - 0.3) / 0.6);
      for (const j of joints) {
        const d = vp.distanceTo(j);
        if (d < 0.011) {
          ao -= Math.exp(-(d * d) / (0.004 * 0.004)) * 0.07 * w;
        }
      }
    }

    const clamped = Math.max(0.76, Math.min(1.0, ao));
    colors[i * 3] = clamped;
    colors[i * 3 + 1] = clamped;
    colors[i * 3 + 2] = clamped;
  }
  geo.setAttribute("color", new THREE.BufferAttribute(colors, 3));

  // ── Material Palette (Bandhilki contemporary museum finishes) ──
  const paletteMap = {
    ivory: {
      color: "#F5F0E6",
      roughness: 0.46,
      metalness: 0.06,
      nailColor: "#E0D4BE",
      nailRoughness: 0.22,
      nailMetalness: 0.12,
      bump: 0.0012,
    },
    orange: {
      color: "#FF681F",
      roughness: 0.38,
      metalness: 0.22,
      nailColor: "#FFB27D",
      nailRoughness: 0.18,
      nailMetalness: 0.30,
      bump: 0.0010,
    },
    gold: {
      color: "#FFC247",
      roughness: 0.28,
      metalness: 0.78,
      nailColor: "#FFE6A8",
      nailRoughness: 0.14,
      nailMetalness: 0.90,
      bump: 0.0008,
    },
  } as const;

  const spec = paletteMap[options.finish];

  const handMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(spec.color),
    roughness: spec.roughness,
    metalness: spec.metalness,
    bumpMap: options.microTexture,
    bumpScale: spec.bump,
    vertexColors: true,
  });

  const nailMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(spec.nailColor),
    roughness: spec.nailRoughness,
    metalness: spec.nailMetalness,
  });
  disposables.push(handMat, nailMat);
  mesh.material = handMat;

  // ── Mount 5 Sculpted Almond Fingernails directly to the real distal bones! ──
  // Because each nail is a child of its distal bone, it moves seamlessly in every pose.
  const digitSpecs = [
    { distal: "index-finger-phalanx-distal", tip: "index-finger-tip", w: 0.0096, l: 0.0112, dorsal: new THREE.Vector3(1, 0, 0) },
    { distal: "middle-finger-phalanx-distal", tip: "middle-finger-tip", w: 0.0102, l: 0.0120, dorsal: new THREE.Vector3(1, 0, 0) },
    { distal: "ring-finger-phalanx-distal", tip: "ring-finger-tip", w: 0.0094, l: 0.0112, dorsal: new THREE.Vector3(1, 0, 0) },
    { distal: "pinky-finger-phalanx-distal", tip: "pinky-finger-tip", w: 0.0076, l: 0.0094, dorsal: new THREE.Vector3(1, 0, 0) },
    { distal: "thumb-phalanx-distal", tip: "thumb-tip", w: 0.0118, l: 0.0122, dorsal: new THREE.Vector3(0.42, 0.0, -0.90).normalize() },
  ];

  // Probe rest-space dorsal surface to place each nail flush with zero floating
  const restProbe = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
  restProbe.updateMatrixWorld(true);
  const ray = new THREE.Raycaster();

  for (const d of digitSpecs) {
    const distalBone = bones.get(d.distal);
    const tipBone = bones.get(d.tip);
    if (!distalBone || !tipBone) continue;

    const pD = mesh.worldToLocal(distalBone.getWorldPosition(new THREE.Vector3()));
    const pT = mesh.worldToLocal(tipBone.getWorldPosition(new THREE.Vector3()));
    const axis = new THREE.Vector3().subVectors(pT, pD);
    const boneLen = axis.length();
    if (boneLen < 1e-5) continue;
    axis.normalize();

    const midRest = pD.clone().addScaledVector(axis, boneLen * 0.44);
    const negDorsal = d.dorsal.clone().negate();
    ray.set(midRest.clone().addScaledVector(d.dorsal, 0.04), negDorsal);
    const hits = ray.intersectObject(restProbe, false);

    const surfaceRest = hits.length > 0 ? hits[0].point : midRest.clone().addScaledVector(d.dorsal, 0.0065);
    const hitNormal =
      hits.length > 0 && hits[0].face
        ? hits[0].face.normal.clone().normalize()
        : d.dorsal.clone();

    const nailGeo = buildCurvedNailPlate(d.l, d.w, 0.0014, 0.0007);
    disposables.push(nailGeo);
    const nailMesh = new THREE.Mesh(nailGeo, nailMat);

    // Orient nail in mesh-local space (+Y along bone toward tip, +Z along dorsal surface normal)
    const nailY = axis.clone();
    const nailZ = hitNormal.clone().addScaledVector(nailY, -hitNormal.dot(nailY)).normalize();
    const nailX = new THREE.Vector3().crossVectors(nailY, nailZ).normalize();
    const restBasis = new THREE.Matrix4().makeBasis(nailX, nailY, nailZ);
    const nailPosLocal = surfaceRest.clone().addScaledVector(nailZ, -0.00055);

    // Convert from mesh local space into distalBone local space so it follows bone animations!
    const distalWorldInv = distalBone.matrixWorld.clone().invert();
    const worldPt = nailPosLocal.clone().applyMatrix4(mesh.matrixWorld);
    nailMesh.position.copy(worldPt.applyMatrix4(distalWorldInv));

    const worldBasisQ = new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().multiplyMatrices(mesh.matrixWorld, restBasis)
    );
    const distalWorldQ = distalBone.getWorldQuaternion(new THREE.Quaternion());
    nailMesh.quaternion.copy(distalWorldQ.clone().invert().multiply(worldBasisQ));

    distalBone.add(nailMesh);
  }
  (restProbe.material as THREE.Material).dispose();

  // ── Re-parent flat WebXR bone list into true anatomical parent-child chains ──
  // In generic-hand/right.glb all 25 bones sit as flat siblings under Armature.
  // Calling parent.attach(child) preserves world rest matrices & boneInverses
  // so flexing any joint smoothly carries all child phalanges & fingernails!
  gltf.scene.updateMatrixWorld(true);
  const ANATOMICAL_CHAINS: string[][] = [
    ["wrist", "thumb-metacarpal", "thumb-phalanx-proximal", "thumb-phalanx-distal", "thumb-tip"],
    ["wrist", "index-finger-metacarpal", "index-finger-phalanx-proximal", "index-finger-phalanx-intermediate", "index-finger-phalanx-distal", "index-finger-tip"],
    ["wrist", "middle-finger-metacarpal", "middle-finger-phalanx-proximal", "middle-finger-phalanx-intermediate", "middle-finger-phalanx-distal", "middle-finger-tip"],
    ["wrist", "ring-finger-metacarpal", "ring-finger-phalanx-proximal", "ring-finger-phalanx-intermediate", "ring-finger-phalanx-distal", "ring-finger-tip"],
    ["wrist", "pinky-finger-metacarpal", "pinky-finger-phalanx-proximal", "pinky-finger-phalanx-intermediate", "pinky-finger-phalanx-distal", "pinky-finger-tip"],
  ];
  for (const chain of ANATOMICAL_CHAINS) {
    for (let i = 1; i < chain.length; i++) {
      const parentB = bones.get(chain[i - 1]);
      const childB = bones.get(chain[i]);
      if (parentB && childB) parentB.attach(childB);
    }
  }
  gltf.scene.updateMatrixWorld(true);

  // ── True Palmar Flexion (negative local X rotates -Z fingertips toward -Y palm!) ──
  // Verified numerically on re-parented chain: -30° X moves middle-tip x: +0.0304 -> -0.0119.
  const bendJoint = (name: string, flexDeg: number, spreadDeg = 0) => {
    const b = bones.get(name);
    if (!b) return;
    const q = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(THREE.MathUtils.degToRad(-flexDeg), THREE.MathUtils.degToRad(spreadDeg), 0, "YXZ")
    );
    b.quaternion.multiply(q);
  };

  if (options.pose === "sculptural-poise") {
    // Graceful, serene museum-sculpture hand gesture (classic living cascade)
    bendJoint("index-finger-phalanx-proximal", 14, 3);
    bendJoint("index-finger-phalanx-intermediate", 16);
    bendJoint("index-finger-phalanx-distal", 10);

    bendJoint("middle-finger-phalanx-proximal", 20);
    bendJoint("middle-finger-phalanx-intermediate", 22);
    bendJoint("middle-finger-phalanx-distal", 12);

    bendJoint("ring-finger-phalanx-proximal", 26, -2);
    bendJoint("ring-finger-phalanx-intermediate", 26);
    bendJoint("ring-finger-phalanx-distal", 14);

    bendJoint("pinky-finger-phalanx-proximal", 32, -4);
    bendJoint("pinky-finger-phalanx-intermediate", 28);
    bendJoint("pinky-finger-phalanx-distal", 16);

    bendJoint("thumb-metacarpal", 10, -8);
    bendJoint("thumb-phalanx-proximal", 12);
    bendJoint("thumb-phalanx-distal", 10);
  } else {
    bendJoint("index-finger-phalanx-proximal", 24);
    bendJoint("index-finger-phalanx-intermediate", 34);
    bendJoint("index-finger-phalanx-distal", 22);

    bendJoint("middle-finger-phalanx-proximal", 26);
    bendJoint("middle-finger-phalanx-intermediate", 38);
    bendJoint("middle-finger-phalanx-distal", 24);

    bendJoint("ring-finger-phalanx-proximal", 28);
    bendJoint("ring-finger-phalanx-intermediate", 38);
    bendJoint("ring-finger-phalanx-distal", 24);

    bendJoint("pinky-finger-phalanx-proximal", 30);
    bendJoint("pinky-finger-phalanx-intermediate", 36);
    bendJoint("pinky-finger-phalanx-distal", 22);

    bendJoint("thumb-phalanx-proximal", 18, -8);
    bendJoint("thumb-phalanx-distal", 16);
  }

  // ── Normalize into clean upright gallery coordinates (+Y up, +Z palmar, +X thumb) ──
  const group = new THREE.Group();
  const orientWrap = new THREE.Group();
  const orientMat = new THREE.Matrix4().set(
    0,  0, -1, 0,
    0, -1,  0, 0,
   -1,  0,  0, 0,
    0,  0,  0, 1
  );
  orientWrap.applyMatrix4(orientMat);
  orientWrap.add(gltf.scene);
  group.add(orientWrap);

  group.updateMatrixWorld(true);
  const box = new THREE.Box3();
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    box.copy(geo.boundingBox).applyMatrix4(mesh.matrixWorld);
  }
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z) || 1;
  const s = 2.0 / maxDim;

  orientWrap.position.sub(center);
  const finalGroup = new THREE.Group();
  finalGroup.add(group);
  group.scale.setScalar(s);

  return {
    group: finalGroup,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
