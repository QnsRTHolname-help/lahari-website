import * as THREE from "three";

const SECONDS_PER_TURN = 46;
const ARC = 0.42; // radians of the circle that one photo covers
const SHAPE = 1 / 1.2; // width to height of a panel
const DISTANCE = 1600; // camera to centre, in px: 1 world unit is 1 px there
const CUT = 48; // the cut corner of the main photo (--cut in .orbit-photo)

/** Work photos on curved panels, circling the main photo. Throws where there is no WebGL. */
export function startRing(canvas: HTMLCanvasElement, photo: HTMLElement, urls: string[]): () => void {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 5000);
  camera.position.z = DISTANCE;

  // Writes depth but no colour, so panels behind the main photo are hidden and the <img> shows through.
  const occluder = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ colorWrite: false }));
  occluder.renderOrder = -1;

  const tilt = new THREE.Group();
  tilt.rotation.set(0.16, 0, 0.05);
  const spin = new THREE.Group();
  tilt.add(spin);
  scene.add(occluder, tilt);

  const panel = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true, -ARC / 2, ARC);
  const textures: THREE.Texture[] = [];
  const materials = urls.flatMap((url, i) => {
    const material = new THREE.MeshBasicMaterial({ visible: false });
    // Seen from behind, a panel is frosted glass: the photo, faded into the page.
    const back = new THREE.MeshBasicMaterial({ visible: false, side: THREE.BackSide, transparent: true, opacity: 0.3, depthWrite: false });
    const group = new THREE.Group();
    group.rotation.y = (i / urls.length) * Math.PI * 2;
    group.add(new THREE.Mesh(panel, material), new THREE.Mesh(panel, back));
    spin.add(group);
    new THREE.TextureLoader().load(url, (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      // Fill the panel without stretching, as object-fit: cover does.
      const aspect = texture.image.width / texture.image.height;
      if (aspect > SHAPE) texture.repeat.set(SHAPE / aspect, 1);
      else texture.repeat.set(1, aspect / SHAPE);
      texture.offset.set((1 - texture.repeat.x) / 2, (1 - texture.repeat.y) / 2);
      textures.push(texture);
      for (const side of [material, back]) {
        side.map = texture;
        side.visible = true;
        side.needsUpdate = true;
      }
      canvas.dataset.cards = String(textures.length);
    });
    return [material, back];
  });

  const layout = () => {
    const { clientWidth: width, clientHeight: height } = canvas;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(height / 2 / DISTANCE));
    camera.updateProjectionMatrix();

    const radius = THREE.MathUtils.clamp(window.innerWidth * 0.34, 160, 440);
    spin.scale.set(radius, radius * ARC * 1.2, radius);
    const w = photo.offsetWidth / 2;
    const h = photo.offsetHeight / 2;
    const y = height / 2 - photo.offsetTop - h;
    const outline = new THREE.Shape()
      .moveTo(-w + CUT, h)
      .lineTo(w, h)
      .lineTo(w, -h + CUT)
      .lineTo(w - CUT, -h)
      .lineTo(-w, -h)
      .lineTo(-w, h - CUT);
    occluder.geometry.dispose();
    occluder.geometry = new THREE.ShapeGeometry(outline);
    occluder.position.y = y;
    tilt.position.y = y - h * 0.5;
  };
  const resize = new ResizeObserver(layout);
  resize.observe(canvas);
  resize.observe(photo);

  // It turns by itself, and further as the page is scrolled.
  const draw = (time: number) => {
    spin.rotation.y = (time / 1000 / SECONDS_PER_TURN) * Math.PI * 2 + window.scrollY * 0.003;
    canvas.dataset.turn = spin.rotation.y.toFixed(3);
    renderer.render(scene, camera);
  };
  const onScreen = new IntersectionObserver(([entry]) => renderer.setAnimationLoop(entry.isIntersecting ? draw : null));
  onScreen.observe(canvas);

  return () => {
    onScreen.disconnect();
    resize.disconnect();
    renderer.setAnimationLoop(null);
    textures.forEach((texture) => texture.dispose());
    [...materials, occluder.material].forEach((material) => material.dispose());
    panel.dispose();
    occluder.geometry.dispose();
    renderer.dispose();
  };
}
