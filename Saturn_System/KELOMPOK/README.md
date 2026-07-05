Ringkasan Proyek Saturn System — Komputer Grafik

Status Proyek
Project sudah jalan di http://127.0.0.1:5500 via Live Server VSCode. Semua fitur utama sudah berfungsi.

Struktur Folder Final
PROJEK KOMPUTER GRAFIK/
├── index.html
├── css/
│   └── style.css
├── js/
│   ├── main.js
│   ├── scene_setup.js
│   ├── saturn.js
│   ├── lighting.js
│   ├── orbit_system.js
│   └── UI_controls.js
└── assets/
    └── textures/
        ├── saturnmap.jpg
        ├── saturnringcolor.jpg
        ├── saturnringpattern.gif
        └── sunmap.jpg

Fitur yang Sudah Jalan ✅
Saturn dengan tekstur + cincin + shadow
Titan (bulan) mengorbit Saturn — hierarki 3 level
Matahari procedural fire shader (GLSL noise berlapis)
Glow matahari pakai canvas gradient + Sprite
Orbit Saturn elips (bukan lingkaran) — SATURN_A=28, SATURN_B=20
Trail orbit Saturn (kuning tipis) + trail orbit Titan (biru-abu)
Control Panel lil-gui: Translasi, Rotasi, Axial Tilt, Scale, Auto-Rotate, Wireframe, Orbit Speed, Lighting
Light Position X/Y/Z slider (matahari bisa digeser)
Technical Info real-time: posisi Saturn, orbit angle, polygon count
Toggle hide/show Technical Info panel
Starfield 5000 bintang

Yang Belum Dikerjakan ❌
Fitur klik objek → popup deskripsi ilmiah (Matahari/Saturn/Titan) — butuh raycasting + popup UI
Laporan PDF — workflow, analisis matriks T/R/S, screenshot
Video demo script narasi 2 menit
README.md pembagian kerja tim

Hal Penting untuk Dilanjutkan
Bug yang sudah diketahui dan sengaja dibiarkan:
"Saturn Position Y selalu 0 — ini benar secara sains (bidang ekliptika). Jelaskan di laporan sebagai inklinasi orbit 2.49° diabaikan."

Kode terakhir yang diubah:
UI_controls.js — sudah ada slider Axial Tilt + Light Position X/Y/Z
lighting.js — sunMesh ukuran 4.5, glow scale 22
scene_setup.js — kamera di (-18, 18, 52)
main.js — system.saturnGroup.rotation.z = deg2rad(transformParams.axialTilt)
Semua file JS pakai nama underscore (scene_setup.js, orbit_system.js, UI_controls.js) bukan hyphen.

Penjelasan Technical Info untuk Laporan:
X, Y, Z — world position Saturn, berubah seiring revolusi elips
Saturn Orbit Angle — sudut revolusi Saturn 0°–360°
Titan Orbit Angle — sudut revolusi Titan mengelilingi Saturn
Saturn Sphere / Rings — jumlah segitiga geometri (fixed, normal)
Total Polygons — total triangle count semua objek

Hierarki Transformasi 3 Level (penting untuk laporan)
Matahari (pusat, fixed)
  └── saturnGroup (revolusi elips mengelilingi Matahari)
        ├── saturn mesh (rotasi aksial + translasi lokal)
        ├── rings mesh
        └── titanOrbit (revolusi mengelilingi Saturn)
              └── titan mesh
Ini nested transformation / scene graph — parent matrix × child matrix. Wajib dijelaskan di laporan sebagai bukti pemahaman matriks transformasi gabungan.