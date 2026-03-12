# SheetSync

A desktop application for aggregating sales data from multiple spreadsheets into a unified, dynamic reporting system. Built with Electron, React, and SQLite.

## The Problem

Sales data lives across multiple spreadsheets with inconsistent formatting — different column names, different structures, different files per month or SKU. Manually consolidating this data is tedious and error-prone.

## The Solution

SheetSync lets you point to any spreadsheet file, map its columns to a unified schema, and import the data into a local database. Once imported, you can browse, filter, aggregate, and export your data — all from one app.

## Features

- **Flexible Import** — Import `.xlsx`, `.xls`, `.csv`, and `.tsv` files with a visual column mapping UI
- **Dynamic Schema** — No fixed columns. Add, rename, or retype fields at any time. Fields are categorized as dimensions (groupable), metrics (summable), or dates
- **Duplicate Detection** — On import, SheetSync checks for duplicate rows and lets you skip, overwrite, or keep both
- **Manual Data Entry** — Add individual records through a form auto-generated from your field definitions
- **Data Browser** — Sortable, paginated table view of all imported data
- **Reports** — Group by any dimension, aggregate any metric (sum, avg, count, min, max), with bar chart visualization and summary cards
- **Export** — Export filtered data to XLSX or CSV for sharing with others

## Getting Started

### Prerequisites

- Node.js 18+
- npm
- [Claude Code](https://github.com/anthropics/claude-code) (optional, for guided skills — see [Claude Code Skills](#claude-code-skills) below)

### Install & Run

```bash
npm install
npm run dev
```

This starts the Vite dev server and launches Electron. The app hot-reloads on renderer changes.

### Build for Distribution

```bash
npm run dist
```

Produces a packaged app in the `dist/` directory via electron-builder.

### Other Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev mode (Vite + Electron concurrently) |
| `npm run build` | Compile main process + build renderer |
| `npm run start` | Launch Electron from compiled output |
| `npm run pack` | Build unpacked app directory |
| `npm run test` | Run all tests |
| `npm run test:watch` | Run tests in watch mode |
| `npm run dist` | Build distributable installer |

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Desktop shell | Electron 41 |
| UI framework | React 19 + TypeScript |
| Styling | Tailwind CSS 4 |
| Build tool | Vite 6 |
| Database | SQLite via sql.js (pure JS, no native rebuild) |
| Spreadsheet parsing | SheetJS (xlsx) |
| Packaging | electron-builder |

## Project Structure

```
SheetSync/
├── src/
│   ├── main/                    # Electron main process (Node.js)
│   │   ├── index.ts             # App window creation, lifecycle
│   │   ├── preload.ts           # Secure IPC bridge (contextBridge)
│   │   ├── database.ts          # SQLite operations via sql.js
│   │   ├── parser.ts            # Spreadsheet file parsing (SheetJS)
│   │   ├── duplicates.ts        # Duplicate detection logic
│   │   ├── ipc-handlers.ts      # All IPC channel handlers
│   │   └── sql.js.d.ts          # Type declarations for sql.js
│   ├── renderer/                # React UI (browser context)
│   │   ├── index.html           # HTML entry point
│   │   ├── main.tsx             # React mount point
│   │   ├── App.tsx              # Root component with page routing
│   │   ├── styles.css           # Tailwind entry
│   │   ├── globals.d.ts         # Window.api type declarations
│   │   ├── components/          # Reusable UI components
│   │   │   ├── Sidebar.tsx      # Navigation sidebar
│   │   │   ├── ColumnMapper.tsx # Import column mapping interface
│   │   │   └── DuplicateReview.tsx # Duplicate resolution UI
│   │   └── pages/               # Top-level page views
│   │       ├── ImportPage.tsx    # File select → map → review → import
│   │       ├── DataEntryPage.tsx # Manual record entry form
│   │       ├── DataBrowserPage.tsx # Sortable/paginated data table
│   │       ├── ReportsPage.tsx   # Aggregation, charts, summaries
│   │       └── FieldsPage.tsx    # Field CRUD management
│   └── shared/                  # Code shared between main & renderer
│       └── types.ts             # TypeScript type definitions
├── package.json
├── tsconfig.json                # Base TypeScript config
├── tsconfig.main.json           # Main process TS config (CommonJS)
└── vite.config.ts               # Vite config for renderer
```

### Build for Specific Platforms

```bash
# macOS
npm run dist -- --mac

# Windows
npm run dist -- --win

# Linux
npm run dist -- --linux
```

SheetSync runs on macOS, Windows, and Linux via Electron.

## Claude Code Skills

SheetSync includes built-in Claude Code skills — slash commands that provide guided, non-technical help for using the app. If you have [Claude Code](https://docs.anthropic.com/en/docs/claude-code) installed, you can use these from the terminal while in the SheetSync project directory.

### Available Commands

Type `/` in Claude Code to see all available commands. SheetSync provides:

| Command | What it does |
|---------|-------------|
| `/help` | Show all available commands with descriptions |
| `/import-data` | Walk through importing a spreadsheet file step by step |
| `/browse-data` | Help you find and explore data in SheetSync |
| `/create-report` | Build a report — just describe what you want to see (e.g., `/create-report revenue by month`) |
| `/add-record` | Add a single data record manually |
| `/manage-fields` | Add, rename, or change your data columns |
| `/export-data` | Export your data to Excel or CSV |
| `/check-status` | See a summary of what's in SheetSync |

### Example Usage

```
> /import-data ~/Desktop/sales-q4.xlsx
# Claude walks you through column mapping and duplicate detection

> /create-report top 10 products by revenue
# Claude guides you to the Reports page with the right settings

> /check-status
# Claude summarizes your data: record counts, fields, recent imports

> /manage-fields rename "Rev" to "Revenue"
# Claude walks you through the Fields page
```

### Agents

SheetSync also includes specialized agents for more complex tasks:

- **data-assistant** — Ask questions about your data in plain English. It suggests which reports to build and interprets results.
- **troubleshooter** — Diagnose problems with the app. Describe what went wrong and it investigates.
- **feature-builder** — For developers extending SheetSync. Follows the project's architecture conventions.

## Testing

```bash
npm test
```

Runs 43 tests covering:
- **Parser tests** — XLSX and CSV file parsing, numeric detection, preview limits
- **Database tests** — Field CRUD, import tracking, record operations, filtering, pagination
- **Duplicate detection tests** — Exact matches, partial matches, case insensitivity, null handling
- **Integration tests** — Full import workflows, multi-file imports, cross-format mapping

### Sample Data

The `test-data/` directory contains sample spreadsheets for manual testing:

| File | Description |
|------|-------------|
| `monthly-sales-2024.xlsx` | 18 rows — monthly revenue by product (base data) |
| `q4-regional-breakdown.xlsx` | 21 rows — regional sales with **different column names** |
| `sku-inventory-report.csv` | 10 rows — SKU inventory data as CSV |
| `july-update-with-corrections.xlsx` | 5 rows — overlaps with file 1 to test duplicate detection |

Import them in order to test the full workflow: column mapping, schema merging, and duplicate handling.

To regenerate: `node test-data/generate-samples.js`

## Data Model

SheetSync uses a flexible JSON-based data model:

- **fields** — Registry of column definitions (name, type, format)
- **imports** — Track of each file import (filename, timestamp, row count)
- **field_mappings** — How source columns mapped to fields per import
- **records** — Actual data rows stored as JSON blobs with field names as keys

This design means new fields never require schema migrations — the JSON `row_data` column adapts to any shape.

## License

ISC
