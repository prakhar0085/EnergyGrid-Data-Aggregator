// src/api.js
const axios = require('axios');
const crypto = require('crypto');
const { sleep } = require('./utils');

const API_URL = 'http://localhost:3000/device/real/query';
const TOKEN = 'interview_token_123';

/**
 * Generates the MD5 signature for the request.
 * Header: MD5(URL + Token + Timestamp)
 */
function generateSignature(urlPath, timestamp) {
  return crypto
    .createHash('md5')
    .update(urlPath + TOKEN + timestamp)
    .digest('hex');
}

/**
 * Fetch telemetry for a batch of serial numbers with retry logic and rate limit handling.
 * @param {string[]} snList - List of serial numbers (max 10).
 * @param {number} attempt - Current retry attempt (default: 1).
 * @returns {Promise<Object[]>} - Array of device data objects.
 */
async function fetchBatch(snList, attempt = 1) {
  const timestamp = Date.now().toString();
  // Note: internal path used by crypto in mock server logic is full originalUrl.
  // Express req.originalUrl usually is just the path e.g. "/device/real/query".
  // We match the server expectation: URL + Token + Timestamp.
  // The server code uses: req.originalUrl.
  // So we should pass the path part.
  const urlPath = '/device/real/query';

  const signature = generateSignature(urlPath, timestamp);

  try {
    const response = await axios.post(
      API_URL,
      { sn_list: snList },
      {
        headers: {
          'Content-Type': 'application/json',
          'signature': signature,
          'timestamp': timestamp,
        },
      }
    );
    return response.data.data;
  } catch (error) {
    if (error.response) {
      // Handle Rate Limit (429)
      if (error.response.status === 429) {
        const delay = Math.pow(2, attempt) * 1000; // Exponential backoff
        //console.warn(`[429] Rate limited. Retrying in ${delay}ms... (Attempt ${attempt})`);
        await sleep(delay);
        return fetchBatch(snList, attempt + 1);
      }
      
      // Handle Server Errors (5xx)
      if (error.response.status >= 500 && attempt <= 5) {
        const delay = 1000;
        console.warn(`[${error.response.status}] Server error. Retrying in ${delay}ms...`);
        await sleep(delay);
        return fetchBatch(snList, attempt + 1);
      }

      console.error(`[API Error] Status: ${error.response.status}, Data:`, error.response.data);
      throw new Error(`API Request Failed: ${error.response.status}`);
    } else if (error.request) {
       // Network error
       console.warn(`[Network Error] Retrying... (Attempt ${attempt})`);
       await sleep(1000);
       if (attempt <= 5) return fetchBatch(snList, attempt + 1);
       throw error;
    } else {
      console.error('[Error] Request setup failed:', error.message);
      throw error;
    }
  }
}

module.exports = { fetchBatch };
