import { z } from "zod";
import { resetPasswordWithToken } from "@/server/auth/auth.service";
import { ok, parseJsonBody, withApiHandler } from "@/server/http/response";

const schema = z.object({
  token: z.string().min(10),
  newPassword: z.string().min(8),
});

export const POST = withApiHandler(async (request) => {
  const body = await parseJsonBody(request, schema);
  const res = await resetPasswordWithToken(body.token, body.newPassword);
  return ok(res);
});
