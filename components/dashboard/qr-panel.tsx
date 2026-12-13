"use client";

import { useEffect, useState } from "react";
import { Check, Copy, Download, ExternalLink, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export function QrPublicLinkPanel({
  businessId,
  slug,
  status,
}: {
  businessId: string;
  slug: string;
  status: string;
}) {
  const [publicUrl, setPublicUrl] = useState("");
  const [pngUrl, setPngUrl] = useState("");
  const [svgStr, setSvgStr] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetch(`/api/dashboard/qr?businessId=${businessId}`)
      .then((r) => r.json())
      .then((d) => {
        if (d.url) setPublicUrl(d.url);
        if (d.pngDataUrl) setPngUrl(d.pngDataUrl);
        if (d.svgString) setSvgStr(d.svgString);
      });
  }, [businessId]);

  function handleShare() {
    if (navigator.share && publicUrl) {
      navigator.share({ title: "Smart Reception Booking", url: publicUrl }).catch(() => {});
    } else if (publicUrl) {
      navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">QR Code &amp; Public Link</h1>
          <p className="text-xs text-[var(--muted)]">
            Share this link or print the QR code for walk-in customers to chat &amp; book immediately.
          </p>
        </div>
        <Badge variant={status === "ACTIVE" ? "success" : "warning"}>{status}</Badge>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Public Reception URL</CardTitle>
            <CardDescription>Customers can open this page without logging in.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2">
              <Input readOnly value={publicUrl} className="font-mono text-xs" />
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  navigator.clipboard.writeText(publicUrl);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
              >
                {copied ? <Check className="h-4 w-4 text-[var(--success)]" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              <a href={`/b/${slug}`} target="_blank" rel="noreferrer">
                <Button variant="accent" size="sm">
                  <ExternalLink className="h-3.5 w-3.5" /> Open Public Page
                </Button>
              </a>
              <Button variant="outline" size="sm" onClick={handleShare}>
                <Share2 className="h-3.5 w-3.5" /> Share Link
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Printable QR Code</CardTitle>
            <CardDescription>High-resolution PNG &amp; vector SVG ready for front-desk standees.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-4">
            {pngUrl ? (
              <img
                src={pngUrl}
                alt={`QR code for ${slug}`}
                className="h-52 w-52 rounded-lg border border-[var(--border)] bg-white p-3"
              />
            ) : (
              <div className="h-52 w-52 rounded-lg border border-[var(--border)] flex items-center justify-center text-xs text-[var(--muted)]">
                Generating QR...
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {pngUrl && (
                <a href={pngUrl} download={`${slug}-reception-qr.png`}>
                  <Button variant="accent" size="sm">
                    <Download className="h-3.5 w-3.5" /> Download PNG
                  </Button>
                </a>
              )}
              {svgStr && (
                <a
                  href={`data:image/svg+xml;utf8,${encodeURIComponent(svgStr)}`}
                  download={`${slug}-reception-qr.svg`}
                >
                  <Button variant="outline" size="sm">
                    <Download className="h-3.5 w-3.5" /> Download SVG
                  </Button>
                </a>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
