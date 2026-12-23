import QRCode from "qrcode";

export async function buildTotpQrCodeDataUrl(otpauthUri: string): Promise<string> {
  return QRCode.toDataURL(otpauthUri, {
    errorCorrectionLevel: "M",
    margin: 1,
    width: 240,
    color: {
      dark: "#0B1F3B",
      light: "#FFFFFF",
    },
  });
}
