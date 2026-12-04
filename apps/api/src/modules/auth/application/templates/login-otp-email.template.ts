type LoginOtpEmailTemplateInput = {
  name: string;
  otp: string;
  expiresInMinutes: number;
};

export const createLoginOtpEmailTemplate = ({
  name,
  otp,
  expiresInMinutes,
}: LoginOtpEmailTemplateInput) => {
  const safeName = name.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char] ?? char;
  });

  const html = `
    <!DOCTYPE html>
    <html>
      <body style="margin:0;padding:32px;background:#f5f5f5;font-family:Arial,sans-serif;">
        <div style="max-width:480px;margin:auto;background:#ffffff;padding:32px;border-radius:12px;">
          <h2>Login verification</h2>

          <p>Hello ${safeName},</p>

          <p>Use the following OTP to complete your login:</p>

          <div style="padding:20px;background:#f3f4f6;text-align:center;border-radius:8px;">
            <span style="font-size:32px;font-weight:bold;letter-spacing:8px;">
              ${otp}
            </span>
          </div>

          <p>This OTP expires in ${expiresInMinutes} minutes.</p>

          <p>If you did not attempt to log in, you can ignore this email.</p>

          <p>Regards,<br />Auth Platform</p>
        </div>
      </body>
    </html>
  `;

  const text = `
Hello ${name},

Your login verification OTP is: ${otp}

This OTP expires in ${expiresInMinutes} minutes.

If you did not attempt to log in, ignore this email.

Auth Platform
  `;

  return {
    subject: "Your Auth Platform login verification code",
    html,
    text,
  };
};
