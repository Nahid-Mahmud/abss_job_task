# DispatchFlow — Logistics & Delivery Route Dispatch Console

Frontend console built with **React 19**, **TypeScript**, **Vite**, **Material UI (v9)**, **Redux Toolkit (RTK Query + normalized slice)**, **Axios**, **@dnd-kit**, and **Firebase Authentication**.

> **Live Preview:** https://dispatch-flow-flame.vercel.app

---

## Features

### Authentication & Role-Based Routing

- Firebase Email/Password authentication with session persistence (`onAuthStateChanged`).
- Strict 3-route architecture: `/login`, `/admin`, `/workspace`.
- Explicit allowlist role resolver (`src/config/authConfig.ts`): unknown Firebase accounts are rejected and signed out immediately.
- One-click **Fill Demo Credentials** buttons on `/login`.
- Light/dark theme toggle shared across the console (`useColorScheme`).

### Admin Console (`/admin`)

- **Master Table tab (default):** 10-column MUI table with sticky left (`Tracking ID`) and right (`Actions`) columns, horizontal `TableContainer` scroll, `noWrap` truncation with `Tooltip`, pagination, mobile card view, instant search + Status/Priority/City filters, inline Priority & Status editing, and **Reset Demo Data**.
- **Dispatch Board tab:** Split-screen `@dnd-kit` board (`Unassigned shipments` ↔ `Active driver route`) with pool priority filter chips, live route load meter (`stops/8 · items · COD`), **Sort Express first**, **Unassign failed**, quick assign/unassign buttons, and `<DragOverlay>`.
- **Manifest Drawer:** Slide-over right-hand `Drawer` displaying recipient details, status/priority badges, conditional driver note alert, itemized cart table with thumbnails, and subtotal/discount/COD totals.

### Driver Workspace (`/workspace`)

- Live KPI strip: **Assigned stops**, **Completed deliveries** (`LinearProgress`), **Remaining COD cash**, and **Failed stops**.
- **Next stop spotlight:** Highlights the active `#1` stop with full address, phone, COD total, expandable `Manifest (N)` table (`MUI Collapse`), and `Deliver` / `Fail` actions.
- **Compact draggable route sequence:** Vertical `@dnd-kit` queue for `Out for Delivery` stops only. Drag any stop to `#1` (or click the promote icon) to make it the Next stop; **Sort Express first** sorts active stops by priority.
- **Completed & failed section:** Non-draggable collapsible history with `driverNote` alert, `Manifest (N)`, and `Reopen`.
- **Failure Note Dialog:** Shared by both Admin and Driver workflows with quick-select reason chips and required-note validation.

---

## Architecture & Data Flow

```text
Axios Instance (src/redux/axios.ts)
  → Custom RTK Query baseQuery (src/redux/axiosBaseQuery.ts)
  → RTK Query API: getUsers(25) & getCarts(20) (concurrent Promise.all)
  → Deterministic Mapper (TRK-1001..TRK-1004 driver, TRK-1005..TRK-1020 pool)
  → Normalized Redux Slice (ids + entities, persisted to localStorage)
  → Memoized createSelector KPIs, filters, pool & route queue
```

### Persistence Scope & Limitations

- Shipment state is persisted in `localStorage` under a versioned key (`dispatchflow_state_v1`).
- Admin ↔ Driver edits stay synced within the **same browser profile** (including across tabs via a `storage` event listener).
- Hard refreshes hydrate from `localStorage` without refetching DummyJSON while `seeded === true`.
- Because this is a frontend-only app with no backend database, edits do **not** sync across different browsers, incognito profiles, or separate devices. Firebase Auth handles **identity and session persistence only**.
- Frontend email-allowlist RBAC is appropriate for demo purposes; production systems should enforce roles via Firebase Custom Claims or server-side authorization.

---

## Demo Credentials

| Role                       |    Route     | Email                  | Password     |
| :------------------------- | :----------: | :--------------------- | :----------- |
| Dispatch Manager (`admin`) |   `/admin`   | `admin@dispatch.demo`  | `Admin123!`  |
| Delivery Driver (`user`)   | `/workspace` | `driver@dispatch.demo` | `Driver123!` |

---

## Local Setup

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Create `.env` from `.env.example` and fill in your Firebase project values:

   ```bash
   cp .env.example .env
   ```

   Required environment variables:
   - `VITE_apiKey`
   - `VITE_authDomain`
   - `VITE_projectId`
   - `VITE_storageBucket`
   - `VITE_messagingSenderId`
   - `VITE_appId`
   - `VITE_measurementId`

3. In Firebase Console:
   - Enable **Authentication → Sign-in method → Email/Password**.
   - Create the two demo accounts (`admin@dispatch.demo` / `driver@dispatch.demo`) with the passwords above.

4. Run the development server:

   ```bash
   pnpm run dev
   ```

5. Type-check, lint, and build:
   ```bash
   pnpm exec tsc -b --noEmit && pnpm run lint && pnpm run build
   ```

---

## Deployment Notes

- SPA rewrite config is included for **Vercel** (`vercel.json`).
- Set all 7 `VITE_*` variables in your hosting dashboard.
- Add your deployed domain to **Firebase Console → Authentication → Settings → Authorized domains**.
