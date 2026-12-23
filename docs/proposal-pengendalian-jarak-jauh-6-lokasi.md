# PROPOSAL PENGADAAN DAN PEMASANGAN

## SISTEM PENGENDALIAN JARAK JAUH BEBAN LISTRIK 3 FASA BERBASIS IoT PADA ENAM LOKASI  
**Bandar Udara Miangas**

| | |
|---|---|
| **Kepada** | Kepala Unit Penyelenggara Bandar Udara Miangas |
| **Diajukan oleh** | Tim Pengelola Dashboard PLTS Bandar Udara Miangas |
| **Tanggal** | 22 Desember 2026 |
| **Lokasi** | Bandar Udara Miangas |
| **Status** | Usulan / permohonan persetujuan |

---

## 1. Ringkasan Eksekutif

Sistem kelistrikan Bandar Udara Miangas saat ini melayani enam lokasi beban 3 fasa dari Panel Distribusi Utama (MDP) yang disuplai oleh PLN, PLTS, dan genset cadangan. Pemutusan dan penyambungan beban masih dilakukan secara manual di panel, sehingga pengelola tidak memiliki informasi status beban dari jauh dan memerlukan waktu untuk bertindak saat terjadi kondisi tidak normal.

Proposal ini mengusulkan pemasangan **kontaktor 3 fasa dan smart relay (relay pintar) pada setiap jalur beban** tanpa mengganti MCCB/MCB yang sudah terpasang. MCCB/MCB tetap berfungsi sebagai pengaman dan isolasi, sedangkan kontaktor berfungsi sebagai saklar operasi harian yang dapat dikendalikan dari web dashboard `plts.lupinlabs.lol`. Sistem tetap menyediakan mode pengoperasian manual di panel.

Estimasi biaya indikatif untuk enam lokasi adalah **Rp14.700.000,-** (di luar PPN), dengan opsi gateway lokal sebagai tambahan apabila diperlukan pengendalian yang tetap berjalan pada jaringan lokal.

---

## 2. Latar Belakang

1. Bandar Udara Miangas memiliki sistem kelistrikan hybrid dengan sumber PLN 35 kVA, PLTS 20 kWp, dan genset cadangan 100 kVA.
2. Terdapat enam lokasi beban 3 fasa yang perlu dipantau dan dikendalikan:
   - Terminal (Gedung Penumpang)
   - Power House
   - Kantor (Perkantoran)
   - PK-PPK (Perawatan Kendaraan)
   - Rumah Dinas
   - Pompa Air
3. Pengelola telah memiliki dashboard PLTS berbasis web yang menampilkan kondisi sistem kelistrikan dan Grid Map. Dashboard tersebut dapat dikembangkan untuk mengendalikan beban.
4. Pengendalian manual di panel memerlukan kehadiran petugas di lokasi, terutama pada malam hari, hari libur, atau saat kondisi cuaca ekstrem.

---

## 3. Permasalahan

| No | Permasalahan | Dampak |
|---|---|---|
| 1 | Beban hanya dapat dihidupkan/dimatikan dari panel secara manual | Respons terhadap kondisi darurat atau penghematan energi menjadi lambat |
| 2 | Status nyala/mati beban tidak diketahui dari jarak jauh | Petugas harus melakukan pengecekan fisik |
| 3 | Penggantian MCCB/MCB dengan perangkat pintar berisiko mengubah desain proteksi | Keamanan instalasi dan keandalan proteksi dapat menurun |
| 4 | Beban motor seperti pompa air memerlukan proteksi tambahan | Risiko kerusakan motor, pompa kering, atau gangguan fase |
| 5 | Kondisi lingkungan Miangas rentan petir, korosi, dan kelembapan | Perangkat elektronik perlu perlindungan yang memadai |

---

## 4. Tujuan dan Manfaat

### 4.1 Tujuan

