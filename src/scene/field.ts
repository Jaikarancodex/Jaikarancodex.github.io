import {
  BufferAttribute, BufferGeometry, Color, LineSegments, PerspectiveCamera, Points, Scene,
  ShaderMaterial, Vector2, Vector3, WebGLRenderer,
} from 'three';
import type { Backdrop } from './backdrop';
import { sampleWord } from './words';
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

  geometry.setAttribute('aTail', new BufferAttribute(new Float32Array(count), 1));

  const uniforms = {
    uTime: { value: 0 },
    uState: { value: 0 },
    uNoise: { value: 0 },
    uAlpha: { value: 1 },
    uSize: { value: 1 },
    uScale: { value: 1 },
    uWord: { value: new Vector3(1, 1, 0) },
    uOffset: { value: new Vector2() },
    uSwirl: { value: 1 },
    uSwirlCenter: { value: new Vector2() },
    uSwirlScale: { value: 1 },
    uTrail: { value: 0 },
    uStateStep: { value: 0 },
    uScrollStep: { value: 0 },
    uStreak: { value: 0 },
    uBlast: { value: [new Vector3(0, 0, -99), new Vector3(0, 0, -99), new Vector3(0, 0, -99)] },
    uPointer: { value: new Vector2(99, 99) },
    uColor: { value: new Color('#ece8df').convertLinearToSRGB() },
    uAccent: { value: new Color('#ff4a36').convertLinearToSRGB() },
  };
  const material = new ShaderMaterial({ vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false });
  const points = new Points(geometry, material);
  points.frustumCulled = false;

  // The same particles again as short lines, which stretch with speed
  const streakGeometry = new BufferGeometry();
  const pairs = Array.from({ length: Math.floor(count * 0.7) * 2 }, (_, i) => i);
  streakGeometry.setAttribute('position', new BufferAttribute(new Float32Array(pairs.length * 3), 3));
  streakGeometry.setAttribute('aSeed', new BufferAttribute(Float32Array.from(pairs.flatMap((i) => [...seeds.subarray((i >> 1) * 4, (i >> 1) * 4 + 4)])), 4));
  streakGeometry.setAttribute('aTail', new BufferAttribute(Float32Array.from(pairs, (i) => i & 1), 1));
  const streakStrength = { value: 0 };
  const streaks = new LineSegments(streakGeometry, new ShaderMaterial({
    vertexShader, fragmentShader, transparent: true, depthWrite: false, uniforms: { ...uniforms, uStreak: streakStrength },
  }));
  streaks.frustumCulled = false;

  // The two words are measured from the real typeface, so they wait for it to load
  const setWords = () => {
    const skills = sampleWord('SKILLS', count);
    const applied = sampleWord('APPLIED', count);
    const words = Float32Array.from(skills.flatMap((point, i) => [...point, ...applied[i]]));
    geometry.setAttribute('aWords', new BufferAttribute(words, 4));
    streakGeometry.setAttribute('aWords', new BufferAttribute(Float32Array.from(pairs.flatMap((i) => [...words.subarray((i >> 1) * 4, (i >> 1) * 4 + 4)])), 4));
  };
  setWords();
  document.fonts.load('800 100px "Archivo Variable"').then(setWords);

  const scene = new Scene().add(points, streaks);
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
    // The words span the screen, and stand taller where it is narrow
    const across = halfHeight * camera.aspect * 0.86;
    uniforms.uWord.value.set(across, across * (wide ? 1.35 : 2.6), wide ? 0.9 : 1.2);
    // On tall screens the vortex fills whatever gap is left between the buttons and the name
    const top = document.querySelector('.hero-copy')!.getBoundingClientRect().bottom + scrollY;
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
  const toScene = (x: number, y: number): [number, number] => [
    ((x / innerWidth) * 2 - 1) * halfHeight * camera.aspect,
    -((y / innerHeight) * 2 - 1) * halfHeight,
  ];
  addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    pointer.set(...toScene(event.clientX, event.clientY));
  }, { passive: true });

  let nextBlast = 0;
  let lastBlast = -99;
  backdrop.blast = (x, y) => {
    lastBlast = uniforms.uTime.value;
    uniforms.uBlast.value[nextBlast++ % 3].set(...toScene(x, y), lastBlast);
  };

  const { state } = backdrop;
  let shape = state.shape;
  const bone = uniforms.uColor.value.clone();
  const leaf = new Color('#b4c79a').convertLinearToSRGB();
  backdrop.render = (time) => {
    uniforms.uTime.value = time;
    uniforms.uState.value = state.shape;
    uniforms.uNoise.value = state.noise;
    uniforms.uColor.value.lerpColors(bone, leaf, Math.max(0, state.shape - 7));
    uniforms.uSwirl.value = state.swirl;
    uniforms.uAlpha.value = state.alpha;
    uniforms.uPointer.value.lerp(pointer, 0.12);

    // Streaks cover the last few frames of movement and vanish when things are calm
    const shapeStep = Math.max(-0.12, Math.min(0.12, (state.shape - shape) * 3));
    shape = state.shape;
    const scroll = Math.max(-1.6, Math.min(1.6, state.scroll * 0.02));
    const shock = Math.max(0, 1 - (time - lastBlast) / 1.6);
    uniforms.uStateStep.value = shapeStep;
    uniforms.uScrollStep.value = scroll;
    uniforms.uTrail.value = 0.07 * shock;
    streakStrength.value = Math.min(0.75, Math.abs(shapeStep) * 14 + Math.abs(scroll) * 0.9 + shock);
    streaks.visible = streakStrength.value > 0.03;
    renderer.render(scene, camera);
  };
}
