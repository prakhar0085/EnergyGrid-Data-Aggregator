// src/index.js
const { runAggregation } = require('./aggregator');
const fs = require('fs');
const path = require('path');

async function main() {
  try {
    const result = await runAggregation();
    
    // Output report
    const outputPath = path.join(__dirname, '../report.json');
    fs.writeFileSync(outputPath, JSON.stringify(result, null, 2));
    
    console.log(`\nReport saved to: ${outputPath}`);
    
  } catch (error) {
    console.error('Fatal Error:', error);
    process.exit(1);
  }
}

main();
