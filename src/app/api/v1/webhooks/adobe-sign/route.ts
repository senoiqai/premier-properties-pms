import { NextResponse } from "next/server";
import { getClientIp, ok, withApiHandler } from "@/server/http/response";
import { processAdobeSignWebhook } from "@/server/integrations/adobe-sign/adobe-sign.service";
import { assertRateLimit } from "@/server/utils/rate-limit";

/**
 * Adobe Sign Webhook verification handshake (GET echoes X-AdobeSign-ClientId header).
 */
export async function GET(request: Request) {
  const clientId = request.headers.get("x-adobesign-clientid") ?? "";
  return NextResponse.json(
    { xAdobeSignClientId: clientId },
    {
      status: 200,
      headers: clientId ? { "X-AdobeSign-ClientId": clientId } : undefined,
    }
  );
}

export const POST = withApiHandler(async (request) => {
  assertRateLimit(`webhook:adobe:${getClientIp(request)}`, 120, 60_000);
  const clientIdHeader = request.headers.get("x-adobesign-clientid");
  const payload = (await request.json()) as Record<string, unknown>;
  const result = await processAdobeSignWebhook({ clientIdHeader, payload });
  const response = ok(result);
  if (clientIdHeader) {
    response.headers.set("X-AdobeSign-ClientId", clientIdHeader);
  }
  return response;
});
