import type { ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";

/** Bottom sheet on phones, centred dialog on larger screens. */
export function Sheet({
  open, onClose, title, description, children, tall = false,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  tall?: boolean;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={(next) => !next && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[900] bg-foreground/50 backdrop-blur-[2px]" />
        <Dialog.Content
          {...(description ? {} : { "aria-describedby": undefined })}
          className={`fixed inset-x-0 bottom-0 z-[910] flex flex-col bg-card rounded-t-3xl shadow-2xl outline-none animate-slide-up max-h-[88dvh] ${tall ? "h-[88dvh]" : ""} md:inset-x-auto md:left-[calc(50%-240px)] md:bottom-[8vh] md:w-[480px] md:rounded-3xl md:max-h-[84dvh]`}
        >
          <div className="flex items-start gap-3 pl-5 pr-3 pt-4 pb-3 shrink-0">
            <div className="flex-1 min-w-0 pt-1.5">
              <Dialog.Title className="text-xl font-display font-black leading-tight">{title}</Dialog.Title>
              {description && (
                <Dialog.Description className="text-sm text-muted-foreground mt-1">{description}</Dialog.Description>
              )}
            </div>
            <Dialog.Close
              aria-label="Close"
              data-testid="button-close-sheet"
              className="w-11 h-11 rounded-full bg-muted flex items-center justify-center shrink-0"
            >
              <X size={18} />
            </Dialog.Close>
          </div>
          <div
            className="px-5 flex-1 min-h-0 overflow-y-auto overscroll-contain"
            style={{ paddingBottom: "calc(20px + env(safe-area-inset-bottom, 0px))" }}
          >
            {children}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
