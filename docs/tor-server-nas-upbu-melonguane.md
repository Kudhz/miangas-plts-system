<div class="kop">
<img src="kemenhub-logo.png" alt="Logo Kementerian Perhubungan" class="kop-logo">
<div class="kop-text">
<div class="kop-line1">KEMENTERIAN PERHUBUNGAN</div>
<div class="kop-line2">DIREKTORAT JENDERAL PERHUBUNGAN UDARA</div>
<div class="kop-line3">BANDAR UDARA MELONGUANE</div>
<div class="kop-address">Kompleks Bandar Udara Melonguane<br>Telepon : - | e-mail : bandara_melonguane@yahoo.com | Kode Pos : 95885</div>
</div>
</div>

<div class="doc-title">
PENGADAAN DAN INSTALASI SERVER NAS BERBASIS PC XEON UNTUK ARSIP DIGITAL, BACKUP, DAN LAYANAN SERVER LOKAL PADA UNIT PENYELENGGARA BANDAR UDARA KELAS III MELONGUANE
</div>

| | |
|---|---|
| Kementerian/Lembaga | Kementerian Perhubungan |
| Unit Eselon I | Direktorat Jenderal Perhubungan Udara |
| Program | Pengelolaan dan Penyelenggaraan Transportasi Udara |
| Hasil | Tercapainya Pengelolaan dan Penyelenggaraan Transportasi Udara yang aman, nyaman, dan selamat |
| Unit Eselon II/Satker | Bandar Udara Melonguane |
| Kegiatan | Pembangunan, Rehabilitasi dan Pemeliharaan Prasarana Bandar Udara |
| Indikator Kinerja Kegiatan | Tercapainya Efisiensi Pembangunan, Pemeliharaan/Perawatan, dan Pengelolaan Data serta Fasilitas Penunjang Operasional Bandar Udara Melonguane |
| Satuan Ukur dan Jenis Kegiatan | Paket, Pengadaan dan Instalasi Server NAS Berbasis PC Xeon untuk Arsip Digital, Backup, dan Layanan Server Lokal |
| Volume | 1,00 Paket |

## A. LATAR BELAKANG

### 1. Dasar Hukum

Peraturan perundang-undangan yang melandasi usulan kegiatan Pengadaan dan Instalasi Server NAS Berbasis PC Xeon untuk Arsip Digital, Backup, dan Layanan Server Lokal pada Unit Penyelenggara Bandar Udara Kelas III Melonguane, Kabupaten Kepulauan Talaud ini adalah:

<ol type="a">
<li>Undang-Undang Nomor 1 Tahun 2009 tentang Penerbangan;</li>
<li>Peraturan Pemerintah Nomor 70 Tahun 2001 tentang Kebandarudaraan;</li>
<li>Peraturan Presiden Nomor 16 Tahun 2018 tentang Pengadaan Barang/Jasa Pemerintah sebagaimana telah diubah dengan Peraturan Presiden Nomor 12 Tahun 2021 beserta petunjuk teknisnya, serta ketentuan teknis operasional pengadaan barang/jasa secara elektronik;</li>
<li>Peraturan Menteri Perhubungan Nomor 112 Tahun 2017 tentang Pedoman dan Proses Perencanaan di Lingkungan Kementerian Perhubungan;</li>
<li>Peraturan Pemerintah Nomor 71 Tahun 2019 tentang Penyelenggaraan Sistem dan Transaksi Elektronik;</li>
<li>Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi.</li>
</ol>

### 2. Gambaran Umum

Unit Penyelenggara Bandar Udara (UPBU) Kelas III Melonguane merupakan unit pelaksana teknis di lingkungan Direktorat Jenderal Perhubungan Udara yang berada di Kabupaten Kepulauan Talaud, Provinsi Sulawesi Utara. Dalam menjalankan tugas pelayanan penerbangan dan administrasi perkantoran, UPBU Melonguane beserta Satuan Pelayanan Miangas menghasilkan dokumen digital yang cukup banyak, antara lain surat-menyurat, data kepegawaian, laporan keuangan, dokumen pengadaan, data Barang Milik Negara (BMN), laporan operasional penerbangan, gambar teknis, serta dokumentasi kegiatan.

Saat ini penyimpanan data tersebut masih tersebar pada komputer pribadi pegawai, flash disk, hard disk eksternal, dan layanan penyimpanan awan pribadi. Kondisi ini menyebabkan data sulit dibagikan secara terkendali, pencarian arsip memerlukan waktu, pencadangan masih dilakukan secara manual, serta rentan terhadap kehilangan, kerusakan perangkat, serangan malware, dan akses yang tidak berwenang. Ketergantungan pada internet juga menjadi kendala ketika koneksi terganggu, terutama untuk layanan internal yang seharusnya dapat diakses dari jaringan kantor.

