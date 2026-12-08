import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { admin } from "better-auth/plugins";
import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { user } from "@/lib/db/schema";
import { Resend } from "resend";
import { eq } from "drizzle-orm";

const resend = new Resend(process.env.RESEND_API_KEY);

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { ...schema },
  }),
  plugins: [
    admin({
      adminRoles: ["admin"],
    }),
  ],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    sendResetPassword: async ({ user, url }) => {
      // In dev with placeholder RESEND_API_KEY, log the reset URL to console
      if (process.env.RESEND_API_KEY === "placeholder") {
        console.log(`[DEV] Password reset URL for ${user.email}: ${url}`);
        return;
      }
      // Do NOT await — fire and forget to prevent timing attacks
      void resend.emails.send({
        from: "Guitar Instruction <noreply@yourdomain.com>",
        to: user.email,
        subject: "Reset your password",
        text: `Click the link to reset your password: ${url}`,
      });
    },
    resetPasswordTokenExpiresIn: 3600, // 1 hour
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID!,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
    },
  },
  databaseHooks: {
    session: {
      create: {
        after: async (session) => {
          // ADMIN_EMAIL seeding — auto-promote matching email to admin on first login
          const adminEmail = process.env.ADMIN_EMAIL;
          if (!adminEmail) return;
          const [u] = await db
            .select({ id: user.id, email: user.email, role: user.role })
            .from(user)
            .where(eq(user.id, session.userId))
            .limit(1);
          // Better Auth stores emails lowercase
          if (u && u.email === adminEmail.toLowerCase() && u.role !== "admin") {
            await db.update(user).set({ role: "admin" }).where(eq(user.id, u.id));
          }
        },
      },
    },
    user: {
      create: {
        after: async (_user) => {
          // Future: create initial profile record if needed
        },
      },
    },
  },
});
