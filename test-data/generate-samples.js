/**
 * Generate sample spreadsheets for testing SheetSync.
 * Run with: node test-data/generate-samples.js
 *
 * Creates 3 files with DIFFERENT column structures (simulating real-world messy data):
 * 1. monthly-sales-2024.xlsx — Monthly revenue by product
 * 2. q4-regional-breakdown.xlsx — Q4 sales by region with different column names
 * 3. sku-inventory-report.csv — SKU-level data with yet another format
 */

const XLSX = require('xlsx');
const path = require('path');

const outDir = path.join(__dirname);

// --- File 1: Monthly Sales 2024 ---
// Columns: Month, Product, Units Sold, Revenue, Cost
const monthlySales = [
  { Month: 'January 2024', Product: 'Widget A', 'Units Sold': 150, Revenue: 4500, Cost: 2250 },
  { Month: 'January 2024', Product: 'Widget B', 'Units Sold': 85, Revenue: 3400, Cost: 1700 },
  { Month: 'January 2024', Product: 'Gadget X', 'Units Sold': 200, Revenue: 10000, Cost: 6000 },
  { Month: 'February 2024', Product: 'Widget A', 'Units Sold': 175, Revenue: 5250, Cost: 2625 },
  { Month: 'February 2024', Product: 'Widget B', 'Units Sold': 90, Revenue: 3600, Cost: 1800 },
  { Month: 'February 2024', Product: 'Gadget X', 'Units Sold': 220, Revenue: 11000, Cost: 6600 },
  { Month: 'March 2024', Product: 'Widget A', 'Units Sold': 160, Revenue: 4800, Cost: 2400 },
  { Month: 'March 2024', Product: 'Widget B', 'Units Sold': 110, Revenue: 4400, Cost: 2200 },
  { Month: 'March 2024', Product: 'Gadget X', 'Units Sold': 195, Revenue: 9750, Cost: 5850 },
  { Month: 'April 2024', Product: 'Widget A', 'Units Sold': 140, Revenue: 4200, Cost: 2100 },
  { Month: 'April 2024', Product: 'Widget B', 'Units Sold': 95, Revenue: 3800, Cost: 1900 },
  { Month: 'April 2024', Product: 'Gadget X', 'Units Sold': 250, Revenue: 12500, Cost: 7500 },
  { Month: 'May 2024', Product: 'Widget A', 'Units Sold': 180, Revenue: 5400, Cost: 2700 },
  { Month: 'May 2024', Product: 'Widget B', 'Units Sold': 120, Revenue: 4800, Cost: 2400 },
  { Month: 'May 2024', Product: 'Gadget X', 'Units Sold': 210, Revenue: 10500, Cost: 6300 },
  { Month: 'June 2024', Product: 'Widget A', 'Units Sold': 165, Revenue: 4950, Cost: 2475 },
  { Month: 'June 2024', Product: 'Widget B', 'Units Sold': 100, Revenue: 4000, Cost: 2000 },
  { Month: 'June 2024', Product: 'Gadget X', 'Units Sold': 230, Revenue: 11500, Cost: 6900 },
];

const wb1 = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb1, XLSX.utils.json_to_sheet(monthlySales), 'Sales');
XLSX.writeFile(wb1, path.join(outDir, 'monthly-sales-2024.xlsx'));
console.log('Created monthly-sales-2024.xlsx (18 rows, 5 columns)');

