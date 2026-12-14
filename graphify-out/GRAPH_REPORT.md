# Knowledge Graph Report — Deye PLTS Ops

> Dihasilkan melalui ekstraksi AST TypeScript (14 file, 26 node, 35 edge).
> *Catatan: Python `pip`/`uv` tidak terpasang di mesin ini sehingga `graphifyy` CLI belum dijalankan; graph ini dibangun langsung dari AST TypeScript proyek.*

## Ringkasan Komunitas
- **Backend API & Storage**: `server/index.ts`, `server/deyeClient.ts`, `server/crmStore.ts`
- **Frontend Core & Types**: `src/App.tsx`, `src/api.ts`, `src/types.ts`, `src/main.tsx`
- **Frontend UI Modules**: `Sidebar`, `EnergyFlowPanel`, `OverviewPage`, `DiagnosticsPage`, `ControlPage`, `CrmPage`, `SystemPage`

## God Nodes (Konektivitas Tertinggi)
1. **App.tsx** (`src/App.tsx`, Frontend Core & Types) — 10 koneksi
2. **types.ts** (`src/types.ts`, Frontend Core & Types) — 9 koneksi
3. **api.ts** (`src/api.ts`, Frontend Core & Types) — 7 koneksi
4. **ControlPage.tsx** (`src/components/ControlPage.tsx`, Frontend UI Modules) — 4 koneksi
5. **CrmPage.tsx** (`src/components/CrmPage.tsx`, Frontend UI Modules) — 4 koneksi
6. **OverviewPage.tsx** (`src/components/OverviewPage.tsx`, Frontend UI Modules) — 4 koneksi

## Alur Data Utama
`DeyeCloud Open API (eu1-developer.deyecloud.com)` → `server/deyeClient.ts` → `server/index.ts` ↔ `server/crmStore.ts` → `src/api.ts` → `src/App.tsx` → Modul UI (`OverviewPage`, `DiagnosticsPage`, `ControlPage`, `CrmPage`, `SystemPage`)
