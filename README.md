# EnergyGrid Data Aggregator

A robust Node.js client application designed to fetch telemetry data from the EnergyGrid API while strictly adhering to rate limits and security protocols.

## 🚀 Setup & Run

### Prerequisites
- Node.js (v14 or higher)
- npm

### 1. Start the Mock Server
You must have the challenge mock server running first.
```bash
# In the root directory (where server.js is located)
node server.js
```
*You should see: `⚡ EnergyGrid Mock API running on port 3000`*

### 2. Run the Client Solution
Open a new terminal and navigate to the `client` folder:
```bash
cd client
npm install
npm start
```

### 3. Check Results
The application will print progress logs to the console.
Upon completion, a **`report.json`** file is generated in the `client` directory containing the aggregated telemetry for all 500 devices.

---

## 🛠 Approach & Architecture

### 1. Rate Limiting (Strict 1 req/sec)
**Strategy**: Deterministic Sequential Batches.
Instead of using a complex queue or token bucket library, I implemented a predictable flow in `aggregator.js`.
- The application processes batches sequentially.
- After every request, the main loop explicitly pauses for **1.05 seconds** (`await sleep(1050)`).
- This guarantees we never exceed the strict 1 request/second limit, regardless of network speed, preventing `429 Too Many Requests` errors.

### 2. Concurrency & Batching
**Strategy**: Batch Size Optimization.
- To maximize throughput within the rate limit, requests are grouped into the maximum allowed batch size (**10 devices**).
- **500 Devices** = **50 Requests**.
- Total execution time is approximately **52 seconds** (50 batches * ~1.05s).

### 3. Security (Signature Generation)
**Implementation**: `src/api.js`
Every request is signed using the custom protocol:
```js
Signature = MD5( URL_Path + Token + Timestamp )
```
This ensures strict adherence to the server's security requirements.

### 4. Robustness & Error Handling
**Implementation**: Recursive Retry Logic with Exponential Backoff.
In `src/api.js`, the client handles failures gracefully:
- **429 (Rate Limit)**: If a race condition occurs, it waits exponentially longer (2s, 4s...) before retrying.
- **5xx / Network Errors**: Retries up to 5 times before logging a failure.
- **Fail-Safe**: Even if one batch fails permanently, the aggregator continues to process the remaining batches to gather partial data.

---

## 📂 Project Structure

- **`src/index.js`**: Entry point. Runs the aggregation and saves the file.
- **`src/aggregator.js`**: Core business logic. Generates SNs, manages the batch loop, and enforces the time delay.
- **`src/api.js`**: Low-level HTTP client. Handles Axios configuration, headers, signing, and retries.
- **`src/utils.js`**: Helper functions (e.g., `sleep`).

---

## 📋 Assumptions
- The 500 Serial Numbers are generated sequentially (`SN-000` to `SN-499`) for this demonstration.
- The `Token` is hardcoded as `interview_token_123` based on the prompt.
- The server is running locally on `http://localhost:3000`.
