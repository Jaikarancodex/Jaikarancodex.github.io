import {
  BufferAttribute, BufferGeometry, Color, PerspectiveCamera, Points, Scene,
  ShaderMaterial, Vector2, WebGLRenderer,
} from 'three';
import type { Backdrop } from './backdrop';
import vertexShader from './field.vert.glsl?raw';
import fragmentShader from './field.frag.glsl?raw';

const CAMERA_Z = 13;

/** Draws the particles onto the canvas. Without WebGL it does nothing; the page works either way. */
export function createField(canvas: HTMLCanvasElement, backdrop: Backdrop): void {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, powerPreference: 'high-performance' });
  } catch {
    canvas.remove();
    return;
  }

  const small = innerWidth < 800;
  const count = small ? 6500 : 15000;
  const seeds = new Float32Array(count * 4).map(() => Math.random());
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute('aSeed', new BufferAttribute(seeds, 4));
  geometry.setAttribute('aIndex', new BufferAttribute(Float32Array.from({ length: count }, (_, i) => i), 1));

  const uniforms = {
    uTime: { value: 0 },
    uState: { value: 0 },
    uNoise: { value: 0 },
    uAlpha: { value: 1 },
    uSize: { value: 1 },
    uScale: { value: 1 },
    uCount: { value: count },
    uOffset: { value: new Vector2() },
    uSwirl: { value: 1 },
    uSwirlCenter: { value: new Vector2() },
    uSwirlScale: { value: 1 },
    uPointer: { value: new Vector2(99, 99) },
    uColor: { value: new Color('#ece8df').convertLinearToSRGB() },
    uAccent: { value: new Color('#ff4a36').convertLinearToSRGB() },
  };
  const material = new ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  const scene = new Scene().add(points);
  const camera = new PerspectiveCamera(45, 1, 0.1, 60);
  camera.position.z = CAMERA_Z;

  const halfHeight = Math.tan((45 / 2) * (Math.PI / 180)) * CAMERA_Z;
  const pointer = new Vector2(99, 99);

  const resize = () => {
    const ratio = Math.min(devicePixelRatio, small ? 1.5 : 2);
    renderer.setPixelRatio(ratio);
    renderer.setSize(innerWidth, innerHeight, false);
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    const wide = camera.aspect > 1;
    // Shapes sit beside the text on wide screens and above it on tall ones
    uniforms.uOffset.value.set(wide ? halfHeight * camera.aspect * 0.42 : 0, wide ? 0 : 1.9);
    uniforms.uScale.value = wide ? 0.95 : Math.max(0.42, camera.aspect);
    // On tall screens the vortex fills whatever gap is left between the buttons and the name
    const top = document.querySelector('.actions')!.getBoundingClientRect().bottom + scrollY;
    const gap = document.querySelector('.name')!.getBoundingClientRect().top + scrollY - top;
    const unit = (halfHeight * 2) / innerHeight;
    uniforms.uSwirlScale.value = wide ? 0.95 : Math.min(uniforms.uScale.value, (gap * unit) / 9);
    if (wide) uniforms.uSwirlCenter.value.set(halfHeight * camera.aspect * 0.44, halfHeight * 0.2);
    else uniforms.uSwirlCenter.value.set(0, halfHeight - (top + gap * 0.52) * unit);
    uniforms.uSize.value = ratio * (small ? 2 : Math.max(2.2, innerHeight / 380));
  };
  resize();
  addEventListener('resize', resize);
  document.fonts.ready.then(resize);
  addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    pointer.set(
      ((event.clientX / innerWidth) * 2 - 1) * halfHeight * camera.aspect,
      -((event.clientY / innerHeight) * 2 - 1) * halfHeight,
    );
  }, { passive: true });

  const { state } = backdrop;
  backdrop.render = (time) => {
    uniforms.uTime.value = time;
    uniforms.uState.value = state.shape;
    uniforms.uNoise.value = state.noise;
    uniforms.uSwirl.value = state.swirl;
    uniforms.uAlpha.value = state.alpha;
    uniforms.uPointer.value.lerp(pointer, 0.12);
    renderer.render(scene, camera);
  };
}
