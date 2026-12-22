import * as THREE from "three";

export interface StudioEnvironmentHandle {
  environment: THREE.Texture;
  microBump: THREE.CanvasTexture;
  lights: {
    ambient: THREE.AmbientLight;
    key: THREE.DirectionalLight;
    rim: THREE.DirectionalLight;
    fill: THREE.DirectionalLight;
    ember: THREE.PointLight;
  };
  dispose: () => void;
}

/**
 * Builds the dark-museum softbox PMREM environment, deterministic ceramic/anodized
 * micro-grain bump texture, and lighting rig tuned for Warm Ivory (#F5F0E6),
 * Satin Orange (#FF681F), and Brushed Champagne Gold (#FFC247).
 */
export function buildStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  isMobile: boolean
): StudioEnvironmentHandle {
  const disposables: { dispose: () => void }[] = [];

  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color("#0e0d0b");

  const addSoftbox = (
    w: number,
    h: number,
    color: string,
    x: number,
    y: number,
    z: number
  ) => {
    const geo = new THREE.PlaneGeometry(w, h);
    const mat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.lookAt(0, 0, 0);
    envScene.add(mesh);
    disposables.push(geo, mat);
  };

  addSoftbox(18, 12, "#fff2dc", 8, 9, 6);
  addSoftbox(14, 14, "#cfc7bc", -10, 4, -4);
  addSoftbox(16, 10, "#ffcf85", 0, -7, 6);
  addSoftbox(11, 7, "#d8d0c4", -5, 2, 10);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const envTarget = pmrem.fromScene(envScene, 0.05);
  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.85;
  disposables.push(envTarget, pmrem);

  // Deterministic 256px micro-grain bump texture (zero extra network transfer)
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const img = ctx.createImageData(size, size);
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 121 + Math.floor(rand() * 14);
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }
  const microBump = new THREE.CanvasTexture(canvas);
  microBump.wrapS = THREE.RepeatWrapping;
  microBump.wrapT = THREE.RepeatWrapping;
  microBump.repeat.set(6, 6);
  microBump.needsUpdate = true;
  disposables.push(microBump);

  const ambient = new THREE.AmbientLight("#f5f0e6", 0.14);
  scene.add(ambient);

  const key = new THREE.DirectionalLight("#fff0d4", 2.85);
  key.position.set(6.5, 4.5, 5.2);
  if (!isMobile) {
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 20;
    key.shadow.camera.left = -3.0;
    key.shadow.camera.right = 3.0;
    key.shadow.camera.top = 3.0;
    key.shadow.camera.bottom = -3.0;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.015;
  }
  scene.add(key);

  const rim = new THREE.DirectionalLight("#ff8f4d", 1.45);
  rim.position.set(-6.0, 2.5, -5.0);
  scene.add(rim);

  const fill = new THREE.DirectionalLight("#dcd6cb", 0.42);
  fill.position.set(-4.5, -3.5, 4.8);
  scene.add(fill);

  // Restrained warm depth ember behind the open central aperture
  const ember = new THREE.PointLight("#ff681f", 2.4, 12, 2.0);
  ember.position.set(0, 0, -2.6);
  scene.add(ember);

  return {
    environment: envTarget.texture,
    microBump,
    lights: { ambient, key, rim, fill, ember },
    dispose: () => {
      scene.environment = null;
      scene.remove(ambient, key, rim, fill, ember);
      disposables.forEach((d) => d.dispose());
    },
  };
}
