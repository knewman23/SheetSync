---
name: help
description: Show all available SheetSync commands with descriptions and examples. Use when the user asks for help, is confused, or doesn't know what to do next.
allowed-tools: Read
---

Show the user a friendly, non-technical guide to all available SheetSync commands. Read the CLAUDE.md file for project context, then present the following:

## Available Commands

### Working with Data
- `/import-data` — Import a spreadsheet file into SheetSync. Walk me through selecting a file, mapping columns, and handling duplicates.
- `/add-record` — Manually add a single data record through a guided form.
- `/browse-data` — Look at the data currently stored in SheetSync. Filter, sort, or search for specific records.

### Reporting & Export
- `/create-report` — Build a report from the data. Group by any category and see totals, averages, or other summaries.
- `/export-data` — Export data to an Excel or CSV file for sharing.

### Setup & Management
- `/manage-fields` — Add, rename, change, or remove data fields (columns). See what fields exist and what type they are.
- `/check-status` — See a quick summary of what's in SheetSync — how many records, fields, and imports exist.

### Getting Help
- `/help` — Show this guide.

Format this as a clean, easy-to-read list. Use simple language. No technical jargon. If the user seems lost, suggest they start with `/check-status` to see what's in the app, or `/import-data` to bring in their first spreadsheet.
