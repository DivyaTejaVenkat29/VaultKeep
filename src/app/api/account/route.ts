import { hash } from "bcryptjs";
import { randomBytes, createHash } from "node:crypto";
import { z } from "zod";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { users, magicTokens } from "@/db/schema";
import { createUser } from "@/lib/auth";
import { apiError, sameOrigin, rateLimit } from "@/lib/security";
import { sendMail } from "@/lib/mail";
export async function POST(request: Request) {
  try {
    sameOrigin(request);
    const data = z
      .object({
        action: z.enum(["register", "magic"]),
        email: z.string().email().max(200),
        name: z.string().trim().min(2).max(80).optional(),
        password: z.string().min(12).max(128).optional(),
      })
      .parse(await request.json());
    const email = data.email.toLowerCase();
    rateLimit(`account:${email}`, 4, 900000);
    if (data.action === "register") {
      if (!data.name || !data.password)
        return Response.json(
          {
            error:
              "Name and a password of at least 12 characters are required.",
          },
          { status: 400 },
        );
      if (db.select().from(users).where(eq(users.email, email)).get())
        return Response.json(
          {
            error:
              "An account with this email exists. Sign in or request a magic link.",
          },
          { status: 409 },
        );
      createUser(email, data.name, await hash(data.password, 12));
      return Response.json({ ok: true });
    }
    const token = randomBytes(32).toString("hex");
    db.insert(magicTokens)
      .values({
        tokenHash: createHash("sha256").update(token).digest("hex"),
        email,
        expiresAt: Date.now() + 900000,
      })
      .run();
    const base = process.env.NEXTAUTH_URL || "http://localhost:3001";
    await sendMail(
      email,
      "Your VaultKeep sign-in link",
      `Sign in within 15 minutes: ${base}/login?token=${token}\nThis link can only be used once.`,
    );
    return Response.json({
      ok: true,
      message: process.env.SMTP_URL
        ? "Check your email for a sign-in link."
        : "Development mode: your sign-in link is printed in the server terminal.",
    });
  } catch (e) {
    return apiError(e);
  }
}
