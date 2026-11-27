import type { NextAuthOptions } from "next-auth";
import { getServerSession } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { createHash, randomUUID } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { db } from "@/db";
import { users, households, members, magicTokens } from "@/db/schema";
import { demoEnabled, HttpError, rateLimit } from "./security";
export function createUser(
  email: string,
  name: string,
  passwordHash: string | null = null,
) {
  return db.transaction((tx) => {
    const id = randomUUID(),
      hid = randomUUID(),
      now = new Date().toISOString();
    tx.insert(users)
      .values({
        id,
        email,
        name,
        passwordHash,
        vaultToken: randomUUID(),
        createdAt: now,
      })
      .run();
    tx.insert(households)
      .values({
        id: hid,
        name: `${name.split(" ")[0]}'s home`,
        ownerId: id,
        inviteCode: randomUUID(),
      })
      .run();
    tx.insert(members)
      .values({
        id: randomUUID(),
        householdId: hid,
        userId: id,
        role: "OWNER",
        joinedAt: now,
      })
      .run();
    return tx.select().from(users).where(eq(users.id, id)).get()!;
  });
}
export const authOptions: NextAuthOptions = {
  secret:
    process.env.NEXTAUTH_SECRET ||
    (process.env.NODE_ENV !== "production"
      ? "vaultkeep-local-development-only-secret"
      : undefined),
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 7 },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      name: "VaultKeep",
      credentials: { email: {}, password: {}, demo: {}, token: {} },
      async authorize(credentials) {
        if (credentials?.demo === "true" && demoEnabled()) {
          const demo = db
            .select()
            .from(users)
            .where(eq(users.email, "demo@vaultkeep.local"))
            .get();
          return demo
            ? { id: demo.id, name: demo.name, email: demo.email }
            : null;
        }
        if (credentials?.token) {
          const hash = createHash("sha256")
            .update(credentials.token)
            .digest("hex");
          const result = db.transaction((tx) => {
            const token = tx
              .select()
              .from(magicTokens)
              .where(
                and(
                  eq(magicTokens.tokenHash, hash),
                  gt(magicTokens.expiresAt, Date.now()),
                ),
              )
              .get();
            if (!token) return null;
            tx.delete(magicTokens).where(eq(magicTokens.tokenHash, hash)).run();
            return token;
          });
          if (!result) return null;
          const user =
            db
              .select()
              .from(users)
              .where(eq(users.email, result.email))
              .get() || createUser(result.email, result.email.split("@")[0]);
          return { id: user.id, name: user.name, email: user.email };
        }
        const email = credentials?.email?.toLowerCase().trim() || "";
        rateLimit(`login:${email}`, 10, 900000);
        const user = db
          .select()
          .from(users)
          .where(eq(users.email, email))
          .get();
        if (
          !user?.passwordHash ||
          !credentials?.password ||
          !(await compare(credentials.password, user.passwordHash))
        )
          return null;
        return { id: user.id, name: user.name, email: user.email };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) token.sub = user.id;
      return token;
    },
    async session({ session, token }) {
      if (session.user)
        (session.user as typeof session.user & { id: string }).id = token.sub!;
      return session;
    },
  },
};
export async function context() {
  const session = await getServerSession(authOptions);
  const id = (session?.user as { id?: string } | undefined)?.id;
  if (!id) throw new HttpError(401, "Please sign in");
  const user = db.select().from(users).where(eq(users.id, id)).get();
  if (!user) throw new HttpError(401, "Please sign in");
  const memberships = db
    .select({ household: households, role: members.role })
    .from(members)
    .innerJoin(households, eq(members.householdId, households.id))
    .where(eq(members.userId, id))
    .all();
  const selected = (await cookies()).get("household")?.value;
  const active =
    memberships.find((m) => m.household.id === selected) || memberships[0];
  if (!active) throw new HttpError(403, "No household membership");
  const owner = db
    .select()
    .from(users)
    .where(eq(users.id, active.household.ownerId))
    .get()!;
  return {
    user,
    household: active.household,
    role: active.role,
    plan: owner.planTier,
    memberships,
  };
}
