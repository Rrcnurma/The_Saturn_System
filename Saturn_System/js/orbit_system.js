import * as THREE from 'three';

// Parameter elips Saturn
const SATURN_A = 28; // semi-major axis (sumbu X)
const SATURN_B = 20; // semi-minor axis (sumbu Z) — lebih pendek = elips

export function createOrbitState() {
  return {
    saturnOrbitAngle: 0,
    titanOrbitAngle:  0,
    saturnOrbitSpeed: 0.12,
    titanOrbitSpeed:  0.55,
    saturnAxialSpin:  0
  };
}

// Panggil sekali di main.js untuk bikin garis trail elips Saturn
export function createSaturnTrail(scene) {
  const points = [];
  for (let i = 0; i <= 256; i++) {
    const a = (i / 256) * Math.PI * 2;
    points.push(new THREE.Vector3(
      SATURN_A * Math.cos(a),
      0,
      SATURN_B * Math.sin(a)
    ));
  }
  const trail = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(points),
    new THREE.LineBasicMaterial({ color: 0xffc658, transparent: true, opacity: 0.18 })
  );
  scene.add(trail);
  return trail;
}

export function updateOrbits(state, dt, system, transformParams) {
  if (transformParams.orbitEnabled) {
    state.saturnOrbitAngle += state.saturnOrbitSpeed * dt;
    state.titanOrbitAngle  += state.titanOrbitSpeed  * dt;
  }

  // Posisi elips Saturn langsung di-set (bukan pivot rotation)
  const x = SATURN_A * Math.cos(state.saturnOrbitAngle);
  const z = SATURN_B * Math.sin(state.saturnOrbitAngle);
  system.saturnGroup.position.set(x, 0, z);

  // Titan tetap orbit lingkaran mengelilingi Saturn
  system.titanOrbit.rotation.y = state.titanOrbitAngle;
}