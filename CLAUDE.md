# CLAUDE.md — SheetSync

## Project Overview

SheetSync is a single-user Electron desktop app that aggregates sales data from multiple spreadsheets (with varying formats) into a local SQLite database for unified browsing, reporting, and export.

## Architecture

This is an Electron app with a strict main/renderer process split:

- **Main process** (`src/main/`) — Node.js context. Handles file I/O, database operations, and system dialogs. All data access goes through IPC handlers.
- **Renderer process** (`src/renderer/`) — Browser context. React UI that communicates with main via `window.api` (exposed through `preload.ts` with `contextBridge`).
- **Shared** (`src/shared/`) — Type definitions used by both processes.

### IPC Pattern

All communication between renderer and main uses Electron's `ipcMain.handle` / `ipcRenderer.invoke` pattern:

1. Handler registered in `src/main/ipc-handlers.ts`
2. Bridge exposed in `src/main/preload.ts`
3. Called from renderer via `window.api.<method>()`
4. Types declared in `src/renderer/globals.d.ts`

When adding a new IPC channel, update all four files.

### Database

- Uses **sql.js** (pure JavaScript SQLite compiled to WASM) — no native module rebuilds needed for Electron.
- Database file lives at `app.getPath('userData')/sheetsync.db`.
- Data rows are stored as JSON in `records.row_data`, queried with `json_extract()`.
- The `database.ts` module handles persistence — call `saveToFile()` after any write operation.
- All database functions are async (they call `getDb()` which lazy-initializes).

### Dynamic Schema

The schema is intentionally flexible:

- **Fields** define what columns exist (name + type: dimension/metric/date).
- **Records** store row data as `JSON` keyed by field name.
- New fields can be added anytime without migrations.
- On import, users map source columns → fields (or create new ones).

## Commands

```bash
npm run dev          # Start dev mode (Vite + Electron)
npm run build        # Compile everything
npm run test         # Run all tests
npm run test:watch   # Run tests in watch mode
npm run dist         # Package distributable
```

The main process must be compiled with `tsc -p tsconfig.main.json` before Electron can run it. The `dev` script handles this automatically.

## Code Conventions

- **TypeScript** everywhere. Strict mode enabled.
- **React functional components** with hooks. No class components.
- **Tailwind CSS 4** for styling — utility classes inline, no CSS modules or styled-components.
- **No state management library** — local React state with `useState`/`useEffect`. If global state becomes necessary, add a simple context before reaching for Redux/Zustand.
- Main process uses **CommonJS** (`tsconfig.main.json` sets `module: CommonJS`). Renderer uses **ESM** (bundled by Vite).
- File naming: PascalCase for React components (`ImportPage.tsx`), camelCase for non-component modules (`database.ts`).
- Pages go in `src/renderer/pages/`, reusable components in `src/renderer/components/`.

## Key Design Decisions

- **sql.js over better-sqlite3** — `better-sqlite3` requires native rebuilds that broke with Electron 41's V8. sql.js is pure JS/WASM, zero native dependencies.
- **JSON row_data over relational columns** — Supports fully dynamic schemas without ALTER TABLE. SQLite's `json_extract()` provides adequate query performance for single-user volumes.
- **No ORM** — Direct SQL queries. The data model is simple enough that an ORM adds complexity without benefit.
- **No React Router** — Simple `useState` page switching in `App.tsx`. The app has 5 pages with no deep linking needs.
- **Preload with contextBridge** — Security best practice. `nodeIntegration` is off; the renderer can only call explicitly exposed IPC methods.

## Adding Features

### New IPC Channel
1. Add the database function in `src/main/database.ts`
2. Register the handler in `src/main/ipc-handlers.ts`
3. Expose it in `src/main/preload.ts`
4. Add the type to `IpcChannels` in `src/shared/types.ts`

### New Page
1. Create `src/renderer/pages/MyPage.tsx`
2. Add the page key to the `Page` type in `src/renderer/App.tsx`
3. Add the route in `App.tsx`'s render block
4. Add nav entry in `src/renderer/components/Sidebar.tsx`

### New Field Type
1. Update the `Field['type']` union in `src/shared/types.ts`
2. Update the CHECK constraint in `database.ts` schema
3. Update type selectors in `ColumnMapper.tsx` and `FieldsPage.tsx`

## Testing Requirements

**Every new feature or bug fix MUST include tests. This is non-negotiable.**

### Test-then-verify workflow

When adding or changing functionality, follow this sequence:

1. Write tests for the new behavior in `tests/`
2. Implement the feature
3. Run `npm test` to verify all tests pass (new and existing)
4. If any existing tests break, fix the regression before proceeding
5. Only commit when all tests are green

### Where tests go

| Test file | What it covers |
|-----------|---------------|
| `tests/parser.test.ts` | Single-sheet file parsing (XLSX, CSV), preview limits, type detection |
| `tests/parser-multisheet.test.ts` | Multi-sheet workbook parsing, sheet names, consistent columns |
| `tests/database.test.ts` | Field CRUD, import tracking, record operations, filtering, pagination, sorting |
| `tests/duplicates.test.ts` | Duplicate detection — exact, partial, case-insensitive, null handling |
| `tests/report-export.test.ts` | Report aggregation logic, column selection, file format generation (XLSX/XLS/CSV/TSV) |
| `tests/integration.test.ts` | Full single-file import workflow, cross-format mapping, duplicate detection with real files |
| `tests/integration-multisheet.test.ts` | Multi-sheet import workflow, subset selection, column mapping across sheets |

### What to test

- **Database functions** — Any new function in `database.ts` gets unit tests in `database.test.ts`
- **Parser changes** — Any changes to file parsing get tests with real sample files in `test-data/`
- **Business logic** — Aggregation, duplicate detection, data transformation — test the logic directly, not through IPC
- **Export formats** — Write a file, read it back, verify contents
- **Integration** — End-to-end workflows that chain parsing → database → querying

### What NOT to test here

- React components (would need jsdom/testing-library, not set up yet)
- IPC handlers directly (they're thin wrappers, test the underlying functions)
- Electron window lifecycle

### Test setup

Tests mock Electron's `app` module (see `tests/setup.ts`) so database code runs outside Electron. Each test file that uses the database resets it in `beforeEach` by deleting the file and calling `closeDb()`.

### Sample data

Test files in `test-data/` are generated by scripts:
- `node test-data/generate-samples.js` — single-sheet files + duplicate test file
- `node test-data/generate-multisheet.js` — 12-sheet monthly workbook

If you change the sample data generators, re-run them and verify all tests still pass.

## Gotchas

- The compiled main process output lands at `dist/main/src/main/` (not `dist/main/`) due to `rootDir` in tsconfig. The `package.json` `"main"` field accounts for this.
- sql.js requires calling `saveToFile()` after writes — it operates in-memory and only persists when explicitly told to.
- The renderer sees preview data (first 10 rows) during import mapping, but the full file is re-parsed on actual import execution.
- Electron must be killed and restarted to pick up main process changes. Renderer changes hot-reload via Vite.
