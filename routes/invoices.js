const express = require("express");
const db = require("../db");

const router = express.Router();

const FREE_PLAN_INVOICE_LIMIT = 3;

router.post("/", (req, res) => {
  const user = db.prepare("SELECT plan FROM users WHERE id = ?").get(req.session.userId);
  if (user.plan !== "pro") {
    const activeCount = db
      .prepare("SELECT COUNT(*) AS n FROM invoices WHERE user_id = ? AND status = 'unpaid'")
      .get(req.session.userId).n;
    if (activeCount >= FREE_PLAN_INVOICE_LIMIT) {
      return res.redirect("/billing");
    }
  }

  const { client_name, client_email, amount, currency, due_date } = req.body;
  db.prepare(
    `INSERT INTO invoices (user_id, client_name, client_email, amount, currency, due_date)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(req.session.userId, client_name, client_email, Number(amount), currency || "EUR", due_date);
  res.redirect("/dashboard");
});

router.post("/:id/mark-paid", (req, res) => {
  db.prepare("UPDATE invoices SET status = 'paid' WHERE id = ? AND user_id = ?").run(
    req.params.id,
    req.session.userId
  );
  res.redirect("/dashboard");
});

router.post("/:id/delete", (req, res) => {
  db.prepare("DELETE FROM invoices WHERE id = ? AND user_id = ?").run(req.params.id, req.session.userId);
  res.redirect("/dashboard");
});

module.exports = router;
