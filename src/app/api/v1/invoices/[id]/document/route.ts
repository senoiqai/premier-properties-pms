import { NextResponse } from "next/server";
import { requireAuth } from "@/server/auth/session";
import { withApiHandler } from "@/server/http/response";
import { getInvoiceDocumentHtml } from "@/server/modules/finance/finance.service";

export const GET = withApiHandler(
  async (request, context: { params: Promise<{ id: string }> }) => {
    const ctx = await requireAuth(request);
    const { id } = await context.params;
    const { invoiceNumber, html } = await getInvoiceDocumentHtml(ctx, id);
    return new NextResponse(html, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Disposition": `inline; filename="${invoiceNumber}.html"`,
      },
    });
  }
);
