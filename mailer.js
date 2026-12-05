const nodemailer = require("nodemailer");

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;

  if (!process.env.SMTP_HOST) {
    // No SMTP configured yet: log to console instead of sending, so the app
    // still works end-to-end during local development.
    transporter = {
      sendMail: async (opts) => {
        console.log("--- [DEV MODE] Email not sent (no SMTP configured) ---");
        console.log(`To: ${opts.to}\nSubject: ${opts.subject}\n\n${opts.text}`);
        console.log("-------------------------------------------------------");
        return { messageId: "dev-mode" };
      },
    };
    return transporter;
  }

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
  return transporter;
}

async function sendMail({ to, subject, text }) {
  const t = getTransporter();
  return t.sendMail({
    from: process.env.FROM_EMAIL || "PayNudge <no-reply@paynudge.local>",
    to,
    subject,
    text,
  });
}

module.exports = { sendMail };
