const { pool } = require("./db");
const { sendMail } = require("./mailer");

// Reminder stages, in days relative to the due date (negative = before, positive = after).
const STAGES = [
  { offsetDays: -3, stage: 1, subject: "Reminder: invoice due in 3 days", tone: "friendly" },
  { offsetDays: 1, stage: 2, subject: "Your invoice is now overdue", tone: "neutral" },
  { offsetDays: 7, stage: 3, subject: "Second notice: payment still outstanding", tone: "firm" },
  { offsetDays: 14, stage: 4, subject: "Final notice: please settle this invoice", tone: "final" },
];

function daysBetween(a, b) {
  const MS_PER_DAY = 24 * 60 * 60 * 1000;
  return Math.round((a - b) / MS_PER_DAY);
}

function buildMessage(invoice, tone) {
  const amount = `${invoice.amount} ${invoice.currency}`;
  switch (tone) {
    case "friendly":
      return `Hi ${invoice.client_name},\n\nJust a friendly heads-up that invoice for ${amount} is due in 3 days. Let us know if you have any questions.\n\nThanks!`;
    case "neutral":
      return `Hi ${invoice.client_name},\n\nThis is a reminder that the invoice for ${amount} was due yesterday and is now overdue. Please arrange payment at your earliest convenience.`;
    case "firm":
      return `Hi ${invoice.client_name},\n\nThe invoice for ${amount} remains unpaid one week past its due date. Please settle it as soon as possible to avoid further action.`;
    case "final":
      return `Hi ${invoice.client_name},\n\nThis is a final notice: the invoice for ${amount} is now two weeks overdue. Please pay immediately to avoid escalation.`;
    default:
      return `Hi ${invoice.client_name},\n\nPlease settle the outstanding invoice for ${amount}.`;
  }
}

async function sendDueReminders() {
  const result = await pool.query("SELECT * FROM invoices WHERE status = 'unpaid'");
  const invoices = result.rows;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  let sent = 0;

  for (const invoice of invoices) {
    const dueDate = new Date(invoice.due_date);
    dueDate.setHours(0, 0, 0, 0);
    const diff = daysBetween(today, dueDate); // days since due date (negative = before due)

    for (const stage of STAGES) {
      if (invoice.last_reminder_stage >= stage.stage) continue;
      if (diff >= stage.offsetDays) {
        const body = buildMessage(invoice, stage.tone);
        await sendMail({
          to: invoice.client_email,
          subject: stage.subject,
          text: body,
        });
        await pool.query("UPDATE invoices SET last_reminder_stage = $1 WHERE id = $2", [
          stage.stage,
          invoice.id,
        ]);
        sent += 1;
      }
    }
  }

  return sent;
}

module.exports = { sendDueReminders };
