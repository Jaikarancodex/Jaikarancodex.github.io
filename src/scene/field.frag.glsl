uniform vec3 uColor, uAccent;
uniform float uAlpha;
varying float vNoise;
varying float vDepth;

void main() {
  float d = length(gl_PointCoord - .5);
  float dot = smoothstep(.5, .32, d);
  gl_FragColor = vec4(mix(uColor, uAccent, vNoise), dot * uAlpha * (.18 + .82 * vDepth));
}
