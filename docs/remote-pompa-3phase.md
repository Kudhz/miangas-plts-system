# Remote Manual Pompa Air 3 Fase 380 V — Diagram & BOM

Dokumen ini untuk pompa **3 fase 380 V** dengan kontrol **remote manual** dari HP/dashboard.
Tidak memakai sensor level otomatis. Tetap disarankan memakai proteksi pompa kering dan batas waktu maksimum.

> **Penting:** MCCB tetap berfungsi sebagai proteksi dan isolasi. Saklar operasional harian adalah kontaktor 3 fase (K1), bukan MCCB. Smart relay hanya mengontrol coil kontaktor, bukan memutus arus pompa.

Diagram visual: `docs/remote-pompa-3phase.svg` (PNG: `docs/remote-pompa-3phase.png`).

## 1. Asumsi awal

- Suplai 3 fase 380 V, netral tersedia untuk kontrol 220 V.
- Sensor otomatis bak penampungan existing **tidak dipakai** karena sering rusak akibat cuaca ekstrem di Miangas; kontrol utama sepenuhnya remote manual dari HP/dashboard.
- MCCB 3P existing tetap dipakai.
- Pompa memakai starting langsung (DOL) atau panel existing.
- Jika pompa memakai star-delta/soft starter, rangkaian kontrol harus disesuaikan dengan panel existing.
- Data nameplate pompa belum diketahui; nilai kontaktor, overload, dan kabel harus dikonfirmasi dari FLA pompa.

## 2. Diagram daya

```text
L1  L2  L3   N   PE
|   |   |    |   |
+---+---+    |   |
    MCCB 3P  |   |
    |  |  |  |   |
    K1 Kontaktor 3P
    |  |  |
    F2 Thermal Overload
    |  |  |
    M  3~  Pompa
```

## 3. Diagram kontrol

```text
L1 ─ MCB 2A ─ E-STOP NC ─ F2 NC ─ Phase Failure NC ─ Selector COM
                                                     ├─ LOCAL  → START NO (∥ K1 aux NO) ─┐
                                                     ├─ OFF    → terputus               ├─ STOP NC ─ K1 coil ─ N
                                                     └─ REMOTE → Smart Relay COM/NO ─────┘
```

Keterangan:
- **LOCAL**: tombol START/STOP di panel; START NO paralel dengan K1 aux NO untuk self-holding.
- **OFF**: rangkaian kontrol terputus; pompa tidak bisa start dari lokal maupun remote.
- **REMOTE**: kontak smart relay (COM/NO) menutup/membuka rangkaian coil K1.
- **STOP NC** dan **E-STOP NC** tetap memutus coil di semua mode.
- **F2 NC** memutus kontrol saat overload.
- **Phase failure NC** memutus kontrol saat fase hilang/urutan salah.
- **K1 aux NO** hanya untuk self-holding mode lokal.
- Smart relay harus bertipe **dry contact** (COM/NO), bukan output yang membawa arus pompa.
- Smart relay harus mode **maintained/latching** (kontak menutup terus selama pompa jalan), bukan momentary pulse.

## 4. BOM

| No | Komponen | Spesifikasi / contoh | Qty | Catatan |
|---|---|---|---|---|
| 1 | MCCB 3P | Existing, rating sesuai pompa | 1 | Proteksi dan isolasi; jangan dijadikan saklar harian |
| 2 | Kontaktor 3P | AC-3, coil 220 V; contoh LC1D18/LC1D25 atau setara | 1 | Rating AC-3 harus ≥ FLA pompa |
| 3 | Thermal overload relay | Range arus mencakup FLA pompa; contoh LRD21/LRD22 | 1 | Set ke arus nominal pompa |
| 4 | Phase failure/sequence relay | 3 fase 380 V; contoh APR-3 atau setara | 1 | Mencegah pompa jalan dengan fase hilang/terbalik |
| 5 | Smart relay dry contact | Shelly Pro 1, Sonoff DIN, atau modul industri | 1 | Hanya untuk coil kontaktor |
| 6 | MCB kontrol | 2 A, 2P | 1 | Proteksi rangkaian kontrol |
| 7 | Selector switch | 3 posisi: REMOTE / OFF / LOCAL, 22 mm | 1 | Wajib ada manual override |
| 8 | Push button start | NO, hijau, 22 mm | 1 | Mode lokal |
| 9 | Push button stop | NC, merah, 22 mm | 1 | Mode lokal dan stop umum |
| 10 | Emergency stop | Mushroom NC, lockable | 1 | Wajib |
| 11 | Auxiliary contact | NO untuk K1 | 1 | Self-holding dan feedback status |
| 12 | Pilot lamp | 220 V: run / off / trip | 3 | Indikator panel |
| 13 | Enclosure | IP65, ukuran sesuai komponen | 1 | Material dan ukuran sesuai lokasi |
| 14 | DIN rail, terminal, cable gland, ferrule, label | Sesuai kebutuhan | 1 set | Rapi dan mudah dirawat |
| 15 | SPD / surge protection | Tipe 2, 3 fase | 1 | Sangat disarankan untuk lokasi rawan petir |
| 16 | Proteksi pompa kering | Current relay / flow switch / dry-run relay | 1 | Disarankan meski tanpa sensor level |
| 17 | Gateway lokal | Raspberry Pi / mini PC / Home Assistant / ESP32 | 1 | Penghubung dashboard ke smart relay |
| 18 | Router / akses internet | WiFi/4G di lokasi pompa | 1 | Untuk kontrol dari luar |
| 19 | Cloudflare Tunnel | Di gateway lokal | 1 | Akses aman tanpa membuka port router |
| 20 | UPS kecil | Untuk gateway dan router | 1 | Agar kontrol tetap hidup saat listrik putus |
| 21 | Energy meter 3 fase / CT | Opsional | 1 | Monitoring arus dan energi pompa |

