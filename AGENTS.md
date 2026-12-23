# AGENTS.md — Miangas PLTS System (deye-plts-dashboard)

Panduan navigasi kode untuk AI agent. Baca ini sebelum eksplorasi struktural.

## Graph arsitektur

- Lokasi: `graphify-out/graph.json` (data), `graphify-out/graph.html` (visual, untuk manusia), `graphify-out/GRAPH_REPORT.md` (ringkasan + audit)
- Dibangun: 15 Desember 2026 · 448 node · 901 edge · 15 komunitas
- Status: **code-only** (AST). Layer semantik tidak ada karena tanpa LLM key.
- Graph ini statis. Tidak ada watcher. Bisa basi setelah kode berubah.

## Kapan pakai graph

Pertanyaan struktural — "siapa memanggil X", "di mana Y didefinisikan", "jalur A ke B",
"file apa saja yang mengimpor modul ini" — jawab lewat graph dulu:

```bash
graphify def NAME                 # lokasi definisi (file:line)
graphify callers NAME             # siapa yang memanggil NAME
graphify callees NAME             # NAME memanggil apa
graphify callers NAME --depth 3   # efek berantai kalau NAME berubah
graphify chain FROM TO            # jalur panggilan
graphify importers FILE           # siapa mengimpor file/modul ini
graphify outline FILE             # daftar simbol + baris, tanpa baca utuh
graphify query "pertanyaan"       # pertanyaan luas lintas banyak file
```

Untuk pencarian literal (string UI, nama env, komentar), tetap pakai `rg` / grep —
graph tidak menyimpan isi teks.

## Aturan hemat token

- **Jangan baca `graphify-out/graph.json` mentah.** Ukurannya 356 KB dan akan membanjiri konteks.
  Pakai perintah di atas, yang keluar hanya beberapa baris `file:line`.
- Setelah perintah graph menunjuk lokasi, baca hanya bagian file yang relevan
  (pakai `offset`/`limit`), bukan seluruh file.
- `GRAPH_REPORT.md` aman dibaca utuh (8 KB) untuk gambaran besar.

## Menjaga graph tetap akurat

Jalankan setelah mengubah `.ts`/`.tsx` secara signifikan (menambah/menghapus komponen,
memindahkan fungsi, mengubah import):

```bash
graphify update .          # inkremental, hanya file berubah, tanpa token
graphify . --code-only     # bangun ulang penuh kalau struktur banyak berubah
graphify cluster-only .    # hanya hitung ulang komunitas + report
```

Setelah update, perbarui tanggal "Dibangun" di atas.

## Yang perlu diketahui soal isi graph

- Nama komunitas sudah dinamai manual (App Shell, Grid Map Model, DXF Airport Map Viewer, dst).
  `graphify label` akan menimpanya dengan placeholder kalau tidak ada LLM key — jangan dijalankan.
- Satu komponen muncul sebagai 3 node: `fn:...`, `export:...`, dan `src_..._name`.
  Node `fn:`/`export:` hanya punya 1 edge. Peringatan "isolated node" di report hampir selalu
  berasal dari lapisan ini, **bukan** tanda kode terputus.
- `supabase/schema.sql` dan `supabase/migrations/*.sql` tidak masuk graph
  (`tree_sitter_sql` belum terpasang). Baca manual kalau menyentuh skema DB.
- `api/index.ts`, `src/main.tsx`, `vite.config.ts` tidak menghasilkan simbol (wajar: entry re-export).

## Konteks proyek

- Frontend: React 19 + Vite + Tailwind v4 + Recharts (`src/`)
- Backend: Express 5 + TSX (`server/`), entry serverless Vercel (`api/index.ts`)
- Data: Supabase (user, tiket, kontak, audit) + file store fallback (`data/`)
- Integrasi: DeyeCloud Open API (`server/deyeClient.ts`)
- Deploy: Vercel, proyek `miangas-plts-system`
- Titik masuk UI: `src/App.tsx` — page router sederhana via state `page`, bukan react-router
- Guard admin: ternary `isAdmin` di `src/App.tsx` (sekitar baris 355 dan 369), bukan middleware