// --- File 2: Q4 Regional Breakdown ---
// DIFFERENT column names on purpose: "Sales Period", "Item", "Territory", "Qty", "Total Sales", "Margin"
const regionalSales = [
  { 'Sales Period': 'October 2024', Item: 'Widget A', Territory: 'Northeast', Qty: 45, 'Total Sales': 1350, Margin: 675 },
  { 'Sales Period': 'October 2024', Item: 'Widget A', Territory: 'Southeast', Qty: 38, 'Total Sales': 1140, Margin: 570 },
  { 'Sales Period': 'October 2024', Item: 'Widget A', Territory: 'West', Qty: 62, 'Total Sales': 1860, Margin: 930 },
  { 'Sales Period': 'October 2024', Item: 'Widget B', Territory: 'Northeast', Qty: 30, 'Total Sales': 1200, Margin: 600 },
  { 'Sales Period': 'October 2024', Item: 'Widget B', Territory: 'Southeast', Qty: 25, 'Total Sales': 1000, Margin: 500 },
  { 'Sales Period': 'October 2024', Item: 'Widget B', Territory: 'West', Qty: 40, 'Total Sales': 1600, Margin: 800 },
  { 'Sales Period': 'October 2024', Item: 'Gadget X', Territory: 'Northeast', Qty: 55, 'Total Sales': 2750, Margin: 1100 },
  { 'Sales Period': 'October 2024', Item: 'Gadget X', Territory: 'Southeast', Qty: 48, 'Total Sales': 2400, Margin: 960 },
  { 'Sales Period': 'October 2024', Item: 'Gadget X', Territory: 'West', Qty: 70, 'Total Sales': 3500, Margin: 1400 },
  { 'Sales Period': 'November 2024', Item: 'Widget A', Territory: 'Northeast', Qty: 50, 'Total Sales': 1500, Margin: 750 },
  { 'Sales Period': 'November 2024', Item: 'Widget A', Territory: 'Southeast', Qty: 42, 'Total Sales': 1260, Margin: 630 },
  { 'Sales Period': 'November 2024', Item: 'Widget A', Territory: 'West', Qty: 68, 'Total Sales': 2040, Margin: 1020 },
  { 'Sales Period': 'November 2024', Item: 'Widget B', Territory: 'Northeast', Qty: 35, 'Total Sales': 1400, Margin: 700 },
  { 'Sales Period': 'November 2024', Item: 'Widget B', Territory: 'Southeast', Qty: 28, 'Total Sales': 1120, Margin: 560 },
  { 'Sales Period': 'November 2024', Item: 'Widget B', Territory: 'West', Qty: 45, 'Total Sales': 1800, Margin: 900 },
  { 'Sales Period': 'December 2024', Item: 'Widget A', Territory: 'Northeast', Qty: 80, 'Total Sales': 2400, Margin: 1200 },
  { 'Sales Period': 'December 2024', Item: 'Widget A', Territory: 'Southeast', Qty: 65, 'Total Sales': 1950, Margin: 975 },
  { 'Sales Period': 'December 2024', Item: 'Widget A', Territory: 'West', Qty: 95, 'Total Sales': 2850, Margin: 1425 },
  { 'Sales Period': 'December 2024', Item: 'Gadget X', Territory: 'Northeast', Qty: 90, 'Total Sales': 4500, Margin: 1800 },
  { 'Sales Period': 'December 2024', Item: 'Gadget X', Territory: 'Southeast', Qty: 75, 'Total Sales': 3750, Margin: 1500 },
  { 'Sales Period': 'December 2024', Item: 'Gadget X', Territory: 'West', Qty: 110, 'Total Sales': 5500, Margin: 2200 },
];

const wb2 = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb2, XLSX.utils.json_to_sheet(regionalSales), 'Q4 Regional');
XLSX.writeFile(wb2, path.join(outDir, 'q4-regional-breakdown.xlsx'));
console.log('Created q4-regional-breakdown.xlsx (21 rows, 6 columns)');

