const express = require("express");
const { pool } = require("../db");
const { PRO_PRICE_USD, getReceivingAddress, createPendingPayment, getLatestPendingPayment } = require("../crypto");

const router = express.Router();

router.get("/", async (req, res) => {
  const userResult = await pool.query("SELECT * FROM users WHERE id = $1", [req.session.userId]);
  const user = userResult.rows[0];
  const pending = await getLatestPendingPayment(req.session.userId);
  res.render("billing", {
    plan: user.plan,
    pending,
    address: getReceivingAddress(),
    basePrice: PRO_PRICE_USD,
  });
});

router.post("/upgrade", async (req, res) => {
  await createPendingPayment(req.session.userId);
  res.redirect("/billing");
});

module.exports = router;
