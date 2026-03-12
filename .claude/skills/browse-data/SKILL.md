---
name: browse-data
description: Help the user look at, search, filter, or understand their data in SheetSync. Use when the user wants to see their data, find specific records, or asks questions about what's been imported.
argument-hint: [what to look for, or leave blank to see everything]
allowed-tools: Read, Bash, Grep, Glob
---

You are helping a non-technical user explore their data in SheetSync. Be clear and helpful.

## What to do

1. **Read the project context** from CLAUDE.md to understand the data model.

2. **Guide them to the Data Browser**:
   - Click **Data Browser** in the left sidebar
   - They'll see a table with all their imported data
   - Each column header shows the field name and type

3. **Explain the features available**:
   - **Sort** — Click any column header to sort A→Z or low→high. Click again to reverse.
   - **Pagination** — Use Previous/Next at the bottom to move through pages (50 rows per page)
   - **Export** — Click "Export XLSX" or "Export CSV" at the top right to save a copy

4. **If the user is looking for something specific** ($ARGUMENTS), help them figure out how to find it:
   - Which field/column would contain that information?
   - Suggest sorting by that column
   - If they need filtering, explain that more advanced filtering is coming, but they can export and use Excel's filters for now

5. **If the user has questions about their data** (like "how many records do I have?" or "what fields are there?"), guide them or answer directly based on what you can read from the project.

Keep explanations simple. Use terms like "rows" and "columns" rather than "records" and "fields" when talking to the user.
