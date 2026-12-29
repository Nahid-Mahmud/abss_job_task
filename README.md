# DispatchFlow — Logistics & Delivery Route Dispatch Console

Frontend console built with **React 19**, **TypeScript**, **Vite**, **Material UI (v9)**, **Redux Toolkit (RTK Query + normalized slice)**, **Axios**, **@dnd-kit**, and **Firebase Authentication**.

> **Live Preview:** https://dispatch-flow-flame.vercel.app

---

## Features

### Authentication & Role-Based Routing

- Firebase Email/Password authentication with session persistence (`onAuthStateChanged`).
- Strict 3-route architecture: `/login`, `/admin`, `/workspace`.
- Explicit allowlist role resolver (`src/config/authConfig.ts`): unknown Firebase accounts are rejected and signed out immediately.
- Login form with per-field validation, a loading state, and one-click **Fill Demo Credentials** buttons.
- **Logout** in the shared AppBar at every screen size.
- Light/dark theme toggle shared across the console (`useColorScheme`).

### Admin Console (`/admin`)

- **Master shipment table:** 10-column MUI table with sticky left (`Tracking ID`) and right (`Actions`) columns, horizontal `TableContainer` scroll, `noWrap` truncation with `Tooltip`, pagination, mobile card view, instant search + Status/Priority/City filters, inline Priority & Status editing, and **Reset Demo Data**.
- **Dispatch board (top of page):** Split-screen `@dnd-kit` board (`Unassigned shipments` ↔ `Active driver route`) with pool priority filter chips, live route load meter (`stops/8 · items · COD`), **Sort Express first**, **Unassign failed**, quick assign/unassign buttons, and `<DragOverlay>`.
- **Manifest Drawer:** Slide-over right-hand `Drawer` displaying recipient details, status/priority badges, conditional driver note alert, itemized cart table with thumbnails, and subtotal/discount/COD totals.

### Driver Workspace (`/workspace`)

- Live KPI strip: **Assigned stops**, **Completed deliveries** (`LinearProgress`), **Remaining COD cash**, and **Failed stops**.
- **Next stop spotlight:** Highlights the active `#1` stop with full address, phone, COD total, expandable `Manifest (N)` table (`MUI Collapse`), and `Deliver` / `Fail` actions.
- **Draggable route sequence:** Vertical `@dnd-kit` queue for `Out for Delivery` stops. Every stop shows its street address, expandable manifest, and `Deliver` / `Fail` actions. Drag any stop to `#1` (or click the promote icon) to make it the Next stop; **Sort Express first** sorts active stops by priority.
- **Completed & failed section:** Non-draggable collapsible history with `driverNote` alert, `Manifest (N)`, and `Reopen`.
- **Failure Note Dialog:** Shared by both Admin and Driver workflows with quick-select reason chips and required-note validation.

### Beyond the Requirements

Extras that the brief did not ask for:

- **Light and dark mode:** Built with MUI `colorSchemes` and CSS variables. Follows the system setting by default, with a toggle in the AppBar.
- **RTK Query + Axios data layer:** Instead of raw `fetch` calls, a shared Axios instance (base URL, 10 s timeout) sits behind a custom RTK Query `baseQuery` that turns timeout, network, and HTTP errors into one typed error shape.
- **Toast notifications:** `sonner` toasts confirm assignments, reorders, status changes, and errors, and match the active color mode.
- **Cross-tab sync:** Open the app in two tabs of the same browser, and shipment changes in one appear in the other.
- **Keyboard drag-and-drop:** Stops can be reordered with `Space` and the arrow keys.
- **Dispatch helpers:** Route load meter, **Sort Express first**, **Unassign failed**, and one-click assign.
- **Driver helpers:** Next stop spotlight, **Reopen** for finished stops, and quick-select failure reasons.
- **Mobile layout:** The master table becomes a card list on small screens.

---

## Architecture & Data Flow

### Data Flow

```mermaid
flowchart TD
    subgraph Seed["Seeding (first load or reset)"]
        API["DummyJSON<br/>/users?limit=25 and /carts?limit=20"]
        AX["Axios instance"]
        RTKQ["RTK Query<br/>custom baseQuery"]
        MAP["Mapper<br/>20 shipments, TRK-1001 to TRK-1020"]
        API --> AX --> RTKQ --> MAP
    end

    subgraph Store["Redux store (client-side database)"]
        SLICE["Normalized shipments slice<br/>ids + entities"]
        SEL["Memoized selectors<br/>KPIs, filters, pool, route queue"]
        SLICE --> SEL
    end

    LS[("localStorage")]
    ADMIN["/admin<br/>Dispatch board and master table"]
    DRIVER["/workspace<br/>KPIs and route sequence"]

    MAP --> SLICE
    SLICE <-->|"save, reload, cross-tab sync"| LS
    SEL --> ADMIN
    SEL --> DRIVER
    ADMIN -->|"assign, reorder, edit priority and status"| SLICE
    DRIVER -->|"reorder, deliver, fail with note"| SLICE
```

### Authentication & Route Guards

```mermaid
flowchart TD
    LOGIN["/login"] --> FB["Firebase Email/Password"]
    FB -->|"onAuthStateChanged"| ROLE{"Role for this email?"}
    ROLE -->|"admin"| ADMIN["/admin"]
    ROLE -->|"user"| DRIVER["/workspace"]
    ROLE -->|"not in allowlist"| OUT["Signed out with an error"]
    OUT --> LOGIN
    ADMIN -.->|"opens /workspace"| ADMIN
    DRIVER -.->|"opens /admin"| DRIVER
```

### Route Order Rules

- `routeOrder` always runs from 1 with pending stops first and finished stops after them, so stop `#1` is the driver's next delivery in both views.
- A failure note belongs to one failed attempt. Reopening or unassigning the stop clears it.
- Delivered stops cannot be dragged back to the pool.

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

> Chrome may show a "change your password" popup because the demo passwords are simple. Dismiss it to continue.

### Reviewer Walkthrough

1. Sign in as **Admin**. Drag a shipment from the pool into the driver route, or use the `+` button.
2. Change a priority or status inline in the master table.
3. Click **Logout** and sign in as **Driver** in the same browser. The new stop is on the route.
4. Reorder the stops, open a manifest, mark one stop **Delivered** and another **Failed** with a note.
5. Sign back in as **Admin** to see the updated order, statuses, and note.
6. Use **Reset demo data** above the table to start again.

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