## 5. Panduan sizing

- Hitung FLA dari nameplate pompa. Jika hanya diketahui daya:
  `I ≈ P / (√3 × 380 × PF × efisiensi)`.
- Kontaktor AC-3 dipilih dengan rating **≥ FLA**; untuk starting langsung, beri margin.
- Thermal overload diset tepat ke FLA pompa (atau sesuai rekomendasi pabrikan).
- MCCB existing harus sesuai karakteristik motor; jika sering trip saat start, perlu evaluasi curve/rating.
- Kabel daya dan kontrol mengikuti PUIL, panjang kabel, dan kondisi lingkungan.
- Pompa di atas sekitar 7,5 kW sebaiknya memakai star-delta, soft starter, atau VFD sesuai kondisi; kontrol remote harus mengikuti urutan starting tersebut.

## 6. Integrasi dashboard

```text
HP → Dashboard (Vercel) → API → Cloudflare Tunnel → Gateway lokal → Smart Relay → K1 → Pompa
```

Dashboard Vercel tidak bisa langsung mengakses IP lokal. Karena itu gateway lokal wajib ada. Gateway menyimpan:
- status pompa,
- batas waktu maksimum,
- jadwal (opsional),
- log perintah dan alarm,
- mode aman saat internet putus.

Rekomendasi keamanan:
- Autentikasi dan role admin/operator.
- Konfirmasi sebelum start/stop.
- Audit log setiap perintah.
- Timeout perintah remote.
- Batas runtime maksimum.
- Tetap sediakan selector LOCAL/OFF/REMOTE di panel.

## 7. Data yang masih diperlukan

Kirim foto nameplate pompa dan panel existing, lalu konfirmasi:
- merek/tipe pompa,
- daya HP/kW,
- FLA,
- sambungan star/delta,
- metode starting,
- rating MCCB existing,
- ketersediaan netral,
- jarak pompa ke panel,
- ada/tidak internet di lokasi pompa.

## 8. Catatan keselamatan

- Pemasangan 380 V harus oleh teknisi listrik berkompeten.
- Lakukan lockout/tagout sebelum bekerja.
- Pastikan grounding, RCBO/RCD, dan enclosure sesuai kondisi lokasi.
- Jangan mencoba mengontrol pompa dengan relay murah yang tidak sesuai rating.
- Uji urutan fase dan arah putaran pompa sebelum commissioning.
- Uji E-stop, overload, phase failure, dan mode OFF sebelum dipakai.

## 9. Catatan lokasi Miangas (cuaca ekstrem, korosi, petir)

Karena sensor level existing sudah tidak dipakai, berikut hal yang perlu diperhatikan untuk panel dan gateway:

- **Enclosure**: minimal IP65; lebih baik IP66/IP67. Gunakan polycarbonate UV-stabilized atau stainless 304/316.
- **Korosi udara laut**: hindari komponen besi terbuka; gunakan kabel tahan UV, cable gland menghadap ke bawah dengan drip loop, dan terminal tinned/copper.
- **Petir dan surge**: pasang SPD tipe 2 pada suplai 3 fase dan suplai kontrol 220 V; grounding panel dan perangkat harus benar.
- **Elektronik**: smart relay, gateway, dan router sebaiknya di dalam enclosure kering; pertimbangkan conformal coating dan silica gel/breather.
- **Proteksi pompa kering**: karena tidak ada sensor level, ini semakin penting. Gunakan current relay di panel (mendeteksi arus pompa turun saat kering) atau flow switch di pipa; gateway juga membatasi runtime maksimum.
- **Jika nanti ingin otomatis lagi**: pilih sensor non-contact (ultrasonic/radar IP67) yang terpasang di tutup bak, atau electrode relay dengan elektroda stainless, dan lindungi kabel sensornya dari surge. Jangan pakai float switch murah yang terpapar matahari/hujan langsung.
- **Manual override**: selector LOCAL/OFF/REMOTE dan tombol stop fisik wajib tetap ada di panel.