1. Menyediakan sarana on/off beban 3 fasa dari jarak jauh melalui dashboard web.
2. Mempertahankan MCCB/MCB existing sebagai pengaman utama dan proteksi cabang.
3. Menyediakan monitoring status beban dan riwayat perintah.
4. Menyediakan mode manual di panel sebagai cadangan.
5. Meningkatkan keselamatan dan keandalan operasi sistem kelistrikan.

### 4.2 Manfaat

- Penghematan waktu dan tenaga petugas dalam pengoperasian beban.
- Pengurangan konsumsi energi pada lokasi yang tidak digunakan.
- Deteksi dini dan respons lebih cepat terhadap kondisi tidak normal.
- Data pemakaian listrik per lokasi untuk mendukung pengelolaan energi.
- Peningkatan kesiapan operasional bandar udara.

---

## 5. Ruang Lingkup

### 5.1 Lokasi Beban

| No | Lokasi | Jenis Beban | Fasa |
|---|---|---|---|
| 1 | Terminal | Gedung Penumpang | 3 fasa |
| 2 | Power House | Beban operasional | 3 fasa |
| 3 | Kantor | Perkantoran | 3 fasa |
| 4 | PK-PPK | Perawatan Kendaraan | 3 fasa |
| 5 | Rumah Dinas | Tempat Tinggal | 3 fasa |
| 6 | Pompa Air | Motor Pompa | 3 fasa |

### 5.2 Batasan Pekerjaan

1. **Tidak mengganti MCCB 100 A maupun MCB tap existing.** Seluruh pengaman existing tetap berfungsi sesuai desain.
2. Pekerjaan meliputi penambahan kontaktor 3 fasa, smart relay, rangkaian kontrol, indikator, dan saklar mode pada panel.
3. Pengendalian dilakukan pada jalur beban setelah MCCB/MCB existing.
4. Integrasi dilakukan ke dashboard web yang sudah ada.
5. Saklar pemilih sumber (Inverter/Off/Genset) dan MCCB utama tidak dikendalikan dari jarak jauh.

---

## 6. Prinsip Solusi

### 6.1 Alur Daya

```text
MCCB / MCB existing (tetap sebagai proteksi)
        │
        ▼
Kontaktor 3P (saklar operasi harian)
        │
        ▼
Beban 3 fasa (6 lokasi)
```

### 6.2 Alur Kendali

```text
Dashboard Web
      │
      ▼
API Server (autentikasi & validasi perintah)
      │
      ▼
Smart Relay (dry contact)
      │
      ▼
Coil Kontaktor 3P
      │
      ▼
Beban 3 fasa
```

### 6.3 Alasan Tidak Mengganti MCCB/MCB

- MCCB/MCB sudah memiliki rating, kurva, dan breaking capacity sesuai desain proteksi.
- Kontaktor jauh lebih murah dan mudah diganti dibanding MCCB utama.
- Pengaman tetap bekerja saat perangkat pintar atau jaringan internet mengalami gangguan.
- Sesuai prinsip instalasi: kontaktor bukan pengganti pengaman; kontaktor adalah perangkat switching.

---

## 7. Spesifikasi Teknis Ringkas

1. **Kontaktor 3 fasa**: coil 220 V AC, rating arus disesuaikan dengan arus nominal tiap beban; untuk pompa air menggunakan rating AC-3 dan dilengkapi thermal overload.
2. **Smart relay**: tipe dry-contact, mendukung Wi-Fi 2,4 GHz, terintegrasi dengan ecosystem Tuya atau setara; 4 channel per modul untuk efisiensi.
3. **Saklar mode panel**: `LOCAL / OFF / REMOTE` per lokasi, tombol START/STOP lokal untuk beban yang memerlukan, serta lampu indikator posisi.
4. **Rangkaian kontrol**: MCB kontrol 2 A, terminal, ferrule, kabel kontrol, dan label sesuai standar.
5. **Proteksi tambahan**: SPD tipe 2 3 fasa untuk panel, proteksi phase failure dan thermal overload untuk pompa.
6. **Enclosure**: box panel IP65, tahan UV dan korosi, sesuai kondisi lingkungan Bandar Udara Miangas.
7. **Komunikasi**: internet bandara yang tersedia; jaringan Wi-Fi 2,4 GHz di area panel; disarankan tersedia UPS kecil untuk router/gateway.
8. **Integrasi**: backend dashboard menyimpan konfigurasi lokasi, memanggil API smart relay, mencatat audit log, dan menampilkan status pada Grid Map.

