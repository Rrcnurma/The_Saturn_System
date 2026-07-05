import * as THREE from 'three';

export function createSaturnSystem() {
  const saturnGroup = new THREE.Group();

  const SATURN_RADIUS = 4;
  const saturnGeometry = new THREE.SphereGeometry(SATURN_RADIUS, 96, 96);
  const saturnMaterial = new THREE.MeshPhongMaterial({
    color: 0xffffff, shininess: 6, specular: 0x222222
  });
  const saturn = new THREE.Mesh(saturnGeometry, saturnMaterial);
  saturn.castShadow = true;
  saturn.receiveShadow = true;
  saturnGroup.add(saturn);

  const RING_INNER = SATURN_RADIUS * 1.25;
  const RING_OUTER = SATURN_RADIUS * 2.30;
  const ringGeometry = new THREE.RingGeometry(RING_INNER, RING_OUTER, 128, 8);

  {
    const pos = ringGeometry.attributes.position;
    const uv  = ringGeometry.attributes.uv;
    const v   = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const r = v.length();
      const u = (r - RING_INNER) / (RING_OUTER - RING_INNER);
      uv.setXY(i, u, 1.0);
    }
    uv.needsUpdate = true;
  }

  const ringMaterial = new THREE.MeshPhongMaterial({
    color: 0xffffff, side: THREE.DoubleSide,
    transparent: true, shininess: 4,
    specular: 0x111111, depthWrite: false
  });
  const rings = new THREE.Mesh(ringGeometry, ringMaterial);
  rings.rotation.x = -Math.PI / 2;
  rings.castShadow = true;
  rings.receiveShadow = true;
  saturnGroup.add(rings);

  saturnGroup.rotation.z = THREE.MathUtils.degToRad(26.7);

  // Titan
  const titanOrbit = new THREE.Group();
  saturnGroup.add(titanOrbit);

  const TITAN_ORBIT_R = 9;
  const titanGeometry = new THREE.SphereGeometry(0.55, 32, 32);
  const titanMaterial = new THREE.MeshPhongMaterial({
    color: 0xc9a878, shininess: 3, specular: 0x111111
  });
  const titan = new THREE.Mesh(titanGeometry, titanMaterial);
  titan.position.set(TITAN_ORBIT_R, 0, 0);
  titan.castShadow = true;
  titan.receiveShadow = true;
  titanOrbit.add(titan);

  // Trail orbit Titan
  const titanTrailPoints = [];
  for (let i = 0; i <= 128; i++) {
    const a = (i / 128) * Math.PI * 2;
    titanTrailPoints.push(new THREE.Vector3(
      TITAN_ORBIT_R * Math.cos(a), 0, TITAN_ORBIT_R * Math.sin(a)
    ));
  }
  const titanTrail = new THREE.Line(
    new THREE.BufferGeometry().setFromPoints(titanTrailPoints),
    new THREE.LineBasicMaterial({ color: 0x8888aa, transparent: true, opacity: 0.25 })
  );
  saturnGroup.add(titanTrail);

  return {
    saturnGroup, saturn, rings,
    saturnMaterial, ringMaterial, saturnGeometry, ringGeometry,
    titanOrbit, titan, titanMaterial, titanGeometry,
    TITAN_ORBIT_R
  };
}

export function triangleCount(geom) {
  return geom.index
    ? geom.index.count / 3
    : geom.attributes.position.count / 3;
}