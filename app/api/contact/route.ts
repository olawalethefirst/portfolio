import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { apiErrorResponse } from "@/src/api/errors";
import { withPublicRead } from "@/src/api/public-read";
import { withContentType, withSameOrigin } from "@/src/api/request";
import { sendContactMessage } from "@/src/contact/mailer";

// The route owns loose structure; the service owns limits and email rules.
const bodySchema = z.strictObject({
  intent: z.string(),
  goal: z.string(),
  name: z.string(),
  email: z.string(),
});

// Public and anonymous: no session, no admin guard.
export const POST = withSameOrigin(
  withContentType(
    "application/json",
    withPublicRead(async (request: NextRequest) => {
      let body: unknown;
      try {
        body = await request.json();
      } catch {
        return apiErrorResponse({
          code: "INVALID_REQUEST",
          message: "Provide a valid JSON body.",
        });
      }
      const parsed = bodySchema.safeParse(body);
      if (!parsed.success)
        return apiErrorResponse({
          code: "INVALID_REQUEST",
          message: "Provide a valid contact message.",
        });
      const result = await sendContactMessage(parsed.data);
      return result.ok
        ? NextResponse.json({ sent: true }, { status: 201 })
        : apiErrorResponse(result.error);
    }),
  ),
);
