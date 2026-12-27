// One particle set, nine arrangements: raw cloud, PROBLEM, collect, partitions, layers, gate, network, deliver, SOLVED.
uniform float uTime, uState, uNoise, uSize;
uniform vec2 uPointer, uOffset, uSwirlCenter;
uniform float uScale, uSwirl, uSwirlScale;
// Motion blur: streaks run from where a particle is (aTail 0) to where it was (aTail 1)
uniform float uTrail, uStateStep, uScrollStep;
// Shockwaves: x, y and start time
uniform vec3 uBlast[3];
attribute float aTail;
attribute vec4 aSeed;
// Where this particle sits in PROBLEM (xy) and in SOLVED (zw)
attribute vec4 aWords;
// Word width, height and vertical position
uniform vec3 uWord;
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
// Three separate sources pour through pipes into one store
vec3 collect() {
  float source = floor(aSeed.y * 3.) - 1.;
  float a = aSeed.z * 6.28318;
  if (fract(aSeed.y * 3.) > .68) {
    vec3 store = vec3(cos(a) * 1.25, (floor(fract(aSeed.x * 7.) * 9.) / 8. - .5) * 3.4, sin(a) * 1.25);
    store.yz *= rot(-.35);
    return store + vec3(3.3, 0., 0.);
  }
  float along = fract(aSeed.x + T * (.05 + aSeed.w * .05));
  float join = smoothstep(.15, .85, along);
  float tube = mix(.62, .2, join);
  float wobble = (1. - join) * sin(along * 30. + aSeed.w * 40. + T) * .22;
  return vec3(along * 6.3 - 3.7, source * mix(2.7, .55, join) + cos(a) * tube + wobble, sin(a) * tube);
}
// Data cut into eight partitions that split apart, get worked on and close up again
vec3 partitions() {
  vec3 cell = floor(aSeed.xyz * 12.) - 5.5;
  vec3 block = sign(cell);
  float beat = .5 - .5 * cos(T * 1.1);
  vec3 p = cell * .39 + block * (.1 + beat * beat * .95);
  p.xz *= rot(T * .16);
  p.yz *= rot(.45);
  return p;
}
// Three tables, each tidier than the one above it
vec3 layers() {
  float sheet = floor(aSeed.y * 3.);
  float column = floor(aSeed.x * 5.);
  float row = floor(aSeed.z * 14.);
  vec3 p = vec3((column + fract(aSeed.x * 5.) * .8 - 2.4) * 1.2, 0., (row - 6.5) * .4);
  // The heading row is a solid band
  if (row < 1.) p.z += (fract(aSeed.w * 17.) - .5) * .34;
  float loose = sheet * .5;
  p += loose * (fract(aSeed.wxz * 23.) - .5) * vec3(.3, .5, .5);
  p.xz *= rot(.62 + sin(T * .3) * .18);
  p.yz *= rot(-.5);
  p.y += (sheet - 1.) * 2.1 + sin(T * .8 + sheet) * .08;
  return p * .92;
}
// A gate: clean records pass in tidy lines, dirty ones are turned away
vec3 gate() {
  float a = aSeed.y * 6.28318;
  vec3 p;
  if (aSeed.x < .5) {
    float ring = floor(aSeed.x * 6.);
    float turn = a + T * (ring == 1. ? -.3 : .22);
    // Gaps make the turning visible, like a lock
    turn = (floor(turn * 1.9099) + fract(turn * 1.9099) * .8) / 1.9099;
    float r = 2.15 + ring * .5;
    p = vec3(cos(aSeed.z * 6.28318) * .16, cos(turn) * r, sin(turn) * r);
  } else {
    float x = fract(aSeed.z + T * .06) * 11. - 5.5;
    float lane = floor(aSeed.y * 7.) - 3.;
    float loose = smoothstep(.2, -3., x);
    p = vec3(x, lane * .3, (fract(aSeed.x * 40.) - .5) * .3);
    p += loose * (aSeed.wxz - .5) * vec3(.6, 3.4, 3.);
    if (aSeed.w < uNoise && x > -.4) p = vec3(-.4 - (x + .4) * .8, p.y - (x + .4) * .9, p.z);
  }
  p.xz *= rot(.75 + sin(T * .2) * .15);
  return p;
}
// Answers ripple out from the finished work
vec3 deliver() {
  float a = aSeed.y * 6.28318;
  vec3 p;
  if (aSeed.x < .3) {
    float y = 1. - 2. * aSeed.z, r = sqrt(1. - y * y);
    p = vec3(cos(a + T * .3) * r, y, sin(a + T * .3) * r) * (1.05 + .06 * sin(T * 3.));
  } else {
    float wave = fract(floor(aSeed.z * 6.) / 6. + T * .11);
    float r = 1.2 + wave * 3.6;
    p = vec3(cos(a) * r, sin(wave * 9. - T) * .12, sin(a) * r);
  }
  p.yz *= rot(-.62);
  p.xy *= rot(.2);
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
float hash(vec2 v) { return fract(sin(dot(v, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 word(vec2 at, float broken) {
  vec3 p = vec3(at * uWord.xy, (aSeed.z - .5) * .5);
  // Slices of the broken word keep slipping out of place, and some of it never sits still
  float slice = floor(at.y * 60.);
  float jolt = floor(T * 2.5);
  p.x += broken * step(.74, hash(vec2(slice, jolt))) * (hash(vec2(jolt, slice)) - .5) * .9;
  p += broken * step(aSeed.z, .1) * sin(T * .7 + aSeed.yxw * 50.) * vec3(1.1, 1.1, .8);
  p.y += uWord.z;
  return p;
}
vec3 place(vec3 p) { return p * uScale + vec3(uOffset, 0.); }
vec3 shape(float i) {
  if (i < .5) return cloud();
  if (i < 1.5) return word(aWords.xy, 1.);
  if (i < 2.5) return place(collect());
  if (i < 3.5) return place(partitions());
  if (i < 4.5) return place(layers());
  if (i < 5.5) return place(gate());
  if (i < 6.5) return place(network());
  if (i < 7.5) return place(deliver());
  return word(aWords.zw, 0.);
}

void main() {
  T = uTime - aTail * uTrail;
  float state = clamp(uState - aTail * uStateStep, 0., 8.);
  float from = floor(state);
  // Particles leave at slightly different moments, so shapes pour into each other
  float t = clamp(fract(state) * 1.6 - aSeed.w * .6, 0., 1.);
  t = t * t * (3. - 2. * t);
  vec3 a = shape(from);
  vec3 b = shape(min(from + 1., 8.));
  vec3 p = mix(a, b, t);
  p += sin(aSeed.xyz * 60. + t * 5.) * sin(t * 3.14159) * 1.1;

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
  float structured = smoothstep(1.2, 2., state) * smoothstep(8., 7.4, state);
  float textSide = structured * step(.01, uOffset.x) * smoothstep(-.1, -.5, gl_Position.x / gl_Position.w);
  vDepth *= 1. - .85 * textSide;
  // The two words sit flat, so they need extra weight to read clearly
  float asWord = smoothstep(.6, 1., state) * smoothstep(1.4, 1., state) + smoothstep(7.6, 8., state);
  vDepth = mix(vDepth, 1., asWord);
  gl_PointSize = uSize * (1. + asWord * .45 * (1. - vNoise)) * (1. + vNoise * .7 + push) * (12. / -mv.z);
}
