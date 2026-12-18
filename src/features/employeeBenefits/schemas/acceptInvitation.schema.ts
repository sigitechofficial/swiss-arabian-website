import { z } from "zod";
import { formError } from "@/lib/i18n/formErrors";

export const acceptInvitationSchema = z.object({
  invitationId: z.string().trim().min(1, formError("formError.invitationIdRequired")),
  claimSecret: z
    .string()
    .min(20, formError("formError.claimCodeShort"))
    .max(200, formError("formError.claimCodeLong")),
});

export type AcceptInvitationFormValues = z.infer<typeof acceptInvitationSchema>;
