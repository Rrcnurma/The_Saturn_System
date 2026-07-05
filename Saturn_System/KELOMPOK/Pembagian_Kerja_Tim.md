# Saturn System — Komputer Grafik Proyek Akhir

Tema: Scientific Visualization (Tata Surya)

## Pembagian Tugas
- [Nama kamu]: Development (struktur modul js/, orbit system, lighting, GUI), debugging
- [Nama teman 1]: Source kode awal (index.html), quality-check teknis
- [Nama teman 2]: Laporan PDF, video demo, presentasi

## Fitur
- Manipulasi objek: translasi, rotasi, scaling via GUI (Sub-CPMK0901.4)
- Hierarki transformasi 3 level: Matahari -> Saturn (revolusi + rotasi aksial) -> Titan (revolusi)
- Pencahayaan: PointLight (Matahari) + AmbientLight, shadow mapping aktif (Sub-CPMK0902.2)
- Info teknis real-time: posisi, sudut orbit, jumlah polygon

## Sumber Aset
- Tekstur Saturn & cincin: jeromeetienne/threex.planets (GitHub)
- Three.js r160, lil-gui 0.19.2

## Cara Menjalankan
Buka index.html lewat local server (misal Live Server VSCode), karena ES module
butuh HTTP, tidak bisa dibuka langsung via file://