const nodemailer = require("nodemailer");

function appointmentsUrl() {
  const hosted = "https://patient-management-system-six-teal.vercel.app";
  const url = new URL(process.env.CLIENT_URL || hosted);
  const local = ["localhost", "127.0.0.1"].includes(url.hostname);
  const production = process.env.NODE_ENV === "production" || process.env.RENDER === "true";
  const useConfiguredUrl = local ? !production : url.protocol === "https:";
  const base = useConfiguredUrl ? url.origin : hosted;
  return base + "/patient/appointments?status=RESCHEDULED";
}

async function sendSlotSuggestionEmail({ toEmail }) {
  // Keep the doctor's note, appointment details and selection behind sign-in.
  const link = appointmentsUrl();
  const subject = "MediCare | Choose a new appointment time";
  const text = "Your doctor suggested new times for your visit. Sign in and open Appointments to review the options and confirm a time. " + link;
  const html = `<div style="margin:auto;max-width:500px;padding:28px;font:16px/1.6 Arial,sans-serif;color:#173c35">
    <strong>MediCare</strong>
    <h2>Choose a new appointment time</h2>
    <p>Your doctor suggested new times for your visit. Sign in to review the options and confirm one that works for you.</p>
    <a href="${link}" style="display:inline-block;padding:12px 20px;background:#146954;color:white;border-radius:8px;text-decoration:none">Review times</a>
    <p>If prompted to sign in, open Appointments from your dashboard. Times remain available until booked.</p>
  </div>`;

  const { SENDGRID_API_KEY, SENDGRID_FROM_EMAIL, GMAIL_USER, GMAIL_APP_PASSWORD } = process.env;
  if (!toEmail) return "missing_recipient";
  if (SENDGRID_API_KEY) {
    if (!SENDGRID_FROM_EMAIL) return "unconfigured";
    const response = await fetch("https://api.sendgrid.com/v3/mail/send", {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(8000),
      headers: { Authorization: "Bearer " + SENDGRID_API_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({
        personalizations: [{ to: [{ email: toEmail }] }],
        from: { email: SENDGRID_FROM_EMAIL, name: "MediCare" }, subject,
        content: [{ type: "text/plain", value: text }, { type: "text/html", value: html }],
        tracking_settings: { click_tracking: { enable: false }, open_tracking: { enable: false } },
      }),
    });
    if (response.status === 202) return "accepted";
    return [401, 403].includes(response.status) ? "auth_failed" : "failed";
  }
  if (!GMAIL_USER || !GMAIL_APP_PASSWORD) return "unconfigured";
  const smtp = nodemailer.createTransport({
    service: "gmail", connectionTimeout: 6000, greetingTimeout: 6000, socketTimeout: 8000,
    auth: { user: GMAIL_USER.trim(), pass: GMAIL_APP_PASSWORD.replace(/\s/g, "") },
  });
  const result = await smtp.sendMail({ from: `"MediCare" <${GMAIL_USER.trim()}>`, to: toEmail, subject, html, text });
  return result.accepted?.length ? "accepted" : "failed";
}

async function notifyByEmail(details) {
  let status;
  try {
    status = await sendSlotSuggestionEmail(details);
  } catch (err) {
    if (err.code === "EAUTH") status = "auth_failed";
    else if (err.code === "ETIMEDOUT" || err.name === "TimeoutError") status = "timeout";
    else status = "failed";
  }
  if (status !== "accepted") console.warn("Rescheduling email status:", status);
  return status;
}

module.exports = { notifyByEmail };
