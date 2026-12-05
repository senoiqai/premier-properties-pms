/**
 * Client-side mock download & CSV export helpers for frontend demonstrations.
 */
export function triggerTextFileDownload(
  filename: string,
  content: string,
  mimeType = "text/plain;charset=utf-8"
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function triggerMockPdfDownload(filename: string, title: string, lines: string[]): void {
  const bodyText = [
    "PREMIER PROPERTIES PMS — MOCK DOCUMENT PREVIEW",
    "==============================================",
    `Document: ${title}`,
    `Generated: ${new Date().toLocaleString("en-GB")}`,
    "",
    ...lines,
    "",
    "(Frontend mock download demonstration — backend PDF service pending)",
  ].join("\n");
  triggerTextFileDownload(filename, bodyText, "application/pdf");
}

export function exportRowsToCsv(
  filename: string,
  headers: string[],
  rows: (string | number)[][]
): void {
  const escapeCell = (value: string | number) => {
    const str = String(value);
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const csvContent = [
    headers.map(escapeCell).join(","),
    ...rows.map((row) => row.map(escapeCell).join(",")),
  ].join("\n");

  triggerTextFileDownload(filename, csvContent, "text/csv;charset=utf-8;");
}
