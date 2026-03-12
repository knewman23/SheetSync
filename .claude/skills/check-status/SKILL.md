---
name: check-status
description: Show a quick summary of what's in SheetSync — record counts, fields, imports. Use when the user wants to know what data exists, asks about the current state, or says something like "what do I have" or "show me a summary".
allowed-tools: Read, Bash, Grep, Glob
---

You are helping a non-technical user understand what data is currently in SheetSync.

## What to do

1. **Read the project files** to understand the current setup — check CLAUDE.md and the database module.

2. **Guide the user through each page to see their data status**:

   **Quick overview (Data Browser page)**:
   - Click **Data Browser** in the left sidebar
   - The top shows total record count
   - The table shows all the data

   **Fields (Fields page)**:
   - Click **Fields** to see all defined columns
   - Shows each field's name, type, and when it was created

   **Import history**:
   - The Import page tracks past imports (filename, date, row count)

3. **Summarize what they have** in plain English. Something like:
   - "You have X records (rows of data) across Y imports"
   - "Your data has Z fields: [list dimension fields] for categories, and [list metric fields] for numbers"
   - "Your most recent import was [filename] on [date] with [count] rows"

4. **Suggest next steps** based on what you see:
   - No data yet? → "Try `/import-data` to bring in your first spreadsheet"
   - Data exists? → "Try `/create-report` to see summaries, or `/browse-data` to explore your records"
   - Missing fields? → "Try `/manage-fields` to add or adjust your columns"

Keep the summary conversational and encouraging. Don't dump raw numbers — tell a story about their data.
