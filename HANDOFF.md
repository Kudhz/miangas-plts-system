# HANDOFF — PLN Tariff & Grid Map Main System

## Tujuan akhir
- Halaman PLN: tarif tetap P-1/TR Rp1.699,53/kWh + rekening minimum 40 × 35 kVA (Rp2.379.342/bulan, setara 1.400 kWh; minimum per bulan di kartu tahunan). Laporan energi menampilkan pemakaian PLN tanpa penghematan.
- Grid Map `electrical-main-grid` mengikuti diagram sistem kelistrikan: 4 seksi (Sumber Listrik, Inverter & Saklar, Panel Utama, Beban 6 Lokasi) dengan alur PLN/PLTS → Hybrid Inverter → MCB/MCCB 100A → Saklar Pemilih (Inverter/Off/Genset) → MDP → 6 beban; Genset 100 kVA → Saklar Pemilih.
- Ter-deploy ke produksi `https://plts.lupinlabs.lol`.

## Sedang dikerjakan
- **DRAFT / TIDAK DIAJUKAN (22 Des 2026):** proposal **Server NAS Berbasis PC Xeon untuk UPBU Kelas III Melonguane**. Sir memutuskan tidak melanjutkan karena sistem vital yang menumpuk di satu orang akan menyulitkan regenerasi/pindah tugas. Dokumen disimpan sebagai draft, jangan diajukan tanpa instruksi baru.
  - TOR: `docs/tor-server-nas-upbu-melonguane.md/.html/.pdf` (4 halaman)
  - RAB: `docs/rab-server-nas-upbu-melonguane.md/.html/.pdf` (3 halaman)
  - Total RAB: **Rp19.750.000** (belum termasuk PPN, sudah termasuk ongkir/ekspedisi ke Melonguane Rp1.500.000); NAS memakai **PC server Xeon E5-2680 v4 + casing tower NAS 12-bay Jonsbo N5** (tahap awal 2×4 TB mirror), SSD NVMe 128 GB boot, switch memakai perangkat existing; penandatangan surat RAB: Kepala Unit Listrik UPBU Kelas III Melonguane (Ferdinan Henry Q.E. Gaghauna).
  - Proposal IoT 6 lokasi tetap diarsipkan di `docs/tor-pengendalian-jarak-jauh-6-lokasi.*` dan `docs/rab-pengendalian-jarak-jauh-6-lokasi.*`.
  - Generator: `docs/build-tor-rab.py` (merender keempat dokumen).
- Grid Map baru + logika alur dinamis saklar pemilih selesai dibangun dan ter-deploy; belum commit git.

## Error terakhir
- Template Google Docs awalnya terkunci login; setelah akses diubah publik, isi kedua template berhasil diunduh dan diikuti.
- PDF TOR/RAB sempat terpotong/berantakan (baris tabel, daftar huruf, tanda tangan); sudah diperbaiki di `docs/build-tor-rab.py`.
- Login API admin produksi gagal karena env sensitif Vercel tidak bisa ditarik lokal, jadi reset dilakukan via migrasi otomatis server (bukan login admin).

## Sedang diperbaiki
- Tidak ada. Data `electrical-main-grid` lama (COS1/COS2) di Supabase produksi akan otomatis di-upgrade ke seed baru oleh `ensureSeeded()` pada request `/api/grid-maps` terautentikasi pertama setelah deploy (deteksi node `node-cos1`/`node-cos2`).

