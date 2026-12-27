uniform vec3 uColor, uAccent;
uniform float uAlpha;
// 0 for points; for streaks, how strongly they show
uniform float uStreak;
varying float vNoise;
varying float vDepth;
varying float vTail;

void main() {
  float shape = uStreak > 0. ? (1. - vTail) * uStreak : smoothstep(.5, .32, length(gl_PointCoord - .5));
  gl_FragColor = vec4(mix(uColor, uAccent, vNoise), shape * uAlpha * (.1 + .9 * vDepth));
}
