import React, { useRef, useState, useEffect, useCallback } from "react";
import { toPng } from "html-to-image";
import { Download, Share2, Copy, X, Loader2, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/Button";

const CAPTION = "Cleaned a spot today. Small step, but it adds up. 🌿\n#CleanMauritius #LeaveItBetter #PickItUp";

interface Props {
  title: string;
  filename?: string;
  onClose: () => void;
  children: React.ReactNode;
}

export function ShareModal({ title, filename = "clean-mauritius", onClose, children }: Props) {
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
      // Wait one frame so images have a chance to load
      await new Promise((r) => setTimeout(r, 120));
      const dataUrl = await toPng(cardRef.current, {
        quality: 1,
        pixelRatio: 2,
        cacheBust: true,
      });
      const res = await fetch(dataUrl);
      const b = await res.blob();
      setBlob(b);
      setImageUrl(dataUrl);
    } catch {
      setError(true);
    } finally {
      setGenerating(false);
    }
  }, []);

  useEffect(() => {
    // Small delay to ensure card images have started loading
    const t = setTimeout(generate, 300);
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
      await navigator.share({
        files: [file],
        title: "Clean Mauritius",
        text: CAPTION,
      });
    } else {
      // Fallback — just download
      handleDownload();
    }
  };

  const handleCopyCaption = async () => {
    await navigator.clipboard.writeText(CAPTION);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-[900] bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Sheet */}
      <div
        className="fixed bottom-0 left-0 right-0 z-[910] bg-card rounded-t-2xl shadow-2xl animate-slide-up overflow-hidden"
        style={{ maxHeight: "92vh" }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-border">
          <h3 className="font-bold text-lg">{title}</h3>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground"
          >
            <X size={16} />
          </button>
        </div>

        <div className="overflow-y-auto">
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
            <p className="text-sm text-foreground leading-relaxed whitespace-pre-line">{CAPTION}</p>
          </div>

          {/* Action buttons */}
          <div className="px-5 py-5 flex flex-col gap-3" style={{ paddingBottom: "calc(20px + env(safe-area-inset-bottom, 0px))" }}>
            {/* Primary: Share */}
            <Button
              className="w-full gap-2"
              size="lg"
              onClick={handleShare}
              disabled={!blob}
            >
              <Share2 size={18} />
              Share to Instagram / WhatsApp
            </Button>

            <div className="flex gap-3">
              {/* Download */}
              <button
                onClick={handleDownload}
                disabled={!imageUrl}
                className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl border border-border bg-muted/40 text-sm font-bold text-foreground hover:bg-muted transition-colors disabled:opacity-40"
              >
                <Download size={16} />
                Save PNG
              </button>

              {/* Copy caption */}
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

      {/* Hidden card for rendering (off-screen but in DOM) */}
      <div
        style={{
          position: "fixed",
          left: -9999,
          top: -9999,
          pointerEvents: "none",
          zIndex: -1,
        }}
      >
        <div ref={cardRef}>
          {children}
        </div>
      </div>
    </>
  );
}
