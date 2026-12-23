# Graph Report - deye-plts-dashboard  (2026-12-15)

## Corpus Check
- cluster-only mode — file stats not available

## Summary
- 448 nodes · 901 edges · 15 communities (14 shown, 1 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 6 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- App Shell, Auth & Theming
- Grid Map Model & Topology
- Project Dependencies
- User Auth & Supabase Store
- Page Props & API Types
- Grid Map Persistence
- CRM & Audit Store
- Navigation & Shared Props
- User Management UI
- DXF Airport Map Viewer
- DeyeCloud API Client
- TypeScript Config
- CRM Page Handlers
- Vercel Deploy Config
- Deploy Script

## God Nodes (most connected - your core abstractions)
1. `GridMapPage()` - 36 edges
2. `App()` - 26 edges
3. `react` - 24 edges
4. `lucide-react` - 18 edges
5. `CrmStore` - 16 edges
6. `AirportDxfViewer()` - 15 edges
7. `OverviewResponse` - 13 edges
8. `AppearancePicker()` - 12 edges
9. `CustomSelect()` - 12 edges
10. `AdminUsersPage()` - 12 edges

## Surprising Connections (you probably didn't know these)
- `ReportsPageProps` --references--> `ThemeMode`  [EXTRACTED]
  src/components/ReportsPage.tsx → src/types.ts
- `AdminUsersPageProps` --references--> `UserProfile`  [EXTRACTED]
  src/components/AdminUsersPage.tsx → src/types.ts
- `OverviewPageProps` --references--> `ThemeMode`  [EXTRACTED]
  src/components/OverviewPage.tsx → src/types.ts
- `DiagnosticsPageProps` --references--> `OverviewResponse`  [EXTRACTED]
  src/components/DiagnosticsPage.tsx → src/types.ts
- `EnergyFlowPanelProps` --references--> `OverviewResponse`  [EXTRACTED]
  src/components/EnergyFlowPanel.tsx → src/types.ts

## Import Cycles
- None detected.

## Communities (15 total, 1 thin omitted)

### Community 0 - "App Shell, Auth & Theming"
Cohesion: 0.08
Nodes (38): App, AuthUser, getAuthToken(), setUnauthorizedHandler(), App(), AppearancePicker(), commitHsl(), previewHsl() (+30 more)

### Community 1 - "Grid Map Model & Topology"
Cohesion: 0.07
Nodes (34): buildBlankTemplate(), buildEdgePathPoints(), buildSolarDcTemplate(), computeDynamicEdgeFlow(), getActiveSupplyStatus(), getMidpoint(), getNodeAnchorPoint(), getSwitchActiveKey() (+26 more)

### Community 2 - "Project Dependencies"
Cohesion: 0.06
Nodes (48): dependencies, cors@^2.8.5, dotenv@^16.4.7, express@^5.1.0, lucide-react@^0.511.0, react@^19.1.0, react-dom@^19.1.0, recharts@^2.15.3 (+40 more)

### Community 3 - "User Auth & Supabase Store"
Cohesion: 0.10
Nodes (32): AuthUser, getSecret(), hashPassword(), signSessionToken(), StoredUser, toPublicUser(), UserProfile, UserRole (+24 more)

### Community 4 - "Page Props & API Types"
Cohesion: 0.08
Nodes (35): ControlPage, CrmPage, SystemPage, request, api, request(), setAuthToken(), ControlPage() (+27 more)

### Community 5 - "Grid Map Persistence"
Cohesion: 0.09
Nodes (28): buildAirportCableAglSeed(), buildAllDefaultSeeds(), buildElectricalMainGridSeed(), DATA_DIR, DATA_FILE, GridAglMarker, GridAglSummaryItem, GridAnchor (+20 more)

### Community 6 - "CRM & Audit Store"
Cohesion: 0.09
Nodes (15): ControlAuditLog, CrmStore, DATA_DIR, DATA_FILE, DbAuditRow, DbContactRow, DbTicketRow, defaultData() (+7 more)

### Community 7 - "Navigation & Shared Props"
Cohesion: 0.11
Nodes (23): DiagnosticsPage, EnergyFlowPanel, OverviewPage, Sidebar, lucide-react, react, UserFormState, AirportDxfViewerProps (+15 more)

### Community 8 - "User Management UI"
Cohesion: 0.10
Nodes (20): AdminUsersPage(), closeModal(), handleModalPhoto(), handleSubmit(), AdminUsersPageProps, EMPTY_FORM, ROLE_FILTER_OPTIONS, ROLE_OPTIONS (+12 more)

### Community 9 - "DXF Airport Map Viewer"
Cohesion: 0.09
Nodes (19): AIRPORT_DXF_DATA, AirportDxfData, DxfCircle, DxfPolyline, DxfText, AirportDxfViewer(), clientToSvg(), handlePointerMove() (+11 more)

### Community 10 - "DeyeCloud API Client"
Cohesion: 0.17
Nodes (5): DeyeCloudClient, DeyeConfig, num(), ParsedOverview, TelemetryMap

### Community 11 - "TypeScript Config"
Cohesion: 0.15
Nodes (12): compilerOptions, esModuleInterop, jsx, lib, module, moduleResolution, noEmit, resolveJsonModule (+4 more)

### Community 12 - "CRM Page Handlers"
Cohesion: 0.52
Nodes (7): CrmPage(), handleAddContact(), handleAddTicket(), handleCycleStatus(), handleDeleteContact(), handleDeleteTicket(), loadAll()

### Community 13 - "Vercel Deploy Config"
Cohesion: 0.40
Nodes (4): buildCommand, outputDirectory, rewrites, version

## Knowledge Gaps
- **9 isolated node(s):** `App`, `ControlPage`, `CrmPage`, `SystemPage`, `request` (+4 more)
  These have ≤1 connection - possible missing edges. (Counts symbols only; 170 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **1 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `Navigation & Shared Props` to `App Shell, Auth & Theming`, `Grid Map Model & Topology`, `Project Dependencies`, `Page Props & API Types`, `User Management UI`, `DXF Airport Map Viewer`?**
  _High betweenness centrality (0.239) - this node is a cross-community bridge._
- **What connects `App`, `ControlPage`, `CrmPage` to the rest of the system?**
  _9 weakly-connected nodes found - possible missing edges._
- **Should `App Shell, Auth & Theming` be split into smaller, more focused modules?**
  _Cohesion score 0.08282828282828283 - nodes in this community are weakly interconnected._
- **Why does `lucide-react` connect `Navigation & Shared Props` to `App Shell, Auth & Theming`, `Grid Map Model & Topology`, `Project Dependencies`, `Page Props & API Types`, `User Management UI`, `DXF Airport Map Viewer`?**
  _High betweenness centrality (0.200) - this node is a cross-community bridge._
- **Should `Grid Map Model & Topology` be split into smaller, more focused modules?**
  _Cohesion score 0.06531204644412192 - nodes in this community are weakly interconnected._
- **Why does `cors` connect `Project Dependencies` to `User Auth & Supabase Store`?**
  _High betweenness centrality (0.129) - this node is a cross-community bridge._
- **Should `Project Dependencies` be split into smaller, more focused modules?**
  _Cohesion score 0.05551020408163265 - nodes in this community are weakly interconnected._