Untuk mengatasi kondisi tersebut diperlukan pengadaan dan instalasi server Network Attached Storage (NAS) terpusat yang berfungsi sebagai arsip digital, media berbagi berkas, dan sistem pencadangan otomatis, sekaligus dapat menjalankan layanan server lokal berbasis container dan mesin virtual seperti portal intranet, arsip dokumen, dan dashboard internal. Volume berkas video dari unit Humas dan Hubungan Masyarakat/Public Relations cukup besar sehingga membutuhkan kapasitas penyimpanan dan jumlah bay yang lebih banyak serta dapat ditambah secara bertahap tanpa mengganti server.

Rancangan yang diusulkan menggunakan server berbasis PC dengan prosesor Xeon E5-2680 v4 (14 core/28 thread), motherboard LGA2011-3 yang mendukung RAM DDR4 ECC REG dan slot M.2 NVMe, RAM 32 GB DDR4 ECC REG, HBA LSI 9211-8i mode IT, casing tower NAS 12-bay hot-swap (Jonsbo N5 atau ekuivalen), PSU 650 W 80+ Gold berukuran kompak, SSD NVMe 128 GB untuk boot, UPS 1.500 VA, serta dua HDD NAS 4 TB sebagai penyimpanan awal dan HDD eksternal 4 TB untuk salinan cadangan. Switch jaringan memanfaatkan perangkat yang sudah tersedia di kantor. Tahap awal penyimpanan menggunakan konfigurasi mirror/RAID 1, sedangkan slot bay yang tersisa disiapkan untuk penambahan HDD video dan arsip secara bertahap. Dengan pendekatan local-first, layanan kantor tetap dapat diakses meskipun internet terputus, sedangkan akses jarak jauh hanya dilakukan melalui VPN atau tunnel terautentikasi tanpa membuka port berbagi berkas secara langsung ke internet.

## B. PENERIMA MANFAAT

Penerima manfaat utama kegiatan ini adalah pegawai dan unit kerja UPBU Kelas III Melonguane serta Satuan Pelayanan Miangas, yang akan memperoleh kemudahan dalam menyimpan, mencari, berbagi, dan mencadangkan dokumen kantor secara terpusat dan terkendali.

Selain itu, pimpinan dan unit pengelola data memperoleh perlindungan arsip yang lebih baik melalui RAID, backup berkala, pembatasan hak akses, dan pemantauan dasar. Pemangku kepentingan Bandar Udara Melonguane, termasuk pengguna jasa penerbangan, juga memperoleh manfaat tidak langsung berupa pelayanan administrasi dan operasional yang lebih cepat, tertib, dan andal.

## C. STRATEGI PENCAPAIAN KELUARAN

### 1. Metode Pelaksanaan

Metode yang diterapkan dalam pelaksanaan kegiatan Pengadaan dan Instalasi Server NAS Berbasis PC Xeon untuk Arsip Digital, Backup, dan Layanan Server Lokal ini mengacu pada ketentuan pengadaan barang/jasa pemerintah yang berlaku, yaitu Peraturan Presiden Nomor 16 Tahun 2018 tentang Pengadaan Barang/Jasa Pemerintah sebagaimana telah diubah dengan Peraturan Presiden Nomor 12 Tahun 2021 beserta petunjuk teknisnya, serta ketentuan teknis operasional pengadaan barang/jasa secara elektronik.

Secara teknis, pelaksanaan dilakukan sebagai berikut:

1. **Survei dan analisis kebutuhan** kapasitas penyimpanan, jumlah pengguna, titik jaringan, daya listrik, pendinginan, dan kesiapan lokasi penempatan server.
2. **Pengadaan perangkat** sesuai spesifikasi minimum dan ketentuan garansi, meliputi PC server Xeon E5-2680 v4, motherboard LGA2011-3 dengan slot M.2 NVMe, RAM 32 GB DDR4 ECC REG, HBA LSI 9211-8i mode IT, casing tower NAS 12-bay hot-swap, PSU 650 W 80+ Gold kompak, SSD NVMe 128 GB, UPS 1.500 VA, dua HDD NAS 4 TB, dan HDD eksternal 4 TB, termasuk ongkos kirim/ekspedisi ke Melonguane, packing kayu, dan asuransi pengiriman. Switch jaringan tidak diadakan karena memanfaatkan perangkat yang sudah tersedia.
3. **Instalasi fisik** berupa penempatan casing tower NAS, pemasangan komponen, UPS, penataan kabel Cat6/SAS, serta pelabelan jalur data dan daya.
4. **Instalasi dan konfigurasi server NAS** meliputi sistem operasi berbasis Linux (TrueNAS SCALE atau ekuivalen), storage pool ZFS dengan mirror/RAID 1 untuk dua HDD awal, folder bersama per unit kerja, akun pengguna, grup, hak akses (ACL), kuota, snapshot, dan protokol SMB.
5. **Konfigurasi backup otomatis** dari komputer pegawai ke NAS dan backup berkala dari NAS ke HDD eksternal dengan pola 3-2-1; salinan eksternal disimpan terpisah dari ruang server.
6. **Konfigurasi layanan server lokal** berbasis container (Docker) dan/atau mesin virtual (VM) sesuai persetujuan, antara lain portal intranet, arsip dokumen, dashboard internal, reverse proxy, dan pemantauan dasar perangkat.
7. **Konfigurasi akses jarak jauh aman** melalui VPN atau Cloudflare Tunnel dengan autentikasi berlapis; port SMB, RDP, IPMI, dan antarmuka administrasi server tidak dibuka langsung ke internet.
8. **Pengujian dan commissioning** meliputi uji berbagi berkas, uji hak akses, simulasi gangguan satu disk, uji kelistrikan UPS, dan uji restore data dari backup.
9. **Dokumentasi, pelatihan, dan serah terima** meliputi manual singkat, daftar akun dan hak akses, prosedur backup dan restore, pelatihan operator, serta berita acara serah terima.

