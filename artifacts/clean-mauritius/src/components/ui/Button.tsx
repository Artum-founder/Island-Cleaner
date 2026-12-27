import React, { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import { Loader2 } from 'lucide-react';

type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'outline' | 'ghost' | 'destructive';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
}

/** Same look as <Button>, for links (never nest a button inside an anchor). */
export function buttonClass(variant: ButtonVariant = 'primary', size: ButtonSize = 'md', className?: string) {
  const baseStyles = "inline-flex items-center justify-center font-bold transition-all duration-300 ease-out active:scale-95 disabled:opacity-50 disabled:pointer-events-none disabled:active:scale-100 outline-none focus-visible:ring-4";
  
  const variants = {
    primary: "bg-gradient-to-b from-primary to-primary/90 text-primary-foreground shadow-[0_8px_20px_-6px_rgba(34,197,94,0.5)] hover:shadow-[0_12px_24px_-6px_rgba(34,197,94,0.6)] hover:-translate-y-0.5 border-b-4 border-primary/40 focus-visible:ring-primary/30",
    secondary: "bg-gradient-to-b from-secondary to-secondary/90 text-secondary-foreground shadow-[0_8px_20px_-6px_rgba(14,165,233,0.5)] hover:shadow-[0_12px_24px_-6px_rgba(14,165,233,0.6)] hover:-translate-y-0.5 border-b-4 border-secondary/40 focus-visible:ring-secondary/30",
    accent: "bg-gradient-to-b from-accent to-accent/90 text-accent-foreground shadow-[0_8px_20px_-6px_rgba(245,158,11,0.5)] hover:shadow-[0_12px_24px_-6px_rgba(245,158,11,0.6)] hover:-translate-y-0.5 border-b-4 border-accent/40 focus-visible:ring-accent/30",
    destructive: "bg-gradient-to-b from-destructive to-destructive/90 text-destructive-foreground shadow-[0_8px_20px_-6px_rgba(239,68,68,0.5)] hover:shadow-[0_12px_24px_-6px_rgba(239,68,68,0.6)] hover:-translate-y-0.5 border-b-4 border-destructive/40 focus-visible:ring-destructive/30",
    outline: "border-2 border-border bg-card/50 backdrop-blur-sm hover:bg-card hover:border-primary/50 text-foreground hover:-translate-y-0.5 focus-visible:ring-primary/20",
    ghost: "hover:bg-primary/10 text-foreground hover:text-primary focus-visible:ring-primary/20"
  };

  const sizes = {
    sm: "px-4 min-h-11 py-2 text-sm rounded-xl",
    md: "px-6 py-3.5 text-base rounded-2xl",
    lg: "px-6 py-4 text-lg rounded-2xl",
    icon: "p-3 rounded-2xl"
  };

  return cn(baseStyles, variants[variant], sizes[size], className);
}

export function Button({ variant, size, isLoading = false, className, children, disabled, ...props }: ButtonProps) {
  return (
    <button 
      className={buttonClass(variant, size, className)}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading && <Loader2 className="w-5 h-5 mr-2 animate-spin" />}
      {children}
    </button>
  );
}
