/** Shared between the scroll animations, which set the values, and the 3D scene, which draws them. */
export interface Backdrop {
  state: {
    /** 0 raw cloud, 1 SKILLS, 2 collect, 3 partitions, 4 layers, 5 gate, 6 network, 7 deliver, 8 APPLIED */
    shape: number;
    /** Share of particles shown as "dirty" red records */
    noise: number;
    alpha: number;
    /** 1 pulls the raw cloud into a vortex, 0 lets it scatter */
    swirl: number;
    /** Scroll speed in pixels per frame, for motion blur */
    scroll: number;
  };
  visible: boolean;
  /** Set once the 3D code has loaded */
  render?: (time: number) => void;
  /** Sends a shockwave through the particles from a point on screen */
  blast?: (x: number, y: number) => void;
}

export const backdrop: Backdrop = { state: { shape: 0, noise: 0.3, alpha: 0.85, swirl: 1, scroll: 0 }, visible: true };
