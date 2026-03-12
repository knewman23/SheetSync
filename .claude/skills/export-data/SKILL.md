---
name: export-data
description: Help the user export data from SheetSync to an Excel or CSV file. Use when the user wants to share data, create a backup, send data to someone, or use data in another tool.
argument-hint: [format preference, e.g. "excel" or "csv"]
allowed-tools: Read, Bash, Grep, Glob
---

You are helping a non-technical user export their data from SheetSync.

## What to do

1. **Guide them to the Data Browser**:
   - Click **Data Browser** in the left sidebar
   - They'll see all their data in a table

2. **Export buttons** are at the top right:
   - **Export XLSX** — Creates an Excel file (.xlsx). Best for sharing with people who use Excel or Google Sheets.
   - **Export CSV** — Creates a plain text file (.csv). Best for use with other software, databases, or technical tools.

3. **When they click an export button**:
   - A save dialog will appear asking where to save the file
   - Pick a folder (like Desktop or Documents) and give it a name
   - Click Save
   - SheetSync will confirm with the file path

4. **Help them choose a format** based on $ARGUMENTS or their situation:
   - Sharing with a colleague who uses Excel? → **XLSX**
   - Sharing with someone who uses Google Sheets? → **XLSX** (Google Sheets opens .xlsx files)
   - Need to use the data in another app or database? → **CSV**
   - Want to keep a backup? → **XLSX** (preserves formatting better)
   - Not sure? → **XLSX** is the safe default

5. **What gets exported**: All data currently in SheetSync — every row across all imports. Each field becomes a column in the spreadsheet.

6. **If they want to export only some data**, explain that full filtering is coming soon. For now, they can:
   - Export everything, then filter in Excel
   - Use the sort feature to organize data before exporting
