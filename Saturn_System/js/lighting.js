import * as THREE from 'three';

// Shader procedural fire — tidak butuh tekstur tambahan
const sunVertexShader = `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPosition;
  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vPosition = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const sunFragmentShader = `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vPosition;

  // Simplex-style noise
  vec3 mod289(vec3 x) { return x - floor(x * (1.0/289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0/289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

  float snoise(vec3 v) {
    const vec2 C = vec2(1.0/6.0, 1.0/3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i  = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g  = step(x0.yzx, x0.xyz);
    vec3 l  = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
      i.z + vec4(0.0, i1.z, i2.z, 1.0))
      + i.y + vec4(0.0, i1.y, i2.y, 1.0))
      + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j  = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x  = x_ * ns.x + ns.yyyy;
    vec4 y  = y_ * ns.x + ns.yyyy;
    vec4 h  = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2,p2), dot(p3,p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
    m = m * m;
    return 42.0 * dot(m*m, vec4(dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3)));
  }

  void main() {
    vec3 pos = vPosition * 2.5;

    // Noise berlapis — frekuensi & kecepatan berbeda
    float n1 = snoise(pos + vec3(0.0, 0.0, uTime * 0.25));
    float n2 = snoise(pos * 2.0 + vec3(uTime * 0.18, 0.0, 0.0));
    float n3 = snoise(pos * 4.0 - vec3(0.0, uTime * 0.30, 0.0));
    float n4 = snoise(pos * 8.0 + vec3(uTime * 0.12, uTime * 0.10, 0.0));

    float fire = n1 * 0.50 + n2 * 0.25 + n3 * 0.15 + n4 * 0.10;
    fire = fire * 0.5 + 0.5; // remap ke 0–1

    // Palet warna api: putih → kuning → oranye → merah
    vec3 col;
    if (fire > 0.80) {
      col = mix(vec3(1.0, 0.95, 0.6), vec3(1.0, 1.0, 1.0), (fire - 0.80) / 0.20);
    } else if (fire > 0.55) {
      col = mix(vec3(1.0, 0.45, 0.0), vec3(1.0, 0.95, 0.6), (fire - 0.55) / 0.25);
    } else if (fire > 0.30) {
      col = mix(vec3(0.7, 0.05, 0.0), vec3(1.0, 0.45, 0.0), (fire - 0.30) / 0.25);
    } else {
      col = mix(vec3(0.1, 0.0, 0.0), vec3(0.7, 0.05, 0.0), fire / 0.30);
    }

    // Limb darkening — tepi lebih gelap seperti matahari asli
    float limb = dot(vNormal, vec3(0.0, 0.0, 1.0));
    limb = clamp(limb, 0.0, 1.0);
    col *= (0.5 + 0.5 * limb);

    gl_FragColor = vec4(col, 1.0);
  }
`;

function makeGlowTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const center = size / 2;
  const gradient = ctx.createRadialGradient(center, center, 0, center, center, center);
  gradient.addColorStop(0.0,  'rgba(255, 240, 180, 0.9)');
  gradient.addColorStop(0.20, 'rgba(255, 160, 30,  0.6)');
  gradient.addColorStop(0.45, 'rgba(255, 80,  0,   0.25)');
  gradient.addColorStop(0.70, 'rgba(255, 30,  0,   0.08)');
  gradient.addColorStop(1.0,  'rgba(0,   0,   0,   0.0)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(canvas);
}

export function createLighting(scene) {
  const sunLight = new THREE.PointLight(0xfff1c8, 2.4, 0, 0);
  sunLight.position.set(0, 0, 0);
  sunLight.castShadow = true;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.bias = -0.0005;
  scene.add(sunLight);

  // Matahari pakai ShaderMaterial procedural fire
  const sunMaterial = new THREE.ShaderMaterial({
    vertexShader: sunVertexShader,
    fragmentShader: sunFragmentShader,
    uniforms: {
      uTime: { value: 0.0 }
    }
  });

  const sunMesh = new THREE.Mesh(
    new THREE.SphereGeometry(4.5, 64, 64),
    sunMaterial
  );
  scene.add(sunMesh);

  // Glow sprite
  const glowTex = makeGlowTexture();
  const glow = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: glowTex,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: 0.9
    })
  );
  glow.scale.set(22, 22, 1);
  scene.add(glow);

  const ambientLight = new THREE.AmbientLight(0xffffff, 0.14);
  scene.add(ambientLight);

  return { sunLight, sunMesh, sunMaterial, ambientLight, glow };
}