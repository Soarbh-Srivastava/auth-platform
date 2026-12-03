import { Resend } from "resend";

import { env } from "../../../../config/env.js";

import type { EmailProvider } from "../../application/ports/email-provider.js";

export const createResendEmailProvider = (): EmailProvider => {
  const resend = new Resend(env.RESEND_API_KEY);

  return {
    sendEmail: async ({ to, subject, html, text }) => {
      const { error } = await resend.emails.send({
        from: env.EMAIL_FROM,
        to: [to],
        subject,
        html,
        ...(text ? { text } : {}),
      });

      if (error) {
        console.error("Resend delivery failed:", error);

        throw new Error("EMAIL_DELIVERY_FAILED");
      }
    },
  };
};
