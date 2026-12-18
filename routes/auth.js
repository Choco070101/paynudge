const express = require("express");
const bcrypt = require("bcryptjs");
const { pool } = require("../db");

const router = express.Router();

router.get("/register", (req, res) => res.render("register", { error: null }));

router.post("/register", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password || password.length < 6) {
    return res.render("register", { error: "Email required, password must be at least 6 characters." });
  }
  try {
    const hash = bcrypt.hashSync(password, 10);
    const result = await pool.query(
      "INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id",
      [email.toLowerCase().trim(), hash]
    );
    req.session.userId = result.rows[0].id;
    req.session.email = email;
    res.redirect("/dashboard");
  } catch (err) {
    res.render("register", { error: "That email is already registered." });
  }
});

router.get("/login", (req, res) => res.render("login", { error: null }));

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const result = await pool.query("SELECT * FROM users WHERE email = $1", [
    (email || "").toLowerCase().trim(),
  ]);
  const user = result.rows[0];
  if (!user || !bcrypt.compareSync(password || "", user.password_hash)) {
    return res.render("login", { error: "Invalid email or password." });
  }
  req.session.userId = user.id;
  req.session.email = user.email;
  res.redirect("/dashboard");
});

router.get("/logout", (req, res) => {
  req.session = null;
  res.redirect("/");
});

module.exports = router;
