/**
 * The intro's live 3D opening: the doors open, we walk into a bare room and it is furnished piece by piece.
 * Loaded only by dynamic import (intro-boot.tsx), so three.js is not in any page's first load.
 * The model comes from scripts/export-opening.py: unlit, with the light baked in. Each named node sits at the
 * point it turns, slides or grows from (hinge, floor, ceiling, wall).
 */
import { gsap } from "gsap";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

const [NEAR, FAR] = [4.9, 5.9]; // where the walk stops, in metres from the back wall: a narrow screen needs the distance
const DOORS_SHUT_FROM = 9.75;
const HALF_VIEW = 18 / 37; // tan of half the vertical view: a 37 mm lens on a 36 mm high sensor
const SHIFT = 0.075; // the lens looks down this much of the height, so the walls stay upright

type Move = { x?: number; y?: number; z?: number; turn?: Partial<THREE.Euler>; scale?: Partial<THREE.Vector3>; ease?: string };

export async function buildOpening(canvas: HTMLCanvasElement, buffer: ArrayBuffer, signal: AbortSignal, onLost: () => void) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(THREE.MathUtils.radToDeg(2 * Math.atan(HALF_VIEW)), 1, 0.05, 60);
  const textures = new Set<THREE.Texture>();
  let timeline: gsap.core.Timeline | undefined;
  let resize: (() => void) | undefined;

  const dispose = () => {
    timeline?.kill();
    if (resize) removeEventListener("resize", resize);
    canvas.removeEventListener("webglcontextlost", onLost);
    scene.traverse((object) => {
      if (!(object instanceof THREE.Mesh)) return;
      object.geometry.dispose();
      for (const material of [object.material].flat()) material.dispose();
    });
    for (const texture of textures) {
      texture.dispose();
      (texture.image as ImageBitmap | undefined)?.close?.();
    }
    renderer.dispose();
    renderer.forceContextLoss();
  };

  try {
    canvas.addEventListener("webglcontextlost", onLost);
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const [gltf, shellEmpty] = await Promise.all([
      loader.parseAsync(buffer, "/opening/"),
      fetch("/opening/shell-empty.webp", { signal }).then(async (response) => {
        if (!response.ok) throw new Error("No empty shell: " + response.status);
        return createImageBitmap(await response.blob());
      }),
    ]);
    signal.throwIfAborted();
    scene.add(gltf.scene);
    scene.updateMatrixWorld(true);

    const node = (name: string) => {
      const found = gltf.scene.getObjectByName(name);
      if (!found) throw new Error("Not in the model: " + name);
      return found;
    };
    const meshes = (object: THREE.Object3D) => {
      const found: THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>[] = [];
      object.traverse((child) => child instanceof THREE.Mesh && found.push(child));
      return found;
    };
    for (const mesh of meshes(gltf.scene)) if (mesh.material.map) textures.add(mesh.material.map);

    // The shell is painted bare first and gets its finish while the furniture lands.
    const sweep = new THREE.Plane(new THREE.Vector3(0, 0, -1), 100); // shows what is nearer the back wall than this
    const finish = { value: 0 };
    renderer.localClippingEnabled = true;
    for (const mesh of meshes(node("shell"))) {
      const full = mesh.material.map!;
      const empty = full.clone(); // same wrapping and UV transform
      empty.source = new THREE.TextureSource(shellEmpty);
      textures.add(empty);
      const material = mesh.material.clone();
      material.map = empty;
      material.clippingPlanes = [sweep];
      material.onBeforeCompile = (shader) => {
        shader.uniforms.fullMap = { value: full };
        shader.uniforms.finish = finish;
        shader.fragmentShader = "uniform sampler2D fullMap;\nuniform float finish;\n" + shader.fragmentShader.replace(
          "#include <map_fragment>",
          "diffuseColor *= mix(texture2D(map, vMapUv), texture2D(fullMap, vMapUv), finish);",
        );
      };
      mesh.material = material;
    }
    // The shell lies on nearly the same planes: push the bare room back so they never fight.
    for (const mesh of meshes(node("bare"))) {
      mesh.material = mesh.material.clone();
      Object.assign(mesh.material, { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 8 });
    }

    const hall = node("hall");
    const left = node("door_left");
    const right = node("door_right");
    const doorBox = new THREE.Box3().setFromObject(left).union(new THREE.Box3().setFromObject(right));
    const doorPlane = doorBox.getCenter(new THREE.Vector3()).z;
    const doorHalf = Math.max(-doorBox.min.x, doorBox.max.x);

    // The furniture, each with its own material so it can fade in by itself.
    const piece = (object: THREE.Object3D) => {
      const materials = meshes(object).map((mesh) => (mesh.material = mesh.material.clone()));
      for (const material of materials) material.transparent = true;
      return { object, box: new THREE.Box3().setFromObject(object), materials };
    };
    // The rug unrolls from its left edge, not from its middle.
    const roll = new THREE.Group();
    const rugBox = new THREE.Box3().setFromObject(node("rug"));
    roll.position.set(rugBox.min.x, rugBox.min.y, 0);
    scene.add(roll);
    roll.updateMatrixWorld();
    roll.attach(node("rug"));
    const pieces = {
      light: piece(node("light")),
      rug: piece(roll),
      sofa: piece(node("sofa")),
      table: piece(node("table")),
      sideboard: piece(node("sideboard")),
      art: piece(node("art")),
      chair: piece(node("chair")),
      plant: piece(node("plant")),
    };
    const room = new THREE.Box3().setFromObject(node("bare"));

    const view = { walk: 0, sway: 0 };
    let start = DOORS_SHUT_FROM;
    let end = NEAR;
    const render = () => {
      // The page was left: nobody will see the rest.
      if (!canvas.isConnected) return onLost();
      camera.position.set(view.sway, 1.46 + 0.04 * view.walk, THREE.MathUtils.lerp(start, end, view.walk));
      camera.lookAt(0, camera.position.y, 1.5);
      const outside = camera.position.z > doorPlane - 1;
      hall.visible = left.visible = right.visible = outside;
      for (const { object, materials } of Object.values(pieces)) object.visible = materials[0].opacity > 0;
      renderer.render(scene, camera);
    };
    const size = () => {
      const { clientWidth: width, clientHeight: height } = canvas;
      if (!width || !height) return;
      renderer.setPixelRatio(Math.min(devicePixelRatio, matchMedia("(width < 48rem)").matches ? 1.5 : 2));
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.setViewOffset(width, height, 0, SHIFT * height, width, height);
      // A narrow screen starts further back, so the closed doors just fit its width.
      start = Math.max(DOORS_SHUT_FROM, doorPlane + doorHalf / (HALF_VIEW * camera.aspect));
      end = THREE.MathUtils.clamp(room.max.x / (HALF_VIEW * camera.aspect), NEAR, FAR);
    };

    // Compile, upload and draw everything once with nothing hidden, so no frame of the opening stalls.
    size();
    await renderer.compileAsync(scene, camera);
    signal.throwIfAborted();
    for (const texture of textures) renderer.initTexture(texture);
    for (const mesh of meshes(scene)) mesh.frustumCulled = false;
    render();
    for (const mesh of meshes(scene)) mesh.frustumCulled = true;
    sweep.constant = -0.1;

    const tl = gsap.timeline({ paused: true, onUpdate: render });
    timeline = tl;
    // The doors, into the room, the second a hair later; then the walk.
    tl.to(left.rotation, { y: THREE.MathUtils.degToRad(100), duration: 2.1, ease: "power2.inOut" }, 0)
      .to(right.rotation, { y: THREE.MathUtils.degToRad(-100), duration: 2.1, ease: "power2.inOut" }, 0.1)
      .to(view, { walk: 1, duration: 3.05, ease: "power1.inOut" }, 0.35)
      .to(view, { sway: -0.35, duration: 1.8, ease: "sine.inOut" }, 2.6)
      .to(view, { sway: 0, duration: 2.1, ease: "sine.inOut" }, 4.4)
      .to(sweep, { constant: room.max.z + 0.1, duration: 1.4, ease: "sine.inOut" }, 2.1)
      .to(finish, { value: 1, duration: 1.9, ease: "sine.inOut" }, 3.3);

    /** One piece arrives: from `move` away, fading in during the first part of the way. */
    const arrive = ({ object, materials }: ReturnType<typeof piece>, at: number, { turn, scale, ease = "power3.out", ...offset }: Move) => {
      tl.fromTo(materials, { opacity: 0 }, { opacity: 1, duration: 0.3, ease: "none" }, at);
      const { x, y, z } = object.position;
      const from = { x: x + (offset.x ?? 0), y: y + (offset.y ?? 0), z: z + (offset.z ?? 0) };
      tl.fromTo(object.position, from, { x, y, z, duration: 0.7, ease }, at);
      if (turn) tl.from(object.rotation, { ...turn, duration: 0.7, ease }, at);
      if (scale) tl.from(object.scale, { ...scale, duration: 0.7, ease }, at);
    };
    // How far a piece can start to one side without going through the wall.
    const clear = (gap: number) => THREE.MathUtils.clamp(gap, 0.2, 0.9);
    const { light, rug, sofa, table, sideboard, art, chair, plant } = pieces;
    arrive(light, 2.5, { y: 0.5 });
    tl.fromTo(light.object.rotation, { z: 0 }, { keyframes: { z: [0, 0.09, -0.05, 0.02, 0] }, duration: 1.2, ease: "none" }, 2.9);
    arrive(rug, 2.85, { scale: { x: 0.02 } });
    // Before the finish brings in its shadow on the wall.
    arrive(art, 3.05, { y: 0.35, ease: "back.out(1.2)" });
    arrive(sofa, 3.35, { x: -clear(sofa.box.min.x - room.min.x), ease: "back.out(1.2)" });
    arrive(table, 3.7, { y: -0.3, ease: "back.out(1.2)" });
    arrive(sideboard, 4.05, { x: clear(room.max.x - sideboard.box.max.x), ease: "back.out(1.2)" });
    arrive(chair, 4.4, { z: 0.6, turn: { y: -0.9 } });
    arrive(plant, 4.75, { scale: { x: 0.05, y: 0.05, z: 0.05 }, ease: "back.out(1.2)" });
    tl.set({}, {}, 7.1); // the finished room holds for a moment
    tl.progress(0.001).progress(0);
    render();

    resize = () => {
      size();
      render();
    };
    addEventListener("resize", resize);
    signal.addEventListener("abort", dispose, { once: true });
    // Wrapped: a timeline has a then(), so returning it bare would resolve only once it had played.
    return { timeline: tl };
  } catch (error) {
    dispose();
    throw error;
  }
}
