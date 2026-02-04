// src/aggregator.js
const { fetchBatch } = require('./api');
const { sleep } = require('./utils');

/**
 * Generates a list of dummy serial numbers.
 * @param {number} count - Number of SNs to generate.
 * @returns {string[]}
 */
function generateSerialNumbers(count = 500) {
  const snList = [];
  for (let i = 0; i < count; i++) {
    // Pad with leading zeros (e.g., SN-000, SN-001)
    const suffix = i.toString().padStart(3, '0');
    snList.push(`SN-${suffix}`);
  }
  return snList;
}

/**
 * Run the aggregation process.
 */
async function runAggregation() {
  const TOTAL_DEVICES = 500;
  const BATCH_SIZE = 10;
  // Use slightly more than 1000ms to be safe (1050ms)
  const RATE_LIMIT_DELAY = 1050; 

  console.log('Generating serial numbers...');
  const allSn = generateSerialNumbers(TOTAL_DEVICES);
  const batches = [];

  // Split into batches
  for (let i = 0; i < allSn.length; i += BATCH_SIZE) {
    batches.push(allSn.slice(i, i + BATCH_SIZE));
  }

  console.log(`Starting data fetch for ${TOTAL_DEVICES} devices (${batches.length} batches)...`);
  
  const results = [];
  const startTime = Date.now();

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    console.log(`Processing batch ${i + 1}/${batches.length}...`);

    try {
      const batchStartTime = Date.now();
      const batchData = await fetchBatch(batch);
      results.push(...batchData);

      // Rate limit enforcement:
      // If this is NOT the last batch, wait before the next one.
      if (i < batches.length - 1) {
        // Calculate how much time the request took
        const elapsed = Date.now() - batchStartTime;
        // Wait the remainder of the interval if needed
        const waitTime = Math.max(0, RATE_LIMIT_DELAY - elapsed);
        if (waitTime > 0) {
          await sleep(waitTime);
        }
      }

    } catch (err) {
      console.error(`Failed to process batch ${i + 1}`, err.message);
      // Depending on requirements, we could continue or abort.
      // We will continue to try and get partial results.
    }
  }

  const duration = (Date.now() - startTime) / 1000;
  console.log(`\nCompleted in ${duration.toFixed(2)}s.`);
  console.log(`Aggregated ${results.length} / ${TOTAL_DEVICES} device records.`);

  return {
    metadata: {
      total_devices: TOTAL_DEVICES,
      fetched_count: results.length,
      duration_seconds: duration,
      timestamp: new Date().toISOString(),
    },
    data: results,
  };
}

module.exports = { runAggregation };