// --- File 3: SKU Inventory Report (CSV) ---
// Yet another format: "SKU", "Description", "Category", "On Hand", "Reorder Point", "Unit Price", "Total Value"
const skuData = [
  { SKU: 'WA-001', Description: 'Widget A - Standard', Category: 'Widgets', 'On Hand': 340, 'Reorder Point': 100, 'Unit Price': 30, 'Total Value': 10200 },
  { SKU: 'WA-002', Description: 'Widget A - Premium', Category: 'Widgets', 'On Hand': 125, 'Reorder Point': 50, 'Unit Price': 45, 'Total Value': 5625 },
  { SKU: 'WB-001', Description: 'Widget B - Standard', Category: 'Widgets', 'On Hand': 210, 'Reorder Point': 75, 'Unit Price': 40, 'Total Value': 8400 },
  { SKU: 'WB-002', Description: 'Widget B - Deluxe', Category: 'Widgets', 'On Hand': 80, 'Reorder Point': 30, 'Unit Price': 55, 'Total Value': 4400 },
  { SKU: 'GX-001', Description: 'Gadget X - Base', Category: 'Gadgets', 'On Hand': 450, 'Reorder Point': 150, 'Unit Price': 50, 'Total Value': 22500 },
  { SKU: 'GX-002', Description: 'Gadget X - Pro', Category: 'Gadgets', 'On Hand': 175, 'Reorder Point': 60, 'Unit Price': 75, 'Total Value': 13125 },
  { SKU: 'GX-003', Description: 'Gadget X - Enterprise', Category: 'Gadgets', 'On Hand': 45, 'Reorder Point': 20, 'Unit Price': 120, 'Total Value': 5400 },
  { SKU: 'ACC-01', Description: 'Carrying Case', Category: 'Accessories', 'On Hand': 600, 'Reorder Point': 200, 'Unit Price': 15, 'Total Value': 9000 },
  { SKU: 'ACC-02', Description: 'Replacement Battery', Category: 'Accessories', 'On Hand': 1200, 'Reorder Point': 500, 'Unit Price': 8, 'Total Value': 9600 },
  { SKU: 'ACC-03', Description: 'Screen Protector', Category: 'Accessories', 'On Hand': 800, 'Reorder Point': 300, 'Unit Price': 5, 'Total Value': 4000 },
];

const wb3 = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb3, XLSX.utils.json_to_sheet(skuData), 'Inventory');
XLSX.writeFile(wb3, path.join(outDir, 'sku-inventory-report.csv'), { bookType: 'csv' });
console.log('Created sku-inventory-report.csv (10 rows, 7 columns)');

// --- File 4: Duplicate test file (overlaps with File 1) ---
// Same format as File 1, but some rows are duplicates, some are updated, some are new
const duplicateTest = [
  // Exact duplicate of File 1 row
  { Month: 'January 2024', Product: 'Widget A', 'Units Sold': 150, Revenue: 4500, Cost: 2250 },
  // Same month/product but UPDATED numbers (simulating a correction)
  { Month: 'February 2024', Product: 'Widget A', 'Units Sold': 180, Revenue: 5400, Cost: 2700 },
  // Brand new data
  { Month: 'July 2024', Product: 'Widget A', 'Units Sold': 190, Revenue: 5700, Cost: 2850 },
  { Month: 'July 2024', Product: 'Widget B', 'Units Sold': 130, Revenue: 5200, Cost: 2600 },
  { Month: 'July 2024', Product: 'Gadget X', 'Units Sold': 240, Revenue: 12000, Cost: 7200 },
];

const wb4 = XLSX.utils.book_new();
XLSX.utils.book_append_sheet(wb4, XLSX.utils.json_to_sheet(duplicateTest), 'July Update');
XLSX.writeFile(wb4, path.join(outDir, 'july-update-with-corrections.xlsx'));
console.log('Created july-update-with-corrections.xlsx (5 rows — 1 duplicate, 1 correction, 3 new)');

console.log('\nAll sample files created in test-data/');
console.log('Import order for testing:');
console.log('  1. monthly-sales-2024.xlsx — base data, creates fields');
console.log('  2. q4-regional-breakdown.xlsx — different columns, tests column mapping');
console.log('  3. sku-inventory-report.csv — completely different schema, tests CSV + new fields');
console.log('  4. july-update-with-corrections.xlsx — tests duplicate detection');
