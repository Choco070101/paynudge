const { pool } = require("./db");

// USDT (BEP20) contract on BNB Smart Chain — same for everyone, not a secret.
const USDT_BEP20_CONTRACT = "0x55d398326f99059fF775485246999027B3197955";
const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";
const BSC_RPC_URL = "https://bsc.publicnode.com";
const PRO_PRICE_USD = 19;

function getReceivingAddress() {
  return process.env.USDT_BEP20_ADDRESS || "";
}

function addressToTopic(address) {
  return "0x" + "0".repeat(24) + address.toLowerCase().replace("0x", "");
}

// Generates a unique amount (base price + a few extra cents) so each pending
// payment can be told apart on-chain without needing a memo field.
async function createPendingPayment(userId) {
  const existingResult = await pool.query(
    "SELECT expected_amount FROM pending_payments WHERE status = 'pending'"
  );
  const existing = existingResult.rows.map((r) => Number(r.expected_amount));

  let amount;
  do {
    const cents = Math.floor(Math.random() * 90) + 1; // .01 to .90
    amount = Number((PRO_PRICE_USD + cents / 100).toFixed(2));
  } while (existing.includes(amount));

  await pool.query("INSERT INTO pending_payments (user_id, expected_amount) VALUES ($1, $2)", [
    userId,
    amount,
  ]);

  return amount;
}

async function getLatestPendingPayment(userId) {
  const result = await pool.query(
    "SELECT * FROM pending_payments WHERE user_id = $1 AND status = 'pending' ORDER BY id DESC LIMIT 1",
    [userId]
  );
  return result.rows[0];
}

async function rpcCall(method, params) {
  const res = await fetch(BSC_RPC_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
  });
  if (!res.ok) throw new Error(`BSC RPC request failed: ${res.status}`);
  const data = await res.json();
  if (data.error) throw new Error(`BSC RPC error: ${JSON.stringify(data.error)}`);
  return data.result;
}

// Reads recent USDT (BEP20) Transfer logs sent TO the receiving address directly
// from a public BSC node — no API key or third-party account needed.
async function fetchRecentTransfers(address) {
  const latestHex = await rpcCall("eth_blockNumber", []);
  const latestBlock = parseInt(latestHex, 16);
  const fromBlock = "0x" + Math.max(latestBlock - 2000, 0).toString(16); // ~100 minutes of BSC blocks

  const logs = await rpcCall("eth_getLogs", [
    {
      fromBlock,
      toBlock: "latest",
      address: USDT_BEP20_CONTRACT,
      topics: [TRANSFER_TOPIC, null, addressToTopic(address)],
    },
  ]);

  return logs.map((log) => ({
    txHash: log.transactionHash,
    value: Number(BigInt(log.data)) / 1e18, // USDT (BEP20) uses 18 decimals
  }));
}

// Checks every pending payment against recent incoming USDT transfers and
// upgrades the matching user to the Pro plan. Meant to run on a timer.
async function checkPendingPayments() {
  const address = getReceivingAddress();
  if (!address) return 0;

  const pendingResult = await pool.query("SELECT * FROM pending_payments WHERE status = 'pending'");
  const pending = pendingResult.rows;
  if (pending.length === 0) return 0;

  const transfers = await fetchRecentTransfers(address);
  let confirmed = 0;

  for (const payment of pending) {
    const match = transfers.find(
      (t) => Math.abs(t.value - Number(payment.expected_amount)) < 0.001
    );

    if (match) {
      await pool.query(
        "UPDATE pending_payments SET status = 'confirmed', confirmed_at = CURRENT_TIMESTAMP, tx_id = $1 WHERE id = $2",
        [match.txHash, payment.id]
      );
      await pool.query("UPDATE users SET plan = 'pro' WHERE id = $1", [payment.user_id]);
      confirmed += 1;
    }
  }

  return confirmed;
}

module.exports = {
  PRO_PRICE_USD,
  getReceivingAddress,
  createPendingPayment,
  getLatestPendingPayment,
  checkPendingPayments,
};