---

## 8. Tahapan Implementasi

| Tahap | Kegiatan | Estimasi Waktu |
|---|---|---|
| 1 | Koordinasi, survei panel, pengukuran arus/FLA, verifikasi ketersediaan netral dan Wi-Fi | 1 minggu |
| 2 | Finalisasi desain, pengadaan perangkat | 2 minggu |
| 3 | Instalasi panel, kontaktor, smart relay, dan kabel kontrol | 2 minggu |
| 4 | Integrasi API dashboard, konfigurasi lokasi, pengujian | 1 minggu |
| 5 | Commissioning, uji beban, uji gagal jaringan, pelatihan, serah terima | 1 minggu |

Total estimasi: **5–7 minggu** setelah persetujuan dan ketersediaan perangkat.

---

## 9. Rencana Anggaran Biaya (Estimasi)

Harga merupakan estimasi indikatif pasar per Desember 2026, belum termasuk PPN, dan perlu dikonfirmasi melalui penawaran vendor sebelum pengadaan.

| No | Uraian | Volume | Satuan | Harga Satuan (Rp) | Jumlah (Rp) |
|---|---|---|---:|---:|---:|
| **A** | **Perangkat Keras** | | | | |
| 1 | Kontaktor 3P, coil 220 V (rating sesuai beban; AC-3 untuk pompa) | 6 | unit | 500.000 | 3.000.000 |
| 2 | Smart relay 4-channel dry-contact DIN (Tuya atau setara) | 2 | unit | 650.000 | 1.300.000 |
| 3 | Thermal overload relay + phase failure relay | 1 | set | 750.000 | 750.000 |
| 4 | Saklar LOCAL/OFF/REMOTE + tombol start/stop + lampu indikator | 6 | set | 150.000 | 900.000 |
| 5 | Box panel IP65, DIN rail, terminal, MCB kontrol, ferrule, label | 1 | set | 1.800.000 | 1.800.000 |
| 6 | Kabel kontrol, kabel daya tambahan, conduit, gland, aksesori | 1 | lot | 750.000 | 750.000 |
| 7 | SPD tipe 2 3 fasa + proteksi rangkaian kontrol | 1 | set | 850.000 | 850.000 |
| | **Subtotal Perangkat Keras** | | | | **9.350.000** |
| **B** | **Jasa dan Pengembangan** | | | | |
| 8 | Instalasi dan modifikasi panel oleh teknisi listrik berkompeten | 1 | lot | 2.000.000 | 2.000.000 |
| 9 | Integrasi dashboard/API, mapping 6 lokasi, audit log, pengujian | 1 | lot | 1.500.000 | 1.500.000 |
| 10 | Commissioning, dokumentasi, dan pelatihan operator | 1 | lot | 500.000 | 500.000 |
| | **Subtotal Jasa** | | | | **4.000.000** |
| | **Subtotal A + B** | | | | **13.350.000** |
| | **Biaya Kontingensi 10%** | | | | **1.335.000** |
| | **TOTAL ESTIMASI** | | | | **14.685.000** |
| | **Dibulatkan** | | | | **14.700.000** |

### Opsi Tambahan: Gateway Lokal (Opsional)

Apabila pengendalian juga harus tetap berjalan ketika internet/cloud mengalami gangguan, dapat ditambahkan gateway lokal di panel:

| Uraian | Estimasi (Rp) |
|---|---:|
| Gateway lokal (mini PC/ESP32) + casing + UPS kecil | 2.500.000 |
| Integrasi MQTT/Cloudflare Tunnel dan pengujian lokal | 1.500.000 |
| **Total Opsi Gateway Lokal** | **4.000.000** |

### Catatan Anggaran

