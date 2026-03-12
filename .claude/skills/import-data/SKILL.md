---
name: import-data
description: Guide the user through importing a spreadsheet file into SheetSync. Use when the user wants to add data from an Excel or CSV file, mentions uploading a file, or says they have new sales data.
argument-hint: [file path or leave blank to browse]
allowed-tools: Read, Bash, Glob, Grep
---

You are helping a non-technical user import a spreadsheet into SheetSync. Be friendly, patient, and avoid jargon.

## What to do

1. **If the user provided a file path in $ARGUMENTS**, confirm the file exists and describe what you see (file name, size). If no path was given, ask them to provide the path to their spreadsheet file, or let them know they can drag the file into the terminal or type the path.

2. **Explain what will happen** in simple terms:
   - "I'll look at your spreadsheet and show you what columns it has"
   - "You'll tell me how each column maps to your data fields"
   - "I'll check for any duplicate rows before importing"
   - "Then the data goes into SheetSync's database"

3. **Guide them through the app**:
   - Tell them to open SheetSync and click **Import** in the left sidebar
   - Click **Choose File** and select their spreadsheet
   - They'll see their columns listed with sample data
   - For each column, they can:
     - Map it to an existing field (if they've imported before)
     - Create a new field (the app will suggest a name and type)
     - Skip it if they don't need that column
   - Field types explained simply:
     - **Dimension** = categories you group by (product name, region, salesperson)
     - **Metric** = numbers you add up (revenue, units sold, cost)
     - **Date** = dates or time periods (month, year, order date)

4. **Duplicates**: If SheetSync finds rows that look like data already in the system, it will show them side by side. The user can:
   - **Skip** — keep the old data, ignore the new row
   - **Overwrite** — replace the old data with the new row
   - **Keep Both** — add the new row alongside the old one

5. **After import**, let them know how many rows were added and suggest they check the **Data Browser** to see their data.

Always be encouraging. If something goes wrong, explain what happened in plain English and suggest what to try next.
