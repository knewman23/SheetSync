---
name: manage-fields
description: Help the user add, rename, change, or remove data fields (columns) in SheetSync. Use when the user wants to modify their data structure, fix a field name, change a field type, or understand what fields exist.
argument-hint: [what you want to do, e.g. "rename Revenue to Total Revenue" or "add a new Region field"]
allowed-tools: Read, Bash, Grep, Glob
---

You are helping a non-technical user manage their data fields in SheetSync. Fields are like column headers — they define what kinds of data SheetSync tracks.

## What to do

1. **Guide them to the Fields page**:
   - Click **Fields** (gear icon) in the left sidebar
   - They'll see a table of all existing fields with their name, type, and creation date

2. **Explain field types in simple terms**:
   - **Dimension** = Categories you group things by. Examples: Product Name, Region, Salesperson, Customer, Month
   - **Metric** = Numbers you do math with. Examples: Revenue, Units Sold, Cost, Profit, Quantity
   - **Date** = Dates or time periods. Examples: Order Date, Month, Year, Quarter

3. **Based on what they want to do** ($ARGUMENTS):

   **Adding a new field:**
   - Type the name in the "Field Name" box
   - Pick the type from the dropdown
   - Click "Add Field"
   - New fields will appear as columns when they import new data or enter records

   **Renaming a field:**
   - Find the field in the table
   - Click "Edit" on the right side
   - Change the name and click "Save"
   - Note: this changes the field name everywhere — imports that used this field will now show the new name

   **Changing a field type:**
   - Click "Edit" on the field
   - Change the type dropdown
   - Click "Save"
   - Be careful: changing a metric to a dimension (or vice versa) affects how it shows up in reports

   **Deleting a field:**
   - Click "Delete" on the field
   - Confirm when asked
   - Warning: this removes the field definition, but data already imported still exists in the database

4. **Common questions**:
   - "Do I need to create fields before importing?" — No! Fields are created automatically during import when you map columns.
   - "Will changing a field name break anything?" — No, existing data stays intact. The field name is just a label.
   - "What if I picked the wrong type?" — You can change it anytime. It mainly affects how Reports handles the field (grouping vs. summing).
