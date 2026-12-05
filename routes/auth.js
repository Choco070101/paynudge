const express = require("express");
const bcrypt = require("bcryptjs");
const db = require("../db");

const router = express.Router();

router.get("/register", (req, res) => res.render("register", { error: null }));

router.post("/register", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password || password.length < 6) {
    return res.render("register", { error: "Email required, password must be at least 6 characters." });
  }
  try {
    const hash = bcrypt.hashSync(password, 10);
    const info = db
      .prepare("INSERT INTO users (email, password_hash) VALUES (?, ?)")
      .run(email.toLowerCase().trim(), hash);
    req.session.userId = info.lastInsertRowid;
    req.session.email = email;
    res.redirect("/dashboard");
  } catch (err) {
    res.render("register", { error: "That email is already registered." });
  }
});

router.get("/login", (req, res) => res.render("login", { error: null }));

router.post("/login", (req, res) => {
  const { email, password } = req.body;
  const user = db.prepare("SELECT * FROM users WHERE email = ?").get((email || "").toLowerCase().trim());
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
