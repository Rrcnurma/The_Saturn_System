import GUI from 'https://cdn.jsdelivr.net/npm/lil-gui@0.19.2/dist/lil-gui.esm.min.js';

export function createGUI(system, orbitState, lighting, callbacks) {
  const gui = new GUI({ title: 'Control Panel', width: 300 });

  const transformParams = {
    posX: 0, posY: 0, posZ: 0,
    rotX: 0, rotY: 0, rotZ: 26.7,
    axialTilt: 26.7,   // slider khusus tilt Saturn
    scale: 1.0,
    autoRotate: true,
    rotSpeed: 0.20,
    orbitEnabled: true,
    wireframe: false,
    reset() {
      Object.assign(transformParams, {
        posX: 0, posY: 0, posZ: 0,
        rotX: 0, rotY: 0, rotZ: 26.7,
        axialTilt: 26.7,
        scale: 1.0
      });
      callbacks.onReset();
      gui.controllersRecursive().forEach(c => c.updateDisplay());
    }
  };

  const fTrans = gui.addFolder('Saturn Transformations');

  const fPos = fTrans.addFolder('Translasi (Local Offset)');
  fPos.add(transformParams, 'posX', -10, 10, 0.01).name('Position X');
  fPos.add(transformParams, 'posY', -10, 10, 0.01).name('Position Y');
  fPos.add(transformParams, 'posZ', -10, 10, 0.01).name('Position Z');

  const fRot = fTrans.addFolder('Rotasi');
  fRot.add(transformParams, 'rotX', -180, 180, 0.5).name('Rotation X');
  fRot.add(transformParams, 'rotY', -180, 180, 0.5).name('Rotation Y');
  fRot.add(transformParams, 'rotZ', -180, 180, 0.5).name('Rotation Z');
  fRot.add(transformParams, 'axialTilt', -90, 90, 0.1).name('Axial Tilt °');

  fTrans.add(transformParams, 'scale', 0.20, 3.00, 0.01).name('Scale (Uniform)');

  const fExtras = fTrans.addFolder('Extras');
  fExtras.add(transformParams, 'autoRotate').name('Auto-Rotate (Axial)');
  fExtras.add(transformParams, 'rotSpeed', 0, 1.5, 0.01).name('Rotate Speed');
  fExtras.add(transformParams, 'orbitEnabled').name('Orbit Enabled (Revolusi)');
  fExtras.add(transformParams, 'wireframe').name('Wireframe').onChange(v => {
    system.saturnMaterial.wireframe = v;
    system.ringMaterial.wireframe = v;
    system.titanMaterial.wireframe = v;
  });
  fExtras.add(transformParams, 'reset').name('↺ Reset Transform');

  const fOrbit = gui.addFolder('Orbit Speeds');
  fOrbit.add(orbitState, 'saturnOrbitSpeed', 0, 1, 0.01).name('Saturn Revolution Speed');
  fOrbit.add(orbitState, 'titanOrbitSpeed', 0, 2, 0.01).name('Titan Revolution Speed');

  const lightParams = {
    intensity: lighting.sunLight.intensity,
    color: '#fff1c8',
    ambient: lighting.ambientLight.intensity,
    lightX: 0, lightY: 0, lightZ: 0
  };

  const fLight = gui.addFolder('Lighting Controls');
  fLight.add(lightParams, 'intensity', 0, 8, 0.01).name('Light Intensity')
    .onChange(v => lighting.sunLight.intensity = v);
  fLight.addColor(lightParams, 'color').name('Light Color')
    .onChange(v => lighting.sunLight.color.set(v));
  fLight.add(lightParams, 'ambient', 0, 1, 0.01).name('Ambient Intensity')
    .onChange(v => lighting.ambientLight.intensity = v);

  const fLightPos = fLight.addFolder('Light Position');
  fLightPos.add(lightParams, 'lightX', -30, 30, 0.1).name('Light X')
  .onChange(v => {
    lighting.sunLight.position.x = v;
    lighting.sunMesh.position.x = v;
    if (lighting.glow) lighting.glow.position.x = v;
  });
  fLightPos.add(lightParams, 'lightY', -30, 30, 0.1).name('Light Y')
  .onChange(v => {
    lighting.sunLight.position.y = v;
    lighting.sunMesh.position.y = v;
    if (lighting.glow) lighting.glow.position.y = v;
  });
  fLightPos.add(lightParams, 'lightZ', -30, 30, 0.1).name('Light Z')
  .onChange(v => {
    lighting.sunLight.position.z = v;
    lighting.sunMesh.position.z = v;
    if (lighting.glow) lighting.glow.position.z = v;
  });

  fTrans.open();
  fPos.open();
  fRot.open();
  fOrbit.open();
  fLight.open();

  return { gui, transformParams };
}