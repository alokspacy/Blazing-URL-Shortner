/**
 * Brevo Transactional Email Service
 */

// Helper to make POST request to Brevo API
async function sendBrevoEmail({ toEmail, subject, htmlContent }) {
  const apiKey = process.env.BREVO_API_KEY;
  const senderEmail = process.env.BREVO_SENDER_EMAIL;
  const senderName = process.env.BREVO_SENDER_NAME || "Blazing URL Shortener";

  if (!apiKey || !senderEmail || apiKey.includes("your_brevo_api_key") || senderEmail.includes("no-reply@yourdomain.com")) {
    // Return false to trigger local development console/file fallback
    return false;
  }

  try {
    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "accept": "application/json",
        "api-key": apiKey,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        sender: {
          name: senderName,
          email: senderEmail,
        },
        to: [
          {
            email: toEmail,
          },
        ],
        subject: subject,
        htmlContent: htmlContent,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error("Brevo API error response:", errorData);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error connecting to Brevo API:", error);
    return false;
  }
}

/**
 * Sends a welcome signup OTP email
 * @param {string} toEmail 
 * @param {string} otp 
 * @returns {Promise<boolean>} True if sent successfully, false if bypassed/failed
 */
export async function sendSignupEmail(toEmail, otp) {
  const htmlContent = `
    <div style="font-family: 'Inter', sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e1e8ed; border-radius: 12px; background-color: #ffffff;">
      <div style="text-align: center; margin-bottom: 24px;">
        <h2 style="color: #FF6A00; margin: 0; font-size: 24px; font-weight: 700;">🔥 BLAZING URL SHORTENER</h2>
      </div>
      <p style="color: #2c3e50; font-size: 16px; line-height: 1.5; margin-bottom: 20px;">Welcome to Blazing URL Shortener! Please use the following One-Time Password (OTP) to complete your account registration:</p>
      <div style="text-align: center; margin: 30px 0;">
        <span style="font-size: 36px; font-weight: 800; letter-spacing: 6px; color: #1a1a1a; padding: 12px 24px; background-color: #f7f9fa; border-radius: 8px; border: 1px dashed #ccd6dd;">${otp}</span>
      </div>
      <p style="color: #7f8c8d; font-size: 14px; line-height: 1.5; margin-top: 20px;">This OTP is valid for 5 minutes. If you did not request this, please ignore this email.</p>
      <hr style="border: 0; border-top: 1px solid #e1e8ed; margin: 30px 0;" />
      <p style="text-align: center; color: #95a5a6; font-size: 12px; margin: 0;">&copy; 2026 Blazing URL Shortener. All rights reserved.</p>
    </div>
  `;

  return sendBrevoEmail({
    toEmail,
    subject: "🔥 Verify Your Blazing URL Shortener Account",
    htmlContent,
  });
}

/**
 * Sends a password reset OTP email
 * @param {string} toEmail 
 * @param {string} otp 
 * @returns {Promise<boolean>} True if sent successfully, false if bypassed/failed
 */
export async function sendPasswordResetEmail(toEmail, otp) {
  const htmlContent = `
    <div style="font-family: 'Inter', sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e1e8ed; border-radius: 12px; background-color: #ffffff;">
      <div style="text-align: center; margin-bottom: 24px;">
        <h2 style="color: #FF2E93; margin: 0; font-size: 24px; font-weight: 700;">🔑 BLAZING URL SHORTENER</h2>
      </div>
      <p style="color: #2c3e50; font-size: 16px; line-height: 1.5; margin-bottom: 20px;">We received a request to reset your password. Please use the following One-Time Password (OTP) to reset your password:</p>
      <div style="text-align: center; margin: 30px 0;">
        <span style="font-size: 36px; font-weight: 800; letter-spacing: 6px; color: #1a1a1a; padding: 12px 24px; background-color: #f7f9fa; border-radius: 8px; border: 1px dashed #ccd6dd;">${otp}</span>
      </div>
      <p style="color: #7f8c8d; font-size: 14px; line-height: 1.5; margin-top: 20px;">This OTP is valid for 5 minutes. If you did not request a password reset, please secure your account.</p>
      <hr style="border: 0; border-top: 1px solid #e1e8ed; margin: 30px 0;" />
      <p style="text-align: center; color: #95a5a6; font-size: 12px; margin: 0;">&copy; 2026 Blazing URL Shortener. All rights reserved.</p>
    </div>
  `;

  return sendBrevoEmail({
    toEmail,
    subject: "🔑 Reset Your Blazing URL Shortener Password",
    htmlContent,
  });
}
