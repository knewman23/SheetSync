/**
 * Generate a multi-sheet workbook for testing SheetSync's bulk sheet import.
 * Run with: node test-data/generate-multisheet.js
 *
 * Creates a file with 12 sheets (one per month), all with the same column structure.
 */

const XLSX = require('xlsx');
const path = require('path');

const months = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const products = ['Widget A', 'Widget B', 'Gadget X', 'Gadget Y', 'Accessory Z'];
const regions = ['Northeast', 'Southeast', 'Midwest', 'West'];

const wb = XLSX.utils.book_new();

for (const month of months) {
  const rows = [];
  for (const product of products) {
    for (const region of regions) {
      const baseUnits = Math.floor(Math.random() * 200) + 50;
      const unitPrice = product.startsWith('Widget') ? 30 : product.startsWith('Gadget') ? 50 : 15;
      rows.push({
        Month: `${month} 2024`,
        Product: product,
        Region: region,
        'Units Sold': baseUnits,
        Revenue: baseUnits * unitPrice,
        Cost: Math.floor(baseUnits * unitPrice * 0.6),
      });
    }
  }
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), month);
}

const outPath = path.join(__dirname, 'multi-month-sales-2024.xlsx');
XLSX.writeFile(wb, outPath);
console.log(`Created multi-month-sales-2024.xlsx (12 sheets, 20 rows each, 240 total rows)`);
