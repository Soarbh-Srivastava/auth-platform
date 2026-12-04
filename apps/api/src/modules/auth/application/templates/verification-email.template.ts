type VerificationEmailInput = {
  name: string;
  verificationUrl: string;
};

type VerificationEmailTemplate = {
  subject: string;
  html: string;
  text: string;
};

const escapeHtml = (value: string): string =>
  value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");

export const createVerificationEmailTemplate = (
  input: VerificationEmailInput,
): VerificationEmailTemplate => {
  const safeName = escapeHtml(input.name);
  const safeUrl = escapeHtml(input.verificationUrl);

  return {
    subject: "Verify your email address",

    html: `
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <title>Verify your email</title>
        </head>

        <body style="
          margin: 0;
          padding: 0;
          background-color: #f4f4f5;
          font-family: Arial, Helvetica, sans-serif;
          color: #18181b;
        ">
          <table
            role="presentation"
            width="100%"
            cellspacing="0"
            cellpadding="0"
            style="background-color: #f4f4f5; padding: 40px 16px;"
          >
            <tr>
              <td align="center">
                <table
                  role="presentation"
                  width="100%"
                  cellspacing="0"
                  cellpadding="0"
                  style="
                    max-width: 520px;
                    background-color: #ffffff;
                    border-radius: 12px;
                    overflow: hidden;
                  "
                >
                  <tr>
                    <td style="padding: 32px 32px 16px;">
                      <h1 style="
                        margin: 0;
                        font-size: 24px;
                        font-weight: 700;
                        color: #18181b;
                      ">
                        Auth Platform
                      </h1>
                    </td>
                  </tr>

                  <tr>
                    <td style="padding: 16px 32px 32px;">
                      <h2 style="
                        font-size: 21px;
                        line-height: 1.4;
                        margin: 0 0 16px;
                      ">
                        Verify your email address
                      </h2>

                      <p style="
                        font-size: 15px;
                        line-height: 1.7;
                        color: #52525b;
                      ">
                        Hello ${safeName},
                      </p>

                      <p style="
                        font-size: 15px;
                        line-height: 1.7;
                        color: #52525b;
                      ">
                        Thanks for creating an account.
                        Please verify your email address to activate
                        your account.
                      </p>

                      <table
                        role="presentation"
                        cellspacing="0"
                        cellpadding="0"
                        style="margin: 28px 0;"
                      >
                        <tr>
                          <td
                            align="center"
                            bgcolor="#18181b"
                            style="border-radius: 8px;"
                          >
                            <a
                              href="${safeUrl}"
                              target="_blank"
                              style="
                                display: inline-block;
                                padding: 14px 26px;
                                color: #ffffff;
                                font-size: 15px;
                                font-weight: 600;
                                text-decoration: none;
                              "
                            >
                              Verify Email Address
                            </a>
                          </td>
                        </tr>
                      </table>

                      <p style="
                        font-size: 13px;
                        line-height: 1.6;
                        color: #71717a;
                      ">
                        This verification link expires in 24 hours
                        and can only be used once.
                      </p>

                      <p style="
                        font-size: 13px;
                        line-height: 1.6;
                        color: #71717a;
                      ">
                        If the button doesn't work, copy and paste
                        this URL into your browser:
                      </p>

                      <p style="
                        font-size: 12px;
                        line-height: 1.6;
                        word-break: break-all;
                        color: #52525b;
                      ">
                        ${safeUrl}
                      </p>

                      <p style="
                        font-size: 13px;
                        line-height: 1.6;
                        color: #71717a;
                      ">
                        If you didn't create this account, you can
                        safely ignore this email.
                      </p>
                    </td>
                  </tr>

                  <tr>
                    <td style="
                      padding: 20px 32px;
                      background-color: #fafafa;
                      border-top: 1px solid #e4e4e7;
                    ">
                      <p style="
                        margin: 0;
                        font-size: 12px;
                        color: #a1a1aa;
                        text-align: center;
                      ">
                        © ${new Date().getFullYear()} Auth Platform
                      </p>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `,

    text: [
      `Hello ${input.name},`,
      "",
      "Thanks for creating an account.",
      "Please verify your email address to activate your account.",
      "",
      "Verify your email:",
      input.verificationUrl,
      "",
      "This verification link expires in 24 hours and can only be used once.",
      "",
      "If you didn't create this account, you can safely ignore this email.",
    ].join("\n"),
  };
};
