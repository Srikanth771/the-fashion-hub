const nodemailer = require("nodemailer");

const DEFAULT_SENDER_EMAIL = "thefashionhubmens@gmail.com";

const getMailConfig = () => {
  const user = (process.env.SMTP_USER || DEFAULT_SENDER_EMAIL).trim();
  const pass = (process.env.SMTP_PASS || "").trim();
  const from =
    process.env.MAIL_FROM || `The Fashion Hub Mens Wear <${user}>`;

  return { user, pass, from };
};

const createTransporter = () => {
  const { user, pass } = getMailConfig();

  if (!pass) {
    return null;
  }

  return nodemailer.createTransport({
    service: "gmail",
    auth: {
      user,
      pass,
    },
  });
};

/**
 * Send a welcome email after successful customer registration.
 */
const sendRegistrationEmail = async ({ to, name }) => {
  const { from } = getMailConfig();
  const transporter = createTransporter();

  if (!transporter) {
    console.warn(
      `[Mailer] SMTP_PASS not set in .env. Skipping registration email to ${to}.`
    );
    return { sent: false, reason: "SMTP_PASS_NOT_CONFIGURED" };
  }

  const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden;">
      <div style="background: #0B2341; color: #ffffff; padding: 24px 28px; text-align: center;">
        <h1 style="margin: 0; font-size: 22px; color: #D4AF37;">The Fashion Hub Mens Wear</h1>
        <p style="margin: 6px 0 0; font-size: 13px; color: #cbd5e1;">Premium Men's Fashion & Style</p>
      </div>
      <div style="padding: 28px;">
        <h2 style="margin-top: 0; color: #0B2341; font-size: 20px;">Welcome, ${name}!</h2>
        <p style="color: #374151; font-size: 15px; line-height: 1.6;">
          You have <strong>successfully registered</strong> in <strong>The Fashion Hub Mens Wear</strong>.
        </p>
        <p style="color: #374151; font-size: 14px; line-height: 1.6;">
          You can now explore our latest collections, track your orders, save addresses, and manage your wishlist from your buyer dashboard.
        </p>
        <div style="text-align: center; margin: 28px 0;">
          <a href="${clientUrl}/login" style="display: inline-block; background: #D4AF37; color: #0B2341; text-decoration: none; font-weight: bold; padding: 12px 28px; border-radius: 999px; font-size: 14px;">
            Go to Your Account
          </a>
        </div>
        <p style="color: #6b7280; font-size: 12px; margin-bottom: 0;">
          If you did not create this account, please ignore this email or contact us at ${DEFAULT_SENDER_EMAIL}.
        </p>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from,
    to,
    subject: "Welcome to The Fashion Hub Mens Wear — Registration Successful",
    text: `Hi ${name}, you have successfully registered in The Fashion Hub Mens Wear. Visit ${clientUrl}/login to sign in.`,
    html,
  });

  return { sent: true };
};

/**
 * Send password reset email with a time-limited reset link.
 */
const sendForgotPasswordEmail = async ({ to, name, resetUrl }) => {
  const { from } = getMailConfig();
  const transporter = createTransporter();

  if (!transporter) {
    console.warn(
      `[Mailer] SMTP_PASS not set in .env. Reset link for ${to}: ${resetUrl}`
    );
    return { sent: false, reason: "SMTP_PASS_NOT_CONFIGURED" };
  }

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden;">
      <div style="background: #0B2341; color: #ffffff; padding: 24px 28px; text-align: center;">
        <h1 style="margin: 0; font-size: 22px; color: #D4AF37;">The Fashion Hub Mens Wear</h1>
        <p style="margin: 6px 0 0; font-size: 13px; color: #cbd5e1;">Password Reset Request</p>
      </div>
      <div style="padding: 28px;">
        <h2 style="margin-top: 0; color: #0B2341; font-size: 20px;">Hi ${name || "Customer"},</h2>
        <p style="color: #374151; font-size: 15px; line-height: 1.6;">
          We received a request to reset the password for your <strong>The Fashion Hub Mens Wear</strong> account.
        </p>
        <p style="color: #374151; font-size: 14px; line-height: 1.6;">
          Click the button below to choose a new password. This link is valid for <strong>15 minutes</strong>.
        </p>
        <div style="text-align: center; margin: 28px 0;">
          <a href="${resetUrl}" style="display: inline-block; background: #D4AF37; color: #0B2341; text-decoration: none; font-weight: bold; padding: 12px 28px; border-radius: 999px; font-size: 14px;">
            Reset Password
          </a>
        </div>
        <p style="color: #6b7280; font-size: 12px; word-break: break-all;">
          Or copy and paste this link into your browser:<br />
          <a href="${resetUrl}" style="color: #0B2341;">${resetUrl}</a>
        </p>
        <p style="color: #6b7280; font-size: 12px; margin-bottom: 0;">
          If you did not request a password reset, you can safely ignore this email.
        </p>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from,
    to,
    subject: "Reset Your Password — The Fashion Hub Mens Wear",
    text: `Hi ${name || "Customer"}, reset your The Fashion Hub Mens Wear password using this link (valid for 15 minutes): ${resetUrl}`,
    html,
  });

  return { sent: true };
};

