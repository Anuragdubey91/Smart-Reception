import QRCode from "qrcode";

export interface GeneratedQR {
  url: string;
  pngDataUrl: string;
  svgString: string;
}

export async function generateBusinessQR(publicUrl: string): Promise<GeneratedQR> {
  const cleanUrl = publicUrl.trim();
  if (!cleanUrl) {
    throw new Error("Public URL is required to generate a QR code.");
  }

  const [pngDataUrl, svgString] = await Promise.all([
    QRCode.toDataURL(cleanUrl, {
      errorCorrectionLevel: "M",
      margin: 2,
      width: 512,
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
    }),
    QRCode.toString(cleanUrl, {
      type: "svg",
      errorCorrectionLevel: "M",
      margin: 2,
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
    }),
  ]);

  return {
    url: cleanUrl,
    pngDataUrl,
    svgString,
  };
}

export function buildPublicBusinessUrl(slug: string, origin?: string): string {
  const base =
    origin ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000";
  return `${base.replace(/\/$/, "")}/b/${slug}`;
}
