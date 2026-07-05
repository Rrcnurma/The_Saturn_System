import * as THREE from 'three';

// ============================================================
// Data deskripsi ilmiah untuk setiap objek yang bisa diklik.
// Dipakai untuk mengisi popup dan menentukan jarak fokus kamera.
// ============================================================
const OBJECT_INFO = {
  sun: {
    title: 'Matahari',
    tag: 'Bintang · G-type Main Sequence',
    text: 'Matahari adalah bintang deret utama tipe-G yang menyumbang lebih dari 99.8% massa Tata Surya. Energinya berasal dari reaksi fusi nuklir hidrogen menjadi helium di inti, dengan suhu inti mencapai kurang lebih 15 juta °C dan suhu permukaan (fotosfer) sekitar 5.500°C. Cahaya kehidupan ini menempuh jarak 150 juta kilometer membutuhkan waktu sekitar 8 menit 20 detik untuk mencapai Bumi.',
    focusDistance: 34,
    minDistanceOverride: 18
  },
  saturn: {
    title: 'Saturnus',
    tag: 'Planet Gas Raksasa · Planet ke-6',
    text: 'Saturnus adalah planet gas raksasa dengan sistem cincin paling ikonik di Tata Surya, tersusun dari jutaan partikel es dan batuan. Kepadatan Saturnus lebih rendah dari air (0.687 g/cm³), sehingga secara teori bisa mengapung di lautan raksasa. Diameternya kurang lebih 9 kali Bumi, dan hingga kini tercatat memiliki 146+ bulan yang mengorbitnya.',
    focusDistance: 15,
    minDistanceOverride: 9
  },
  titan: {
    title: 'Titan',
    tag: 'Bulan Terbesar Saturnus',
    text: 'Titan adalah bulan terbesar Saturnus dan satu-satunya bulan di Tata Surya yang memiliki atmosfer tebal, didominasi gas nitrogen. Titan memiliki danau dan sungai metana-etana cair di permukaannya — satu-satunya benda langit selain Bumi yang diketahui punya siklus cairan yang stabil. Ukurannya bahkan lebih besar dari planet Merkurius.',
    focusDistance: 4.2,
    minDistanceOverride: 2
  }
};

const easeInOutCubic = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * Sistem interaksi klik-objek: raycasting + kamera zoom-in smooth + popup sains.
 * Tidak menyentuh index.html maupun style.css — UI dibangun & di-inject via JS.
 *
 * @param {object} deps
 * @param {THREE.PerspectiveCamera} deps.camera
 * @param {import('three/addons/controls/OrbitControls.js').OrbitControls} deps.controls
 * @param {THREE.WebGLRenderer} deps.renderer
 * @param {object} deps.system   - hasil createSaturnSystem() dari saturn.js
 * @param {object} deps.lighting - hasil createLighting() dari lighting.js
 */
export function createInteractionSystem({ camera, controls, renderer, system, lighting }) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  const pickables = [
    { mesh: system.saturn, key: 'saturn' },
    { mesh: system.rings, key: 'saturn' },
    { mesh: system.titan, key: 'titan' },
    { mesh: lighting.sunMesh, key: 'sun' }
  ];

  // ---- state mesin kamera ----
  let mode = 'free'; // 'free' | 'transition' | 'focused'
  let focusKey = null;
  let focusMesh = null;
  const lastWorldPos = new THREE.Vector3();

  let tweenStart = 0;
  const tweenDuration = 1.1;
  const startPos = new THREE.Vector3();
  const endPos = new THREE.Vector3();
  const startTarget = new THREE.Vector3();
  const endTarget = new THREE.Vector3();
  let onTweenComplete = null;

  const savedView = { pos: new THREE.Vector3(), target: new THREE.Vector3() };
  const savedMinDistance = controls.minDistance;

  const ui = buildPopupUI(() => closeFocus());

  function pickAt(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(pickables.map(p => p.mesh), false);
    if (hits.length === 0) return null;
    const found = pickables.find(p => p.mesh === hits[0].object);
    return found ? found.key : null;
  }

  function focusOn(key) {
    const entry = pickables.find(p => p.key === key);
    if (!entry) return;

    if (mode === 'free') {
      savedView.pos.copy(camera.position);
      savedView.target.copy(controls.target);
    }

    focusKey = key;
    focusMesh = entry.mesh;
    const info = OBJECT_INFO[key];

    const worldPos = new THREE.Vector3();
    focusMesh.getWorldPosition(worldPos);

    const dir = new THREE.Vector3().subVectors(camera.position, controls.target);
    if (dir.lengthSq() < 0.0001) dir.set(0, 0.3, 1);
    dir.normalize();

    startPos.copy(camera.position);
    endPos.copy(worldPos).addScaledVector(dir, info.focusDistance);
    startTarget.copy(controls.target);
    endTarget.copy(worldPos);

    controls.minDistance = info.minDistanceOverride;
    controls.enabled = false;
    mode = 'transition';
    tweenStart = performance.now() / 1000;

    onTweenComplete = () => {
      mode = 'focused';
      controls.enabled = true;
      lastWorldPos.copy(worldPos);
      ui.show(info);
    };
  }

  function closeFocus() {
    if (mode === 'free') return;

    startPos.copy(camera.position);
    endPos.copy(savedView.pos);
    startTarget.copy(controls.target);
    endTarget.copy(savedView.target);

    controls.enabled = false;
    mode = 'transition';
    tweenStart = performance.now() / 1000;
    ui.hide();

    onTweenComplete = () => {
      mode = 'free';
      focusKey = null;
      focusMesh = null;
      controls.enabled = true;
      controls.minDistance = savedMinDistance;
    };
  }

  // ---- deteksi klik vs drag (biar OrbitControls tidak ke-trigger popup) ----
  let downX = 0, downY = 0, downT = 0;
  renderer.domElement.addEventListener('pointerdown', (e) => {
    downX = e.clientX; downY = e.clientY; downT = performance.now();
  });
  renderer.domElement.addEventListener('pointerup', (e) => {
    const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
    const dt = performance.now() - downT;
    if (dist > 6 || dt > 500) return; // ini drag/orbit, bukan klik

    if (mode !== 'free') return; // sedang transisi/fokus, klik canvas tidak retrigger
    const key = pickAt(e.clientX, e.clientY);
    if (key) focusOn(key);
  });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeFocus();
  });

  // ---- dipanggil tiap frame dari animate() di main.js ----
  function update() {
    if (mode === 'transition') {
      const t = Math.min((performance.now() / 1000 - tweenStart) / tweenDuration, 1);
      const e = easeInOutCubic(t);
      camera.position.lerpVectors(startPos, endPos, e);
      controls.target.lerpVectors(startTarget, endTarget, e);
      if (t >= 1) {
        const cb = onTweenComplete;
        onTweenComplete = null;
        if (cb) cb();
      }
    } else if (mode === 'focused' && focusMesh) {
      // objek tetap berevolusi/berotasi — kamera "mengikuti" mempertahankan sudut pandang user
      const worldPos = new THREE.Vector3();
      focusMesh.getWorldPosition(worldPos);
      const delta = new THREE.Vector3().subVectors(worldPos, lastWorldPos);
      if (delta.lengthSq() > 0) {
        camera.position.add(delta);
        controls.target.add(delta);
      }
      lastWorldPos.copy(worldPos);
    }
  }

  return { update };
}

