import "server-only";
import nodemailer from "nodemailer";
import type { ApiError } from "@/src/api/errors";
import { toApiIssues } from "@/src/api/zod-issues";
import { buildContactMail, contactSubmissionSchema } from "./message";

type Result = { ok: true } | { ok: false; error: ApiError };

const unavailable: Result = {
  ok: false,
  error: {
    code: "SERVICE_UNAVAILABLE",
    message: "Couldn’t send your message. Try again later.",
  },
};

function readConfig() {
  const user = process.env.CONTACT_SMTP_USER?.trim();
  const password = process.env.CONTACT_SMTP_PASSWORD?.trim();
  const from = process.env.CONTACT_FROM_ADDRESS?.trim();
  const to = process.env.CONTACT_TO_ADDRESS?.trim();
  return user && password && from && to ? { user, password, from, to } : null;
}

/** Validates a contact submission and emails it through iCloud SMTP. */
export async function sendContactMessage(value: unknown): Promise<Result> {
  const parsed = contactSubmissionSchema.safeParse(value);
  if (!parsed.success)
    return {
      ok: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Check the highlighted fields.",
        issues: toApiIssues(parsed.error.issues),
      },
    };

  const config = readConfig();
  if (!config) {
    console.error("Contact email is not configured.");
    return unavailable;
  }

  // Short timeouts keep a failed send inside the serverless function limit.
  const transport = nodemailer.createTransport({
    host: "smtp.mail.me.com",
    port: 587,
    secure: false,
    requireTLS: true,
    auth: { user: config.user, pass: config.password },
    connectionTimeout: 5_000,
    greetingTimeout: 5_000,
    socketTimeout: 8_000,
  });
  try {
    await transport.sendMail(buildContactMail(parsed.data, config));
    return { ok: true };
  } catch (error) {
    // Name and SMTP code only; the message can echo credentials or addresses.
    const code = (error as { code?: unknown }).code;
    console.error(
      "Contact email failed",
      error instanceof Error ? error.name : "unknown",
      typeof code === "string" ? code : "",
    );
    return unavailable;
  }
}
