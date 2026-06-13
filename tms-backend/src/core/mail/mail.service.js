import nodemailer from "nodemailer";
import { NODE_ENV } from "../config/env.js";
import { MAIL_CONFIG } from "../config/mail.config.js";
import { ApiError } from "../utils/index.js";

// Single, reused pooled Brevo SMTP transporter — never create per-request.
// secure:false on port 587 means: start unencrypted, then STARTTLS upgrade.
const transporter =
  MAIL_CONFIG.USER && MAIL_CONFIG.PASS
    ? nodemailer.createTransport({
        host: MAIL_CONFIG.HOST,
        port: MAIL_CONFIG.PORT,
        secure: MAIL_CONFIG.PORT === 465, // true only when using SSL port 465
        auth: { user: MAIL_CONFIG.USER, pass: MAIL_CONFIG.PASS },
        // Pooled connections + generous timeouts. Brevo's free tier can take
        // up to ~120s to send the final 250 OK after DATA.
        pool: true,
        maxConnections: 3,
        maxMessages: 50,
        connectionTimeout: 15_000,
        greetingTimeout: 15_000,
        socketTimeout: 180_000,
        logger: NODE_ENV !== "production",
      })
    : null;

if (NODE_ENV !== "production" && transporter) {
  transporter.verify().then(
    () => console.log(`[mail] Brevo SMTP ready (${MAIL_CONFIG.HOST}:${MAIL_CONFIG.PORT})`),
    (err) => console.warn("[mail] Brevo SMTP verification failed:", err?.message ?? err)
  );
}

const PUBLIC_MESSAGES = {
  EAUTH:
    "SMTP authentication failed. Check BREVO_SMTP_USER and BREVO_SMTP_PASS in your .env (Brevo → SMTP & API → SMTP key).",
  ECONNECTION:
    "Unable to reach Brevo SMTP server. Verify BREVO_SMTP_HOST/PORT and that outbound port is open.",
  ETIMEDOUT:
    "Brevo SMTP timed out. Network may be slow or blocked.",
  EDNS: "DNS lookup failed for Brevo SMTP host.",
  EENVELOPE: "Recipient or sender address was rejected by Brevo.",
};

function describeError(err) {
  const code = err?.code;
  if (code && PUBLIC_MESSAGES[code]) return PUBLIC_MESSAGES[code];
  const response = err?.response || "";
  if (/sender.*invalid|unauthorized sender|sender is not valid/i.test(response)) {
    return "Brevo rejected the sender. Verify BREVO_FROM_EMAIL in the Brevo dashboard → Senders.";
  }
  if (/quota|daily limit|monthly limit/i.test(response)) {
    return "Brevo email quota reached. Upgrade plan or wait until quota resets.";
  }
  return err?.message || "Failed to send email";
}

export const sendMail = async ({ to, subject, html }) => {
  if (!transporter) {
    throw new ApiError(
      503,
      "Email is not configured. Set BREVO_SMTP_USER and BREVO_SMTP_PASS in your .env file."
    );
  }

  try {
    const info = await transporter.sendMail({
      from: MAIL_CONFIG.FROM,
      to,
      subject,
      html,
    });

    if (NODE_ENV === "development" && process.env.LOG_OTP_IN_CONSOLE === "true") {
      const codeMatch = html?.match(/\b(\d{6})\b/);
      if (codeMatch) {
        console.log(`[DEV] OTP email to ${to} — code: ${codeMatch[1]}`);
      }
    }

    return { id: info.messageId, accepted: info.accepted, rejected: info.rejected };
  } catch (err) {
    console.error("[mail] Brevo send failed:", err?.code, err?.message, err?.response);
    throw new ApiError(502, describeError(err));
  }
};

/**
 * Fire-and-forget mail send. Returns immediately; the actual SMTP
 * transmission happens in the background. Errors are logged but never
 * surfaced to the caller. Use this for OTPs and notification emails so
 * a slow Brevo response (free tier can take >60s to ACK) never blocks
 * the HTTP request the user is waiting on.
 */
export const dispatchMail = (payload) => {
  if (!transporter) {
    console.warn("[mail] transporter not configured — dropping mail to", payload.to);
    return;
  }
  Promise.resolve()
    .then(() => transporter.sendMail({ from: MAIL_CONFIG.FROM, ...payload }))
    .then((info) => {
      console.log(`[mail] queued -> ${payload.to} (${info.messageId})`);
    })
    .catch((err) => {
      console.warn(
        `[mail] background send to ${payload.to} failed:`,
        err?.code,
        err?.message
      );
    });
};
