const express = require("express");
const db = require("../db");
const { PRO_PRICE_USD, getReceivingAddress, createPendingPayment, getLatestPendingPayment } = require("../crypto");

const router = express.Router();

router.get("/", (req, res) => {
  const user = db.prepare("SELECT * FROM users WHERE id = ?").get(req.session.userId);
  const pending = getLatestPendingPayment(req.session.userId);
  res.render("billing", {
    plan: user.plan,
    pending,
    address: getReceivingAddress(),
    basePrice: PRO_PRICE_USD,
  });
});

router.post("/upgrade", (req, res) => {
  createPendingPayment(req.session.userId);
  res.redirect("/billing");
});

module.exports = router;