/**
 * Send order confirmation + invoice email after successful order placement.
 */
const sendOrderConfirmationEmail = async ({ to, name, order }) => {
  const { from } = getMailConfig();
  const transporter = createTransporter();

  if (!transporter) {
    console.warn(
      `[Mailer] SMTP_PASS not set in .env. Skipping order confirmation email to ${to}.`
    );
    return { sent: false, reason: "SMTP_PASS_NOT_CONFIGURED" };
  }

  const itemsRows = (order.items || [])
    .map(
      (it) => `
      <tr>
        <td style="padding:8px;border-bottom:1px solid #e5e7eb;">${it.name}${
        it.size ? ` (${it.size})` : ""
      }</td>
        <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:center;">${
          it.quantity || 1
        }</td>
        <td style="padding:8px;border-bottom:1px solid #e5e7eb;text-align:right;">₹${Number(
          it.price || 0
        ).toLocaleString("en-IN")}</td>
      </tr>`
    )
    .join("");

  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 640px; margin: 0 auto; background: #fff; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden;">
      <div style="background: #111827; color: #fff; padding: 22px 26px; text-align: center;">
        <h1 style="margin: 0; font-size: 20px; color: #D4AF37;">THE FASHION HUB — Order Confirmed & Invoice</h1>
        <p style="margin: 4px 0 0; font-size: 12px; color: #d1d5db;">Order #${order.orderNumber}</p>
      </div>
      <div style="padding: 24px;">
        <p style="font-size: 14px; color: #111827;">Hi <strong>${name || "Customer"}</strong>, thank you for your order!</p>
        <p style="font-size: 13px; color: #4b5563;">Payment Method: <strong>${String(
          order.paymentMethod || "COD"
        ).toUpperCase()}</strong> • Status: <strong>${order.orderStatus}</strong></p>
        <table style="width: 100%; border-collapse: collapse; margin-top: 16px; font-size: 13px;">
          <thead>
            <tr style="background: #f9fafb; text-align: left;">
              <th style="padding: 8px;">Item</th>
              <th style="padding: 8px; text-align: center;">Qty</th>
              <th style="padding: 8px; text-align: right;">Price</th>
            </tr>
          </thead>
          <tbody>${itemsRows}</tbody>
        </table>
        <div style="margin-top: 16px; text-align: right; font-size: 14px;">
          <p style="margin: 4px 0;"><strong>Total Paid/Payable: ₹${Number(
            order.totalAmount || 0
          ).toLocaleString("en-IN")}</strong></p>
        </div>
      </div>
    </div>
  `;

  await transporter.sendMail({
    from,
    to,
    subject: `Order Confirmed & Invoice #${order.orderNumber} — The Fashion Hub`,
    text: `Hi ${name || "Customer"}, your order #${order.orderNumber} for ₹${
      order.totalAmount
    } is confirmed.`,
    html,
  });

  return { sent: true };
};

module.exports = {
  sendRegistrationEmail,
  sendForgotPasswordEmail,
  sendOrderConfirmationEmail,
};
