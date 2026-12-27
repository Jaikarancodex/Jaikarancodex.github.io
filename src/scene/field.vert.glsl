// One particle set, seven arrangements: raw cloud, stream, lattice, orbits, layers, globe, network.
uniform float uTime, uState, uNoise, uSize, uCount;
uniform vec2 uPointer, uOffset, uSwirlCenter;
uniform float uScale, uSwirl, uSwirlScale;
// Motion blur: streaks run from where a particle is (aTail 0) to where it was (aTail 1)
uniform float uTrail, uStateStep, uScrollStep;
// Shockwaves: x, y and start time
uniform vec3 uBlast[3];
attribute float aTail;
attribute float aIndex;
attribute vec4 aSeed;
varying float vNoise;
varying float vDepth;
varying float vTail;
float T;

mat2 rot(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }

vec3 vortex() {
  float inward = fract(aSeed.z + T * .018);
  float r = mix(5.6, .55, pow(inward, .7));
  float arm = floor(aSeed.x * 4.) * 1.5708;
  float spread = (fract(aSeed.x * 4.) - .5);
  float a = arm + spread * spread * spread * 6. + 5.2 * log(r) * .55 + T * .22;
  vec3 p = vec3(cos(a) * r, 1.1 - 2.1 / (r + .35) + (aSeed.y - .5) * .28 * r, sin(a) * r);
  p.yz *= rot(-.72);
  p.xy *= rot(.28);
  return p * uSwirlScale + vec3(uSwirlCenter, 0.);
}
vec3 cloud() {
  vec3 p = (aSeed.xyz - .5) * vec3(26., 15., 14.);
  p += sin(T * .35 * (.4 + aSeed.w) + aSeed.yzx * 40.) * .7;
  // Most records are drawn into a slowly turning funnel
  float member = step(fract(aSeed.w * 13.), .78) * uSwirl;
  if (member > 0.) p = mix(p, vortex(), smoothstep(0., 1., clamp(member * 1.5 - aSeed.y * .5, 0., 1.)));
  return p;
}
vec3 stream() {
  float lane = floor(aSeed.y * 16.);
  float x = mod(aSeed.x * 24. + T * (.6 + aSeed.w * .9), 24.) - 12.;
  float y = (lane - 7.5) * .36 * (1. + .5 * sin(x * .3)) + sin(x * .45 + lane * .22 + T * .5) * .9;
  return vec3(x, y, (aSeed.z - .5) * 1.2 + cos(x * .4 + lane * .4) * 1.4);
}
vec3 lattice() {
  vec3 p = (floor(aSeed.xyz * 13.) - 6.) * .52;
  p.xz *= rot(T * .16);
  p.yz *= rot(.45);
  return p;
}
vec3 layers() {
  float layer = floor(aSeed.y * 5.);
  vec3 p = vec3((floor(aSeed.x * 46.) / 45. - .5) * 7.4, 0., (floor(aSeed.z * 46.) / 45. - .5) * 7.4);
  p.xz *= rot(.78 + sin(T * .15) * .25);
  p.y = (layer - 2.) * 1.35 + sin(p.x * .8 + T + layer) * .1;
  p.yz *= rot(-.5);
  return p;
}
vec3 globe() {
  float y = 1. - 2. * (aIndex + .5) / uCount;
  float r = sqrt(1. - y * y), a = aIndex * 2.399963;
  vec3 p = vec3(cos(a) * r, y, sin(a) * r) * 3.9;
  p.xz *= rot(T * .14);
  p.xy *= rot(.35);
  return p;
}
vec3 orbits() {
  float ring = floor(aSeed.y * 4.);
  float a = aSeed.x * 6.28318 + T * (.25 + ring * .08);
  float tube = aSeed.z * 6.28318;
  float r = 1.7 + ring * .75 + cos(tube) * .16;
  vec3 p = vec3(cos(a) * r, sin(a) * r, sin(tube) * .16);
  p.yz *= rot(1.1 + ring * .5);
  p.xy *= rot(ring * .7);
  p.xz *= rot(T * .12);
  return p;
}
vec3 node(float column, float pick) {
  float n = column < .5 || column > 3.5 ? 4. : 7.;
  float i = floor(pick * n);
  return vec3((column - 2.) * 1.9, (i - (n - 1.) * .5) * 1.05, sin(i * 2.4 + column * 1.7) * 1.3);
}
vec3 network() {
  float column = floor(aSeed.x * 4.);
  float along = fract(aSeed.z * 9. + T * .12);
  vec3 p = mix(node(column, fract(aSeed.y * 7.)), node(column + 1., fract(aSeed.y * 53.)), along);
  if (aSeed.x * 4. - column > .72) {
    float a = aSeed.z * 6.28318, y = fract(aSeed.y * 31.) * 2. - 1.;
    p = node(floor(aSeed.w * 5.), fract(aSeed.y * 7.)) + vec3(cos(a) * sqrt(1. - y * y), y, sin(a) * sqrt(1. - y * y)) * .24;
  }
  p.xz *= rot(sin(T * .2) * .5);
  return p;
}
vec3 shape(float i) {
  if (i < .5) return cloud();
  if (i < 1.5) return stream();
  if (i < 2.5) return lattice();
  if (i < 3.5) return orbits();
  if (i < 4.5) return layers();
  if (i < 5.5) return globe();
  return network();
}

void main() {
  T = uTime - aTail * uTrail;
  float state = clamp(uState - aTail * uStateStep, 0., 6.);
  float from = floor(state);
  // Particles leave at slightly different moments, so shapes pour into each other
  float t = clamp(fract(state) * 1.6 - aSeed.w * .6, 0., 1.);
  t = t * t * (3. - 2. * t);
  vec3 a = shape(from);
  vec3 b = shape(min(from + 1., 6.));
  vec3 p = mix(a, b, t);
  p += sin(aSeed.xyz * 60. + t * 5.) * sin(t * 3.14159) * 1.1;

  float structured = clamp(state, 0., 1.);
  p *= mix(1., uScale, structured);
  p.xy += uOffset * structured;

  vec2 away = p.xy - uPointer;
  float push = smoothstep(2.4, 0., length(away));
  p.xy += normalize(away + .0001) * push * .9;

  for (int i = 0; i < 3; i++) {
    float age = max(0., T - uBlast[i].z);
    vec2 d = p.xy - uBlast[i].xy;
    float reach = length(d);
    // The wave travels outward, throws particles, then lets them settle back
    float local = max(0., age - reach * .035);
    float force = 26. * local * exp(-local * 3.4) / (1. + reach * .32) * (.35 + aSeed.w);
    p.xy += d / (reach + .001) * force;
    p.z += (aSeed.z - .35) * force * 1.3;
  }
  p.y += aTail * uScrollStep * (.4 + aSeed.z);

  vec4 mv = modelViewMatrix * vec4(p, 1.);
  gl_Position = projectionMatrix * mv;
  vTail = aTail;
  vNoise = step(aSeed.w, uNoise);
  vDepth = smoothstep(22., 7., -mv.z);
  // On wide screens, dim the side where the skills text sits
  float textSide = structured * step(.01, uOffset.x) * smoothstep(-.1, -.5, gl_Position.x / gl_Position.w);
  vDepth *= 1. - .85 * textSide;
  gl_PointSize = uSize * (1. + vNoise * .7 + push) * (12. / -mv.z);
}
