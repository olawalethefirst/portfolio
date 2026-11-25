import { z } from "zod";
import { requestJson } from "@/src/api/client";
import type { ContactMessageInput } from "./message";

const sentSchema = z.object({ sent: z.literal(true) });

export const contactApi = {
  /** Resolves once the server has sent the email; rejects on any failure. */
  send: async (submission: ContactMessageInput) => {
    await requestJson("/api/contact", sentSchema, {
      method: "POST",
      body: submission,
    });
  },
};
