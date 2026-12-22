import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import type { CircleTransformsMeta } from "./circleTypes";

export interface CircleSculptureHandle {
  root: THREE.Group;
  handGroups: THREE.Group[];
  meta: CircleTransformsMeta;
  sharedGeometryCount: number;
  materialInstanceCount: number;
  normalizedScale: number;
  dispose: () => void;
}

/**
 * Loads ONE external master_hand_final.glb and ONE circle_transforms.json,
 * extracts ONE shared BufferGeometry per material slot (Body & Nail), and
 * constructs 5 hand groups sharing those BufferGeometry objects with 5
 * separate PBR material instances (Ivory / Orange / Gold).
 *
 * All five hands live rigidly inside ONE locked `root` THREE.Group so rotation,
 * banking, scaling, and hero settlement never break any wrist-to-grip connection.
 */
export async function loadCircleSculpture(
  glbUrl: string,
  metaUrl: string,
  microBump: THREE.CanvasTexture,
  enableShadows: boolean,
  signal?: AbortSignal
): Promise<CircleSculptureHandle> {
  const metaRes = await fetch(metaUrl, { signal });
  if (!metaRes.ok) {
    throw new Error(`Failed to load sculpture metadata (${metaRes.status})`);
  }
  const meta = (await metaRes.json()) as CircleTransformsMeta;

  const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
    const loader = new GLTFLoader();
    const onAbort = () => reject(new DOMException("Aborted", "AbortError"));
    signal?.addEventListener("abort", onAbort, { once: true });
    loader.load(
      glbUrl,
      (loaded) => {
        signal?.removeEventListener("abort", onAbort);
        resolve(loaded);
      },
      undefined,
      (err) => {
        signal?.removeEventListener("abort", onAbort);
        reject(err);
      }
    );
  });

  let bodyGeo: THREE.BufferGeometry | null = null;
  let nailGeo: THREE.BufferGeometry | null = null;
  const sourceGeometries = new Set<THREE.BufferGeometry>();
  const sourceMaterials = new Set<THREE.Material>();

  gltf.scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mat = mesh.material as THREE.Material | undefined;
    const matName = mat?.name || "";
    sourceGeometries.add(mesh.geometry);
    if (mat) sourceMaterials.add(mat);

    if (matName.includes("Nail") || mesh.name.includes("Nail")) {
      if (!nailGeo) nailGeo = mesh.geometry;
    } else {
      if (!bodyGeo) bodyGeo = mesh.geometry;
    }
  });

  if (!bodyGeo) {
    throw new Error("Master hand GLB missing body mesh geometry");
  }

  sourceMaterials.forEach((m) => m.dispose());

  const sharedGeos: THREE.BufferGeometry[] = [bodyGeo];
  if (nailGeo) sharedGeos.push(nailGeo);

  const root = new THREE.Group();
  root.name = "CircleOfBelonging_Root";

  const assembly = new THREE.Group();
  assembly.name = "CircleOfBelonging_LockedAssembly";
  const maxExt = meta.sculpture.maxExtent || 0.4293;
  const normalizedScale = 2.0 / maxExt;
  assembly.scale.setScalar(normalizedScale);
  root.add(assembly);

  const handGroups: THREE.Group[] = [];
  const materials: THREE.Material[] = [];

  for (const inst of meta.instances) {
    const m = inst.material;
    const bodyMat = new THREE.MeshStandardMaterial({
      name: `Bandhilki_${inst.finish}_Body_${inst.index}`,
      color: new THREE.Color(m.bodyColor),
      roughness: m.bodyRoughness,
      metalness: m.bodyMetalness,
      bumpMap: microBump,
      bumpScale: m.bodyBumpScale,
    });
    materials.push(bodyMat);

    const handGroup = new THREE.Group();
    handGroup.name = inst.name;
    handGroup.position.set(inst.position[0], inst.position[1], inst.position[2]);
    handGroup.quaternion.set(
      inst.quaternion[0],
      inst.quaternion[1],
      inst.quaternion[2],
      inst.quaternion[3]
    );
    handGroup.scale.set(inst.scale[0], inst.scale[1], inst.scale[2]);

    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.name = `${inst.name}_Body`;
    bodyMesh.castShadow = enableShadows;
    bodyMesh.receiveShadow = enableShadows;
    handGroup.add(bodyMesh);

    if (nailGeo) {
      const nailMat = new THREE.MeshStandardMaterial({
        name: `Bandhilki_${inst.finish}_Nail_${inst.index}`,
        color: new THREE.Color(m.nailColor),
        roughness: m.nailRoughness,
        metalness: m.nailMetalness,
      });
      materials.push(nailMat);

      const nailMesh = new THREE.Mesh(nailGeo, nailMat);
      nailMesh.name = `${inst.name}_Nail`;
      nailMesh.castShadow = false;
      nailMesh.receiveShadow = enableShadows;
      handGroup.add(nailMesh);
    }

    assembly.add(handGroup);
    handGroups.push(handGroup);
  }

  return {
    root,
    handGroups,
    meta,
    sharedGeometryCount: sharedGeos.length,
    materialInstanceCount: materials.length,
    normalizedScale,
    dispose: () => {
      sharedGeos.forEach((g) => g.dispose());
      sourceGeometries.forEach((g) => g.dispose());
      materials.forEach((mat) => mat.dispose());
      root.clear();
    },
  };
}
