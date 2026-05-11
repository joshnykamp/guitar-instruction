import { betterAuth } from "better-auth";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { db } from "@/lib/db";
import * as schema from "@/lib/db/schema";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: { ...schema },
  }),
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
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: null,
        input: true, // Allow role to be passed at email signup — MUST validate server-side
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        after: async (_user) => {
          // Future: create initial profile record if needed
        },
      },
    },
  },
});
