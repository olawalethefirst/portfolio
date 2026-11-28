import { z } from "zod";
import { CONTENT_LIMITS } from "@/src/config/content-limits";

export const contactIntents = ["hire", "collaborate", "contact"] as const;

const limits = CONTENT_LIMITS.contact;
// No whitespace or address-syntax characters, so the value is one plain address.
const emailPattern = /^[^\s@<>(),;:"\\[\]]+@[^\s@<>(),;:"\\[\]]+\.[^\s@<>(),;:"\\[\]]+$/;

/** Collapses control characters and line breaks so a value is safe in a mail header. */
const singleLine = (value: string) =>
  value.replace(/[\u0000-\u001f\u007f\u2028\u2029\s]+/g, " ").trim();

export const contactSubmissionSchema = z.strictObject({
  intent: z.enum(contactIntents),
  goal: z
    .string()
    .trim()
    .min(limits.goalMin, `Share at least ${limits.goalMin} characters.`)
    .max(limits.goal, `Use ${limits.goal} characters or fewer.`),
  name: z
    .string()
    .transform(singleLine)
    .pipe(
      z
        .string()
        .min(1, "Enter your name.")
        .max(limits.name, `Use ${limits.name} characters or fewer.`),
    ),
  email: z
    .string()
    .trim()
    .min(1, "Enter your email address.")
    .max(limits.email, `Use ${limits.email} characters or fewer.`)
    .regex(emailPattern, "Enter a valid email address."),
});

export type ContactMessageInput = z.infer<typeof contactSubmissionSchema>;

const mailFromName = "Portfolio contact";

/**
 * From and To are fixed by configuration. Visitor input only reaches Reply-To
 * and the subject, both already reduced to a single line by the schema.
 */
export function buildContactMail(
  { intent, goal, name, email }: ContactMessageInput,
  addresses: { from: string; to: string },
) {
  return {
    from: { name: mailFromName, address: addresses.from },
    to: addresses.to,
    replyTo: { name, address: email },
    subject: `New message from ${name}`,
    text: [`Intent: ${intent}`, `Name: ${name}`, `Email: ${email}`, "", goal].join("\n"),
  };
}