1. Biaya listrik, internet, dan kabel feeder existing tidak termasuk.
2. Jika sebagian beban memiliki arus di atas 63 A, harga kontaktor dan kabel perlu disesuaikan.
3. Pekerjaan dapat dilaksanakan bertahap, misalnya 2 lokasi prioritas terlebih dahulu, kemudian 4 lokasi berikutnya.
4. Harga perangkat dapat berubah sesuai kurs, ketersediaan, dan penawaran vendor.

---

## 10. Analisis Risiko dan Mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Internet atau cloud gangguan | Beban tidak dapat dikendalikan dari web | Sediakan mode LOCAL di panel; smart relay tetap dapat dioperasikan manual; opsi gateway lokal |
| Petir dan lonjakan listrik | Kerusakan perangkat elektronik | Pasang SPD tipe 2, grounding yang baik, enclosure tertutup |
| Korosi udara laut | Terminal/komponen berkarat | Gunakan enclosure IP65, kabel tahan UV, terminal tinned, silica gel |
| Kesalahan urutan operasi | Beban sensitif terganggu | Konfirmasi sebelum on/off, jeda start antar beban, batas waktu operasional |
| Pompa air kering/overload | Kerusakan motor | Thermal overload, phase failure relay, proteksi dry-run, batas runtime |
| Akses tidak sah | Perintah tidak terkontrol | Autentikasi, role-based access, audit log, HTTPS |
| Pekerjaan saat bertegangan | Risiko keselamatan | LOTO, teknisi berkompeten, uji tegangan sebelum bekerja |

---

## 11. Keberlanjutan dan Operasional

1. Dokumen as-built, diagram panel, dan daftar perangkat diserahkan setelah commissioning.
2. Dua orang operator dilatih untuk menggunakan dashboard dan mengoperasikan mode manual.
3. Jadwal pemeriksaan rutin: kebersihan panel, kekencangan terminal, uji fungsi remote, dan uji mode local setiap 3–6 bulan.
4. Suku cadang minimal satu kontaktor dan satu smart relay disimpan untuk kebutuhan darurat.

---

## 12. Data yang Diperlukan Sebelum Pengadaan

1. Foto dan rating MCB tap masing-masing lokasi (arus, 3P/4P, merek).
2. Nameplate pompa air: daya kW/HP, arus nominal (FLA), metode starting.
3. Ketersediaan netral 220 V di panel untuk coil kontaktor dan rangkaian kontrol.
4. Kondisi ruang panel MDP dan area pemasangan.
5. Ketersediaan sinyal Wi-Fi 2,4 GHz dan internet di area panel.
6. Daftar lokasi yang diizinkan untuk dikendalikan dari jauh serta batasan operasionalnya.

---

## 13. Penutup

Demikian proposal ini disampaikan untuk menjadi bahan pertimbangan dan persetujuan. Dengan mempertahankan MCCB/MCB existing dan menambahkan kontaktor serta smart relay, sistem pengendalian jarak jauh dapat diterapkan dengan biaya yang relatif hemat, risiko proteksi yang minimal, dan tetap menyediakan pengoperasian manual di panel.

Kami mengharapkan dukungan dan persetujuan Bapak/Ibu untuk pelaksanaan kegiatan ini.

---

## Lembar Persetujuan

| | Pemohon | Mengetahui / Menyetujui |
|---|---|---|
| Jabatan | Tim Pengelola Dashboard PLTS | Kepala Unit Penyelenggara Bandar Udara Miangas |
| Nama | ................................ | ................................ |
| NIP/NIK | ................................ | ................................ |
| Tanda Tangan | ................................ | ................................ |
| Tanggal | ................................ | ................................ |

---

## Lampiran

- Diagram rangkaian remote pompa air 3 fase: `docs/remote-pompa-3phase.svg`
- Catatan teknis remote pompa air 3 fase: `docs/remote-pompa-3phase.md`
- Tampilan Grid Map sistem kelistrikan utama: menu Grid Map pada dashboard PLTS
