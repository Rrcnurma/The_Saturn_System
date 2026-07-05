import * as THREE from 'three';
import {
  createRenderer, createScene, createCamera, createControls,
  createStarfield, setupResize
} from './scene_setup.js';
import { createSaturnSystem, triangleCount } from './saturn.js';
import { createLighting } from './lighting.js';
import { createOrbitState, updateOrbits, createSaturnTrail } from './orbit_system.js';
import { createGUI } from './UI_controls.js';
import { createInteractionSystem } from './interaction_system.js';

const renderer = createRenderer();
const scene = createScene();
const camera = createCamera();
const controls = createControls(camera, renderer);

const stars = createStarfield(5000);
scene.add(stars);

const system = createSaturnSystem();
scene.add(system.saturnGroup);
createSaturnTrail(scene);

const lighting = createLighting(scene);
const orbitState = createOrbitState();

// Klik objek (Matahari/Saturn/Titan) → kamera zoom-in + popup deskripsi ilmiah
const interaction = createInteractionSystem({ camera, controls, renderer, system, lighting });

const { transformParams } = createGUI(system, orbitState, lighting, {
  onReset() { orbitState.saturnAxialSpin = 0; }
});

const TEX = {
  saturn:    '../assets/textures/saturnmap.jpg',
  ringColor: '../assets/textures/saturnringcolor.jpg',
  ringAlpha: '../assets/textures/saturnringpattern.gif'
};
const texLoader = new THREE.TextureLoader();

function loadTex(url) {
  return new Promise((resolve, reject) => {
    texLoader.load(
      url,
      tex => { tex.colorSpace = THREE.SRGBColorSpace; resolve(tex); },
      undefined,
      err => reject(err)
    );
  });
}

Promise.all([loadTex(TEX.saturn), loadTex(TEX.ringColor), loadTex(TEX.ringAlpha)])
  .then(([sat, rc, ra]) => {
    system.saturnMaterial.map = sat;
    system.saturnMaterial.needsUpdate = true;
    system.ringMaterial.map = rc;
    system.ringMaterial.alphaMap = ra;
    system.ringMaterial.needsUpdate = true;
    document.getElementById('loader').classList.add('hidden');
  })
  .catch(err => {
    console.warn('Texture load failed, using fallback colors.', err);
    system.saturnMaterial.color = new THREE.Color(0xe5c692);
    system.ringMaterial.color = new THREE.Color(0xc8a97a);
    system.ringMaterial.opacity = 0.7;
    document.getElementById('loader').classList.add('hidden');
  });

const saturnTris = triangleCount(system.saturnGeometry);
const ringTris   = triangleCount(system.ringGeometry);
const titanTris  = triangleCount(system.titanGeometry);
document.getElementById('poly-saturn').textContent = saturnTris.toLocaleString();
document.getElementById('poly-rings').textContent  = ringTris.toLocaleString();
document.getElementById('poly-count').textContent  = (saturnTris + ringTris + titanTris).toLocaleString();

setupResize(camera, renderer);

const clock        = new THREE.Clock();
const posXEl       = document.getElementById('pos-x');
const posYEl       = document.getElementById('pos-y');
const posZEl       = document.getElementById('pos-z');
const orbitAngleEl = document.getElementById('orbit-angle');
const titanAngleEl = document.getElementById('titan-angle');
const deg2rad      = THREE.MathUtils.degToRad;

// Toggle info overlay
const infoOverlay = document.getElementById('info-overlay');
const infoToggle  = document.getElementById('info-toggle');
infoToggle.addEventListener('click', () => {
  infoOverlay.classList.toggle('collapsed');
  infoToggle.textContent = infoOverlay.classList.contains('collapsed') ? '▼ show' : '▲ hide';
});

function animate() {
  requestAnimationFrame(animate);
  const dt = clock.getDelta();

  system.saturn.position.set(transformParams.posX, transformParams.posY, transformParams.posZ);
  system.rings.position.set(transformParams.posX, transformParams.posY, transformParams.posZ);

  if (transformParams.autoRotate) {
    orbitState.saturnAxialSpin += transformParams.rotSpeed * dt;
  }
  system.saturn.rotation.y = orbitState.saturnAxialSpin;
  system.rings.rotation.x  = -Math.PI / 2;

  system.saturnGroup.rotation.x = deg2rad(transformParams.rotX);
  system.saturnGroup.rotation.y = deg2rad(transformParams.rotY);
  system.saturnGroup.rotation.z = deg2rad(transformParams.axialTilt + transformParams.rotZ - 26.7);
  system.saturnGroup.scale.setScalar(transformParams.scale);

  updateOrbits(orbitState, dt, system, transformParams);

  stars.rotation.y += 0.00007;

  if (lighting.sunMaterial) {
    lighting.sunMaterial.uniforms.uTime.value += 0.012;
  }

  const worldPos = new THREE.Vector3();
  system.saturnGroup.getWorldPosition(worldPos);
  posXEl.textContent       = worldPos.x.toFixed(3);
  posYEl.textContent       = worldPos.y.toFixed(3);
  posZEl.textContent       = worldPos.z.toFixed(3);
  orbitAngleEl.textContent = THREE.MathUtils.radToDeg(orbitState.saturnOrbitAngle % (Math.PI * 2)).toFixed(1) + '°';
  titanAngleEl.textContent = THREE.MathUtils.radToDeg(orbitState.titanOrbitAngle  % (Math.PI * 2)).toFixed(1) + '°';

  interaction.update();

  controls.update();
  renderer.render(scene, camera);
}
animate();