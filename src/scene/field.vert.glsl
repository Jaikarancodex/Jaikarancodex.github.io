// One particle set, five arrangements: raw cloud, stream, lattice, layers, globe.
uniform float uTime, uState, uNoise, uSize, uCount;
uniform vec2 uPointer, uOffset;
uniform float uScale;
attribute float aIndex;
attribute vec4 aSeed;
varying float vNoise;
varying float vDepth;

mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }

vec3 cloud() {
  vec3 p = (aSeed.xyz - .5) * vec3(26., 15., 14.);
  p += sin(uTime * .35 * (.4 + aSeed.w) + aSeed.yzx * 40.) * .7;
  return p;
}
vec3 stream() {
  float lane = floor(aSeed.y * 16.);
  float x = mod(aSeed.x * 24. + uTime * (.6 + aSeed.w * .9), 24.) - 12.;
  float y = (lane - 7.5) * .36 * (1. + .5 * sin(x * .3)) + sin(x * .45 + lane * .22 + uTime * .5) * .9;
  return vec3(x, y, (aSeed.z - .5) * 1.2 + cos(x * .4 + lane * .4) * 1.4);
}
vec3 lattice() {
  vec3 p = (floor(aSeed.xyz * 13.) - 6.) * .52;
  p.xz *= rot(uTime * .16);
  p.yz *= rot(.45);
  return p;
}
vec3 layers() {
  float layer = floor(aSeed.y * 5.);
  vec3 p = vec3((floor(aSeed.x * 46.) / 45. - .5) * 7.4, 0., (floor(aSeed.z * 46.) / 45. - .5) * 7.4);
  p.xz *= rot(.78 + sin(uTime * .15) * .25);
  p.y = (layer - 2.) * 1.35 + sin(p.x * .8 + uTime + layer) * .1;
  p.yz *= rot(-.5);
  return p;
}
vec3 globe() {
  float y = 1. - 2. * (aIndex + .5) / uCount;
  float r = sqrt(1. - y * y), a = aIndex * 2.399963;
  vec3 p = vec3(cos(a) * r, y, sin(a) * r) * 3.9;
  p.xz *= rot(uTime * .14);
  p.xy *= rot(.35);
  return p;
}
vec3 shape(float i) {
  if (i < .5) return cloud();
  if (i < 1.5) return stream();
  if (i < 2.5) return lattice();
  if (i < 3.5) return layers();
  return globe();
}

void main() {
  float from = floor(uState);
  // Particles leave at slightly different moments, so shapes pour into each other
  float t = clamp(fract(uState) * 1.6 - aSeed.w * .6, 0., 1.);
  t = t * t * (3. - 2. * t);
  vec3 a = shape(from);
  vec3 b = shape(min(from + 1., 4.));
  vec3 p = mix(a, b, t);
  p += sin(aSeed.xyz * 60. + t * 5.) * sin(t * 3.14159) * 1.1;

  float structured = clamp(uState, 0., 1.);
  p *= mix(1., uScale, structured);
  p.xy += uOffset * structured;

  vec2 away = p.xy - uPointer;
  float push = smoothstep(2.4, 0., length(away));
  p.xy += normalize(away + .0001) * push * .9;

  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  vNoise = step(aSeed.w, uNoise);
  vDepth = smoothstep(22., 7., -mv.z);
  gl_PointSize = uSize * (1. + vNoise * .7 + push) * (12. / -mv.z);
}
