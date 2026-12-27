import type { ReactNode } from "react";
import { CloudOff, UserPlus, type LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { useAuth } from "@/contexts/AuthContext";
import { setNextPath } from "@/lib/storage";

export function PageBody({ children, wide = false }: { children: ReactNode; wide?: boolean }) {
  return (
    <div className="h-full overflow-y-auto overflow-x-hidden overscroll-contain">
      <div className={`${wide ? "max-w-5xl" : "max-w-2xl"} mx-auto px-4 pt-5 pb-10 md:p-8 w-full`}>{children}</div>
    </div>
  );
}

export function PageTitle({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children?: ReactNode }) {
  return (
    <div className="mb-6">
      <h1 className="text-3xl md:text-4xl font-display font-black flex items-center gap-3">
        <Icon className="text-primary shrink-0" size={30} /> {title}
      </h1>
      {children && <p className="text-muted-foreground mt-2 leading-relaxed">{children}</p>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action }: {
  icon: LucideIcon; title: string; children?: ReactNode; action?: ReactNode;
}) {
  return (
    <Card className="px-6 py-9 text-center">
      <div className="w-16 h-16 rounded-3xl bg-primary/10 text-primary flex items-center justify-center mx-auto mb-4 -rotate-3">
        <Icon size={30} />
      </div>
      <p className="font-display font-extrabold text-xl">{title}</p>
      {children && <div className="text-muted-foreground mt-2 leading-relaxed text-[15px]">{children}</div>}
      {action && <div className="mt-5 flex flex-col gap-2 items-center">{action}</div>}
    </Card>
  );
}

export function ErrorState({ message, onRetry }: { message?: string; onRetry: () => void }) {
  return (
    <EmptyState
      icon={CloudOff}
      title="That did not load"
      action={<Button variant="outline" onClick={onRetry} data-testid="button-retry">Try again</Button>}
    >
      {message ?? "Check your connection and try again."}
    </EmptyState>
  );
}

export function SkeletonList({ rows = 4, height = "h-20" }: { rows?: number; height?: string }) {
  return (
    <div className="space-y-3" role="status" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={`${height} rounded-3xl bg-muted animate-pulse`} />
      ))}
    </div>
  );
}

/** Shown in demo mode wherever a real account is needed. */
export function SignUpPrompt({ title, children, next }: { title: string; children: ReactNode; next?: string }) {
  const { login } = useAuth();
  return (
    <EmptyState
      icon={UserPlus}
      title={title}
      action={
        <Button
          data-testid="button-sign-up"
          onClick={() => {
            if (next) setNextPath(next);
            login();
          }}
        >
          Create free account
        </Button>
      }
    >
      {children}
    </EmptyState>
  );
}
