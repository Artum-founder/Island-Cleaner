import type { ChangeEvent } from "react";
import { Camera, UploadCloud } from "lucide-react";

export function PhotoField({ preview, uploading, hint, onFile }: {
  preview: string; uploading: boolean; hint: string; onFile: (file: File) => void;
}) {
  const change = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // lets the same photo be picked again after a failed upload
    if (file) onFile(file);
  };
  return (
    <div className="relative w-full h-56 md:h-64 border-4 border-dashed border-border rounded-3xl overflow-hidden bg-muted/40 flex items-center justify-center focus-within:border-primary">
      {preview ? (
        <>
          <img src={preview} alt="Your photo" className="w-full h-full object-cover" />
          <span className="absolute bottom-3 right-3 bg-foreground/80 text-white text-sm font-bold px-3.5 py-2 rounded-full flex items-center gap-2">
            {uploading ? <><UploadCloud size={16} className="animate-pulse" /> Uploading</> : <><Camera size={16} /> Retake</>}
          </span>
        </>
      ) : (
        <div className="text-center p-6 flex flex-col items-center">
          <span className="w-16 h-16 rounded-full bg-primary text-white flex items-center justify-center mb-3"><Camera size={30} /></span>
          <span className="font-bold text-lg">Take a photo</span>
          <span className="text-sm text-muted-foreground mt-0.5">{hint}</span>
        </div>
      )}
      <input type="file" accept="image/*" capture="environment" aria-label="Take a photo" data-testid="input-photo" onChange={change} disabled={uploading} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
    </div>
  );
}