Penyediaan komponen bekas/refurbished hanya diperbolehkan untuk komponen utama tertentu (CPU, motherboard, RAM, HBA, dan casing) dengan garansi penjual minimal 3 (tiga) bulan dan harus dinyatakan secara tertulis dalam penawaran. Perangkat baru seperti PSU, SSD, HDD, UPS, dan aksesori jaringan wajib bergaransi resmi minimal 1 (satu) tahun.

### 2. Tahapan dan Waktu Pelaksanaan

Kegiatan dilaksanakan dengan tahapan sebagai berikut:

<ol type="a">
<li>Pekerjaan persiapan, koordinasi, survei lokasi, dan analisis kebutuhan;</li>
<li>Pekerjaan pengadaan dan pengiriman perangkat;</li>
<li>Pekerjaan instalasi casing, jaringan, UPS, dan perangkat NAS;</li>
<li>Pekerjaan konfigurasi RAID, berbagi berkas, backup, dan layanan server lokal;</li>
<li>Pekerjaan pengujian, uji restore, pelatihan, dokumentasi, dan serah terima.</li>
</ol>

Dengan perkiraan jadwal pelaksanaan sebagai berikut:

| Tahapan | M1 | M2 | M3 | M4 |
|---|:---:|:---:|:---:|:---:|
| Survei, analisis kebutuhan, kesiapan lokasi | ✓ | | | |
| Pengadaan dan pengiriman perangkat | | ✓ | | |
| Instalasi casing, jaringan, UPS, dan NAS | | | ✓ | |
| Konfigurasi RAID, sharing, backup, layanan lokal | | | ✓ | |
| Pengujian, uji restore, pelatihan, serah terima | | | | ✓ |

Keterangan: M = Minggu.

## D. KURUN WAKTU PENCAPAIAN KELUARAN

Dengan memperhatikan lokasi dan sifat kegiatan yang dilaksanakan, maka waktu pelaksanaan kegiatan ini sekurang-kurangnya selama **30 (tiga puluh) hari kalender** terhitung sejak ditandatanganinya Kontrak, dengan masa garansi perangkat sesuai ketentuan vendor, minimal 3 (tiga) bulan untuk komponen refurbished dan minimal 1 (satu) tahun untuk perangkat baru.

## E. BIAYA YANG DIPERLUKAN

Untuk melaksanakan kegiatan Pengadaan dan Instalasi Server NAS Berbasis PC Xeon untuk Arsip Digital, Backup, dan Layanan Server Lokal pada Unit Penyelenggara Bandar Udara Kelas III Melonguane diperlukan biaya sebesar **Rp19.750.000,- (Sembilan Belas Juta Tujuh Ratus Lima Puluh Ribu Rupiah)** yang bersumber dari APBN Sektoral Perhubungan, yang kiranya dialokasikan pada Daftar Isian Pelaksanaan Anggaran (DIPA) Bandar Udara Melonguane Tahun Anggaran 2027, dengan rincian sebagaimana terlampir dalam dokumen Rencana Anggaran Biaya (RAB). Biaya tersebut sudah termasuk ongkos kirim/ekspedisi ke Melonguane, packing kayu, dan asuransi pengiriman.

<div class="signature">
<div class="signature-date">Melonguane, ................ Desember 2026</div>
<div class="signature-title">KUASA PENGGUNA ANGGARAN<br>UPBU MELONGUANE</div>
<div class="signature-space"></div>
<div class="signature-name">SAYYID SEGAF ALGADRI, S.Sos.</div>
<div class="signature-detail">Penata Tkt. I (III/d)</div>
<div class="signature-detail">NIP 19730107 199303 1 001</div>
</div>
