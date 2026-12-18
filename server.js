require("dotenv").config();
const express = require("express");
const path = require("path");
const cookieSession = require("cookie-session");
const cron = require("node-cron");

const { pool, init } = require("./db");
const { sendDueReminders } = require("./reminders");
const { checkPendingPayments } = require("./crypto");
const authRoutes = require("./routes/auth");
const invoiceRoutes = require("./routes/invoices");
const billingRoutes = require("./routes/billing");

const app = express();
const PORT = process.env.PORT || 3000;

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
app.use(
  cookieSession({
    name: "session",
    keys: [process.env.SESSION_SECRET || "dev-secret-change-me"],
    maxAge: 30 * 24 * 60 * 60 * 1000,
  })
);

function requireAuth(req, res, next) {
  if (!req.session.userId) return res.redirect("/login");
  next();
}

app.get("/", (req, res) => res.render("landing"));

app.use("/", authRoutes);

app.get("/dashboard", requireAuth, async (req, res) => {
  const result = await pool.query(
    "SELECT * FROM invoices WHERE user_id = $1 ORDER BY due_date ASC",
    [req.session.userId]
  );
  res.render("dashboard", { invoices: result.rows, email: req.session.email });
});

app.use("/invoices", requireAuth, invoiceRoutes);
app.use("/billing", requireAuth, billingRoutes);

// Daily check for reminders to send (also runnable on demand below)
cron.schedule("0 8 * * *", () => {
  sendDueReminders().catch((err) => console.error("Reminder job failed:", err));
});

// Every 5 minutes, check the blockchain for payments matching a pending upgrade.
cron.schedule("*/5 * * * *", () => {
  checkPendingPayments().catch((err) => console.error("Payment check failed:", err));
});

// Manual trigger for local testing without waiting for the cron tick
app.get("/admin/run-reminders", requireAuth, async (req, res) => {
  const sent = await sendDueReminders();
  res.send(`Reminders checked. Sent: ${sent}. <a href="/dashboard">Back</a>`);
});

app.get("/admin/check-payments", requireAuth, async (req, res) => {
  const confirmed = await checkPendingPayments();
  res.send(`Payments checked. Confirmed: ${confirmed}. <a href="/dashboard">Back</a>`);
});

init()
  .then(() => {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`PayNudge running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error("Failed to initialize database:", err);
    process.exit(1);
  });
