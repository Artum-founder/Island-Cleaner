import React, { useRef, useState, useEffect, useCallback } from "react";
import { toPng } from "html-to-image";
import { Download, Share2, Copy, X, Loader2, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";

const DEFAULT_CAPTION = "Cleaned a spot today. Small step, but it adds up.\n#IslandCleaner #LeaveItBetter #PickItUp";

interface Props {
  title: string;
  filename?: string;
  caption?: string;
  onClose: () => void;
  children: React.ReactNode;
}

/** Fetch every <img> in the element and replace its src with a data-URL.
 *  This bypasses canvas taint that would otherwise block html-to-image. */
async function inlineImages(el: HTMLElement): Promise<void> {
  const imgs = el.querySelectorAll<HTMLImageElement>("img");
  await Promise.allSettled(
    Array.from(imgs).map(async (img) => {
      const src = img.src;
      if (!src || src.startsWith("data:") || src.startsWith("blob:")) return;
      try {
        const resp = await fetch(src, { mode: "cors", cache: "no-store" });
        if (!resp.ok) throw new Error("fetch failed");
        const blob = await resp.blob();
        const dataUrl = await new Promise<string>((res, rej) => {
          const fr = new FileReader();
          fr.onload = () => res(fr.result as string);
          fr.onerror = rej;
          fr.readAsDataURL(blob);
        });
        img.src = dataUrl;
      } catch {
        // If we can't inline, hide to avoid canvas taint
        img.style.display = "none";
      }
    })
  );
}

export function ShareModal({ title, filename = "island-cleaner", caption = DEFAULT_CAPTION, onClose, children }: Props) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [generating, setGenerating] = useState(true);
  const [error, setError] = useState(false);
  const [copied, setCopied] = useState(false);

  const generate = useCallback(async () => {
    if (!cardRef.current) return;
    setGenerating(true);
    setError(false);
    try {
      // Let React paint the card
      await new Promise((r) => setTimeout(r, 400));
      // Inline all external images to avoid CORS canvas taint
      await inlineImages(cardRef.current);
      // One more frame for the replaced srcs to render
      await new Promise((r) => setTimeout(r, 150));
      const dataUrl = await toPng(cardRef.current, {
        quality: 1,
        pixelRatio: 2,
        cacheBust: false,
        skipFonts: false,
      });
      const res = await fetch(dataUrl);
      const b = await res.blob();
      setBlob(b);
      setImageUrl(dataUrl);
    } catch (err) {
      console.error("[ShareModal] toPng failed:", err);
      setError(true);
    } finally {
      setGenerating(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(generate, 200);
    return () => clearTimeout(t);
  }, [generate]);

  const handleDownload = () => {
    if (!imageUrl) return;
    const a = document.createElement("a");
    a.href = imageUrl;
    a.download = `${filename}.png`;
    a.click();
  };

  const handleShare = async () => {
    if (!blob) return;
    const file = new File([blob], `${filename}.png`, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "Island Cleaner", text: caption });
      } catch {
        // The person closed the share sheet
      }
    } else {
      handleDownload();
    }
  };

  const handleCopyCaption = async () => {
    await navigator.clipboard.writeText(caption);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-[900] bg-black/60 backdrop-blur-sm" onClick={onClose} />

      {/* Sheet */}
      <div
        className="fixed bottom-0 left-0 right-0 z-[910] bg-card rounded-t-2xl shadow-2xl animate-slide-up overflow-hidden flex flex-col md:max-w-lg md:mx-auto"
        style={{ maxHeight: "92dvh" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border shrink-0">
          <h3 className="font-bold text-lg">{title}</h3>
          <button
            aria-label="Close"
            onClick={onClose}
            className="w-11 h-11 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground"
          >
            <X size={16} />
          </button>
        </div>

        <div className="overflow-y-auto min-h-0">
          {/* Card preview */}
          <div className="px-5 pt-5 flex justify-center">
            {generating ? (
              <div className="w-[320px] h-[384px] rounded-2xl bg-muted/60 flex flex-col items-center justify-center gap-3">
                <Loader2 size={28} className="animate-spin text-primary" />
                <p className="text-sm font-medium text-muted-foreground">Generating card…</p>
              </div>
            ) : error ? (
              <div className="w-[320px] h-[384px] rounded-2xl bg-muted/60 flex flex-col items-center justify-center gap-3 p-6 text-center">
                <p className="text-muted-foreground text-sm font-medium">Could not generate preview</p>
                <button onClick={generate} className="text-primary text-sm font-bold underline">Try again</button>
              </div>
            ) : (
              <img
                src={imageUrl!}
                alt="Share card preview"
                className="rounded-2xl shadow-xl"
                style={{ width: 320, height: "auto" }}
              />
            )}
          </div>

          {/* Caption preview */}
          <div className="mx-5 mt-4 bg-muted/50 rounded-xl px-4 py-3">
            <p className="text-xs text-muted-foreground font-semibold mb-1 uppercase tracking-wide">Caption</p>
            <p className="text-sm text-foreground leading-relaxed whitespace-pre-line">{caption}</p>
          </div>

          {/* Action buttons */}
          <div className="px-5 py-5 flex flex-col gap-3" style={{ paddingBottom: "calc(20px + env(safe-area-inset-bottom, 0px))" }}>
            <Button className="w-full gap-2" size="lg" onClick={handleShare} disabled={!blob}>
              <Share2 size={18} />
              Share to Instagram / WhatsApp
            </Button>

            <div className="flex gap-3">
              <button
                onClick={handleDownload}
                disabled={!imageUrl}
                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border border-border bg-muted/40 text-sm font-bold text-foreground hover:bg-muted transition-colors disabled:opacity-40"
              >
                <Download size={16} />
                Save PNG
              </button>

              <button
                onClick={handleCopyCaption}
                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border border-border bg-muted/40 text-sm font-bold text-foreground hover:bg-muted transition-colors"
              >
                {copied ? <CheckCheck size={16} className="text-primary" /> : <Copy size={16} />}
                {copied ? "Copied!" : "Copy Caption"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Hidden card for rendering — off-screen in DOM */}
      <div
        style={{
          position: "fixed",
          left: -9999,
          top: 0,
          pointerEvents: "none",
          zIndex: -1,
        }}
      >
        <div ref={cardRef}>{children}</div>
      </div>
    </>
  );
}
