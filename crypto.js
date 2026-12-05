const db = require("./db");

// USDT (TRC20) contract address on the Tron network — same for everyone, not a secret.
const USDT_TRC20_CONTRACT = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
const PRO_PRICE_USD = 19;

function getReceivingAddress() {
  return process.env.TRUST_WALLET_USDT_ADDRESS || "";
}

// Generates a unique amount (base price + a few extra cents) so each pending
// payment can be told apart on-chain without needing a memo field.
function createPendingPayment(userId) {
  const existing = db
    .prepare("SELECT expected_amount FROM pending_payments WHERE status = 'pending'")
    .all()
    .map((r) => r.expected_amount);

  let amount;
  do {
    const cents = Math.floor(Math.random() * 90) + 1; // .01 to .90
    amount = Number((PRO_PRICE_USD + cents / 100).toFixed(2));
  } while (existing.includes(amount));

  db.prepare(
    "INSERT INTO pending_payments (user_id, expected_amount) VALUES (?, ?)"
  ).run(userId, amount);

  return amount;
}

function getLatestPendingPayment(userId) {
  return db
    .prepare(
      "SELECT * FROM pending_payments WHERE user_id = ? AND status = 'pending' ORDER BY id DESC LIMIT 1"
    )
    .get(userId);
}

async function fetchRecentTrc20Transfers(address) {
  const url = `https://api.trongrid.io/v1/accounts/${address}/transactions/trc20?limit=50&contract_address=${USDT_TRC20_CONTRACT}&only_to=true`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`TronGrid request failed: ${res.status}`);
  const data = await res.json();
  return data.data || [];
}

// Checks every pending payment against recent incoming USDT transfers and
// upgrades the matching user to the Pro plan. Meant to run on a timer.
async function checkPendingPayments() {
  const address = getReceivingAddress();
  if (!address) return 0;

  const pending = db.prepare("SELECT * FROM pending_payments WHERE status = 'pending'").all();
  if (pending.length === 0) return 0;

  const transfers = await fetchRecentTrc20Transfers(address);
  let confirmed = 0;

  for (const payment of pending) {
    const match = transfers.find((t) => {
      const value = Number(t.value) / 10 ** Number(t.token_info?.decimals ?? 6);
      return Math.abs(value - payment.expected_amount) < 0.001;
    });

    if (match) {
      db.prepare(
        "UPDATE pending_payments SET status = 'confirmed', confirmed_at = CURRENT_TIMESTAMP, tx_id = ? WHERE id = ?"
      ).run(match.transaction_id, payment.id);
      db.prepare("UPDATE users SET plan = 'pro' WHERE id = ?").run(payment.user_id);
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
