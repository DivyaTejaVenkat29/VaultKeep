import nodemailer from "nodemailer";
export async function sendMail(to: string, subject: string, text: string) {
  if (process.env.SMTP_URL) {
    await nodemailer
      .createTransport(process.env.SMTP_URL)
      .sendMail({
        from: process.env.EMAIL_FROM || "VaultKeep <noreply@vaultkeep.app>",
        to,
        subject,
        text,
      });
    return "email";
  }
  if (process.env.NODE_ENV === "production" && process.env.DEMO_MODE !== "true")
    throw new Error("SMTP_URL must be configured");
  console.info("[VaultKeep development mail]", { to, subject, text });
  return "console";
}
