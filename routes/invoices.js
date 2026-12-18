const express = require("express");
const { pool } = require("../db");

const router = express.Router();

const FREE_PLAN_INVOICE_LIMIT = 3;

router.post("/", async (req, res) => {
  const userResult = await pool.query("SELECT plan FROM users WHERE id = $1", [req.session.userId]);
  const user = userResult.rows[0];

  if (user.plan !== "pro") {
    const countResult = await pool.query(
      "SELECT COUNT(*) AS n FROM invoices WHERE user_id = $1 AND status = 'unpaid'",
      [req.session.userId]
    );
    if (Number(countResult.rows[0].n) >= FREE_PLAN_INVOICE_LIMIT) {
      return res.redirect("/billing");
    }
  }

  const { client_name, client_email, amount, currency, due_date } = req.body;
  await pool.query(
    `INSERT INTO invoices (user_id, client_name, client_email, amount, currency, due_date)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [req.session.userId, client_name, client_email, Number(amount), currency || "EUR", due_date]
  );
  res.redirect("/dashboard");
});

router.post("/:id/mark-paid", async (req, res) => {
  await pool.query("UPDATE invoices SET status = 'paid' WHERE id = $1 AND user_id = $2", [
    req.params.id,
    req.session.userId,
  ]);
  res.redirect("/dashboard");
});

router.post("/:id/delete", async (req, res) => {
  await pool.query("DELETE FROM invoices WHERE id = $1 AND user_id = $2", [
    req.params.id,
    req.session.userId,
  ]);
  res.redirect("/dashboard");
});

module.exports = router;