## Progres (selesai / belum)
- Selesai (Perbaikan indikator baterai, 23 Des 2026): tanda `BatteryPower` Deye dibuktikan negatif = charging (integral negatif 4,10 kWh ≈ counter charge 4,20 kWh; korelasi SOC 22:1). Backend `server/deyeClient.ts` kini menormalisasi semua nilai baterai ke konvensi umum positif = charging (`summary.batteryPowerW`, `battery.powerW`, `battery.currentA`, intraday `batteryW` dinegasi); `src/components/EnergyFlowPanel.tsx` logika `battDischarging` dibalik (`battPower < -5`). Terverifikasi: `tsc` bersih, build sukses, snapshot langsung raw −1997 → normalized +1997; deploy Vercel sukses, produksi `/api/status` ok, frontend HTTP 200.
- Selesai (Alert & Fault, 23 Des 2026): halaman **Alert & Fault** di dashboard + endpoint `GET /api/alerts?days=30|90|180` (auth, semua role). Backend `server/deyeClient.ts`: `getStationAlerts()` (maks. 180 hari/request) & `getDeviceAlerts()` (maks. 30 hari/request, dipecah otomatis per chunk) + `normalizeAlert()`; `server/index.ts` menggabungkan station+device, mengurutkan terbaru, dan mengembalikan summary (total/open/closed/failure/warning/notice). Frontend: `src/components/AlertsPage.tsx` (kartu ringkasan, filter jendela 30/90/180 hari, tabel waktu/level/status/kode/penyebab/solusi, empty state sehat), `src/api.ts` `getAlerts()`, tipe `AlertItem`/`AlertsResponse` di `src/types.ts`, menu "Alert & Fault" (ikon Siren) di `src/components/Sidebar.tsx`, rute `alerts` di `src/App.tsx` + kata kunci pencarian (alert/fault/alarm/gagal/error). Terverifikasi: `tsc --noEmit` bersih, `npm run build` sukses, endpoint lokal `GET /api/alerts?days=30` → `ok:true, summary total 0` (station 61625392, inverter 2503312667); deploy Vercel sukses, produksi `/api/status` ok, `/api/alerts` tanpa token → 401 (terproteksi), frontend HTTP 200.
- Hasil cek fault 23 Des 2026: `station/alertList` 180 hari = 0, `device/alertList` 180 hari = 0; telemetri sehat (GridStatus "Purchasing energy", GridRelayStatus "Pull-in").
- Selesai (PLN): fitur tarif dinamis dihapus, P-1/TR statis, rekening minimum, deploy & verifikasi live.
- Selesai (Grid Map): seed baru `server/electricalMainGridSeed.ts` (4 zona, 14 node, 13 edge, 6 beban); `server/gridMapStore.ts` impor seed + auto-upgrade map legacy COS di Supabase & lokal; `src/components/gridMapHelpers.ts` logika `node-selector` (I=Inverter, 0=Off, II=Genset) + fallback COS legacy + preset switch baru; label UI COS → Saklar Pemilih di `src/components/GridMapPage.tsx`.
- Verifikasi lokal: flow Inverter/Genset/Off benar (`selector I/II` energize MDP+beban; `0` memutus MDP+beban; genset hanya aktif di posisi II).
- Selesai (Proposal IoT — arsip): TOR & RAB format template resmi UPBU Melonguane, total Rp14.700.000, 6 lokasi 3 fasa, MCCB/MCB existing tetap, kontaktor 3P + smart relay dry-contact. Logo Kemenhub (`docs/kemenhub-logo.png`) ada di kop.
- Selesai (Proposal NAS): TOR & RAB Server NAS Berbasis PC Xeon UPBU Melonguane, total Rp19.750.000 (hardware Rp16.000.000 + ongkir Rp1.500.000 + jasa Rp1.300.000 + kontingensi 5% Rp940.000 + pembulatan Rp10.000), durasi 30 hari kalender. Unit: Xeon E5-2680 v4 (14C/28T), motherboard LGA2011-3 + slot M.2 NVMe, RAM 32 GB DDR4 ECC REG, HBA LSI 9211-8i IT mode, casing tower NAS 12-bay hot-swap Jonsbo N5/ekuivalen, PSU 650 W Gold kompak (maks. 160 mm), SSD NVMe 128 GB boot, UPS 1.500 VA, 2× HDD 4 TB (mirror/RAID 1), HDD eksternal 4 TB; switch pakai existing; OS TrueNAS SCALE/ekuivalen, container/VM ringan, akses VPN/tunnel. 10 slot bay tersisa untuk ekspansi HDD bertahap (di luar RAB). Ongkir sudah dimasukkan; kontingensi 5% dan jasa Rp1.300.000 agar total tetap di bawah Rp20 juta.
- Belum: cek visual langsung Grid Map di akun produksi (perlu login user), commit git.

## File terkait
- `src/components/AlertsPage.tsx` (baru), `server/deyeClient.ts`, `server/index.ts`, `src/types.ts`, `src/api.ts`, `src/App.tsx`, `src/components/Sidebar.tsx`
- `server/electricalMainGridSeed.ts` (baru), `server/gridMapStore.ts`
- `src/components/gridMapHelpers.ts`, `src/components/GridMapPage.tsx`
- `src/components/PlnPage.tsx`, `server/deyeClient.ts`, `server/index.ts`, `src/types.ts`
- `docs/tor-server-nas-upbu-melonguane.*`, `docs/rab-server-nas-upbu-melonguane.*` (proposal aktif)
- `docs/tor-pengendalian-jarak-jauh-6-lokasi.*`, `docs/rab-pengendalian-jarak-jauh-6-lokasi.*` (arsip proposal IoT)
- `docs/build-tor-rab.py`, `docs/kemenhub-logo.png`
- `HANDOFF.md`

## Langkah berikutnya
- Kirim TOR & RAB NAS PDF ke Sir; bila ada revisi nama/penandatangan/tanggal/harga/spesifikasi, edit file `.md` lalu jalankan `python3 docs/build-tor-rab.py`.
- Buka Grid Map di produksi dengan akun login untuk memicu migrasi otomatis & cek tampilan; bila perlu reset manual admin: `POST /api/grid-maps/electrical-main-grid/reset`.
- Commit git bila diminta.
