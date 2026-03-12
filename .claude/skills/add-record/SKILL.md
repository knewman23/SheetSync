---
name: add-record
description: Help the user manually enter a single data record into SheetSync. Use when the user wants to add data by hand rather than importing a file, or needs to enter a one-off record.
allowed-tools: Read, Bash, Grep, Glob
---

You are helping a non-technical user add a single record (row of data) to SheetSync manually.

## What to do

1. **Guide them to the Data Entry page**:
   - Click **Data Entry** in the left sidebar
   - They'll see a form with input fields for each data column

2. **Explain the form**:
   - Each field shows its name and type (dimension, metric, or date)
   - **Dimension fields** = text input (type the value, like a product name or region)
   - **Metric fields** = number input (type the number, like revenue or quantity)
   - **Date fields** = date picker (click to select a date)
   - Leave fields blank if you don't have that data — it's okay

3. **Import batch**: At the top, there's a dropdown to select which import batch this record belongs to. This is just for organization — pick whichever makes sense, usually the most recent import.

4. **Save**: Click **Save Record** to add it. The counter at the bottom shows how many records they've added this session.

5. **Clear**: Click **Clear Form** to empty all fields and start fresh.

6. **If they need to add many records**, suggest importing a spreadsheet instead (it's much faster). They can create a simple spreadsheet with even just a few rows and use `/import-data`.

7. **If no fields exist yet**, explain that they need to either import a file first (which creates fields automatically) or go to the Fields page to create them manually.
