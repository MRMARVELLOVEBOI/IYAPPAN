import * as THREE from "three";

const canvas = document.querySelector("#hero-3d-canvas");
const frame = canvas?.closest(".hero-art-frame");
if (!canvas || !frame) throw new Error("3D hero canvas is missing.");

try {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0.05, 7.4);
  scene.add(new THREE.HemisphereLight(0xffe8de, 0x101016, 2.1));
  const key = new THREE.DirectionalLight(0xffe9df, 4.2);
  key.position.set(-3, 4, 6);
  scene.add(key);
  const redRim = new THREE.PointLight(0xff222e, 42, 12, 2);
  redRim.position.set(3, 1.5, 2);
  scene.add(redRim);
  const blueFill = new THREE.PointLight(0x294d90, 22, 10, 2);
  blueFill.position.set(-3, -2, 1);
  scene.add(blueFill);

  const rig = new THREE.Group();
  const mask = new THREE.Group();
  rig.add(mask);
  const redMaterial = new THREE.MeshPhysicalMaterial({ color: 0xb91426, metalness: 0.38, roughness: 0.3, clearcoat: 0.82, clearcoatRoughness: 0.2 });
  const darkMaterial = new THREE.MeshStandardMaterial({ color: 0x111116, metalness: 0.25, roughness: 0.32 });
  const whiteMaterial = new THREE.MeshStandardMaterial({ color: 0xe7e4e0, metalness: 0.1, roughness: 0.26, emissive: 0x252329, emissiveIntensity: 0.18 });
  const head = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), redMaterial);
  head.scale.set(1.17, 1.48, 0.82);
  mask.add(head);

  const patchShape = (side) => {
    const shape = new THREE.Shape();
    shape.moveTo(side * 0.1, 0.56);
    shape.quadraticCurveTo(side * 0.46, 0.83, side * 0.92, 0.46);
    shape.lineTo(side * 0.75, -0.04);
    shape.quadraticCurveTo(side * 0.47, -0.42, side * 0.12, -0.28);
    shape.lineTo(side * 0.1, 0.56);
    return shape;
  };
  const eyeShape = (side) => {
    const shape = new THREE.Shape();
    shape.moveTo(side * 0.2, 0.3);
    shape.quadraticCurveTo(side * 0.43, 0.54, side * 0.73, 0.36);
    shape.quadraticCurveTo(side * 0.53, 0.09, side * 0.22, 0.12);
    shape.closePath();
    return shape;
  };
  for (const side of [-1, 1]) {
    const patch = new THREE.Mesh(new THREE.ShapeGeometry(patchShape(side), 24), darkMaterial);
    patch.position.set(side * 0.04, 0.2, 0.77);
    mask.add(patch);
    const eye = new THREE.Mesh(new THREE.ShapeGeometry(eyeShape(side), 24), whiteMaterial);
    eye.position.set(side * 0.04, 0.18, 0.795);
    mask.add(eye);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.045, 16, 12), darkMaterial);
    pupil.scale.set(1, 1.35, 0.35);
    pupil.position.set(side * 0.47, 0.325, 0.82);
    mask.add(pupil);
  }

  const seamMaterial = new THREE.MeshStandardMaterial({ color: 0x76101b, metalness: 0.35, roughness: 0.36 });
  const seam = new THREE.Mesh(new THREE.TorusGeometry(0.045, 0.012, 10, 48), seamMaterial);
  seam.position.set(0, -0.73, 0.71);
  seam.scale.set(1.5, 0.25, 0.6);
  mask.add(seam);
  const orbit = new THREE.Mesh(new THREE.TorusGeometry(2.15, 0.012, 8, 128), new THREE.MeshBasicMaterial({ color: 0xff3441, transparent: true, opacity: 0.65 }));
  orbit.rotation.set(0.86, 0.18, -0.22);
  rig.add(orbit);
  const orbit2 = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.007, 6, 128), new THREE.MeshBasicMaterial({ color: 0x9da8bd, transparent: true, opacity: 0.3 }));
  orbit2.rotation.set(-0.52, 0.48, 0.26);
  rig.add(orbit2);
  rig.position.y = -0.05;
  scene.add(rig);

  const particles = new THREE.BufferGeometry();
  const positions = new Float32Array(48 * 3);
  for (let i = 0; i < 48; i++) {
    const a = i * 2.399963;
    const r = 2.4 + (i % 7) * 0.2;
    positions[i * 3] = Math.cos(a) * r;
    positions[i * 3 + 1] = ((i * 13) % 19 - 9) * 0.23;
    positions[i * 3 + 2] = ((i * 7) % 13 - 6) * 0.16 - 0.7;
  }
  particles.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  const dust = new THREE.Points(particles, new THREE.PointsMaterial({ color: 0xffa6a0, size: 0.022, transparent: true, opacity: 0.72 }));
  scene.add(dust);

  let targetX = 0;
  let targetY = 0;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    canvas.addEventListener("pointermove", (event) => {
      const bounds = canvas.getBoundingClientRect();
      targetY = ((event.clientX - bounds.left) / bounds.width - 0.5) * 0.38;
      targetX = ((event.clientY - bounds.top) / bounds.height - 0.5) * -0.22;
      requestRender();
    }, { passive: true });
    canvas.addEventListener("pointerleave", () => { targetX = 0; targetY = 0; requestRender(); });
  }
  canvas.addEventListener("keydown", (event) => {
    const step = 0.12;
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      targetY += event.key === "ArrowLeft" ? -step : step;
    } else if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      targetX += event.key === "ArrowUp" ? -step : step;
    } else return;
    requestRender();
  });
  frame.querySelector(".hero-3d-reset")?.addEventListener("click", () => { targetX = 0; targetY = 0; requestRender(); });

  const resize = () => {
    const bounds = frame.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    renderer.setSize(bounds.width, bounds.height, false);
    camera.aspect = bounds.width / bounds.height;
    camera.position.z = bounds.width < 500 ? 8.6 : 7.4;
    camera.updateProjectionMatrix();
  };
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(frame);
  resize();

  let raf = 0;
  let visible = false;
  const requestRender = () => { if (!raf && visible && !document.hidden) raf = requestAnimationFrame(render); };
  const render = (time) => {
    raf = 0;
    const animated = !reducedMotion.matches;
    const t = time * 0.00032;
    const floatX = animated ? Math.sin(t * 1.35) * 0.025 : 0;
    const floatY = animated ? Math.sin(t * 1.8) * 0.055 : 0;
    rig.rotation.y += (targetY + (animated ? Math.sin(t) * 0.055 : 0) - rig.rotation.y) * 0.06;
    rig.rotation.x += (targetX + (animated ? Math.sin(t * 0.77) * 0.025 : 0) - rig.rotation.x) * 0.06;
    mask.rotation.z = floatX;
    rig.position.y = -0.05 + floatY;
    if (animated) { orbit.rotation.z += 0.00055; orbit2.rotation.z -= 0.0003; dust.rotation.y += 0.00012; }
    renderer.render(scene, camera);
    if (animated || Math.abs(rig.rotation.x - targetX) > 0.002 || Math.abs(rig.rotation.y - targetY) > 0.002) requestRender();
  };
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    if (visible) requestRender();
    else if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }, { threshold: 0.08 });
  observer.observe(frame);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && raf) { cancelAnimationFrame(raf); raf = 0; }
    else requestRender();
  });
  reducedMotion.addEventListener?.("change", requestRender);
  canvas.classList.add("is-ready");
  frame.classList.add("is-3d-ready");
  requestRender();
} catch (error) {
  console.error("3D hero unavailable; showing the portrait fallback.", error);
}
