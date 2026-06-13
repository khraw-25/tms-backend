export const MAIL_CONFIG = {
  // Brevo SMTP (replaces Resend)
  HOST: process.env.BREVO_SMTP_HOST || "smtp-relay.brevo.com",
  PORT: Number(process.env.BREVO_SMTP_PORT || 587),
  USER: process.env.BREVO_SMTP_USER,
  PASS: process.env.BREVO_SMTP_PASS,
  // Sender shown to recipients — must be a verified sender in Brevo.
  FROM: process.env.BREVO_FROM_EMAIL || "TeamLab <no-reply@teamlab.local>",
};