// ============================================================
// Popup UI — dibangun & disuntik lewat JS (append ke <head>/<body>).
// index.html dan style.css tidak diubah sama sekali.
// ============================================================
function buildPopupUI(onClose) {
  const style = document.createElement('style');
  style.id = 'object-popup-style';
  style.textContent = `
    #object-popup {
      position: fixed;
      top: 50%;
      right: 32px;
      transform: translateY(-50%) translateX(24px);
      width: 340px;
      max-width: calc(100vw - 64px);
      padding: 22px 24px;
      background: rgba(15, 18, 32, 0.68);
      backdrop-filter: blur(18px);
      -webkit-backdrop-filter: blur(18px);
      border: 1px solid rgba(255, 198, 88, 0.25);
      border-radius: 14px;
      box-shadow: 0 12px 40px rgba(0, 0, 0, 0.55);
      z-index: 20;
      font-family: 'JetBrains Mono', ui-monospace, monospace;
      color: #f0f0f5;
      opacity: 0;
      pointer-events: none;
      transition: opacity 0.35s ease, transform 0.35s ease;
    }
    #object-popup.visible {
      opacity: 1;
      transform: translateY(-50%) translateX(0);
      pointer-events: auto;
    }
    #object-popup .tag {
      font-size: 9.5px;
      letter-spacing: 2px;
      color: #ffc658;
      text-transform: uppercase;
      margin-bottom: 10px;
    }
    #object-popup h3 {
      font-family: 'Space Grotesk', sans-serif;
      font-weight: 600;
      font-size: 22px;
      color: #fff;
      margin-bottom: 12px;
    }
    #object-popup p {
      font-size: 12.5px;
      line-height: 1.65;
      color: #c7c9dc;
    }
    #object-popup .hint {
      margin-top: 16px;
      font-size: 10px;
      letter-spacing: 0.5px;
      color: #5a5e76;
    }
    #object-popup .close-btn {
      position: absolute;
      top: 12px;
      right: 14px;
      background: none;
      border: none;
      color: #8b8fa8;
      font-size: 13px;
      cursor: pointer;
      font-family: inherit;
    }
    #object-popup .close-btn:hover { color: #ffc658; }
    @media (max-width: 720px) {
      #object-popup {
        right: 50%;
        top: auto;
        bottom: 24px;
        transform: translateX(50%) translateY(12px);
        width: calc(100vw - 48px);
      }
      #object-popup.visible { transform: translateX(50%) translateY(0); }
    }
  `;
  document.head.appendChild(style);

  const el = document.createElement('div');
  el.id = 'object-popup';
  el.innerHTML = `
    <button class="close-btn" aria-label="Tutup">✕ close</button>
    <div class="tag"></div>
    <h3></h3>
    <p></p>
    <div class="hint">Drag untuk lihat dari sudut lain · Esc untuk kembali</div>
  `;
  document.body.appendChild(el);
  el.querySelector('.close-btn').addEventListener('click', onClose);

  return {
    show(info) {
      el.querySelector('.tag').textContent = info.tag;
      el.querySelector('h3').textContent = info.title;
      el.querySelector('p').textContent = info.text;
      requestAnimationFrame(() => el.classList.add('visible'));
    },
    hide() {
      el.classList.remove('visible');
    }
  };
}