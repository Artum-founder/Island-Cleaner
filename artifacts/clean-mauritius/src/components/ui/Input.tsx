import React, { InputHTMLAttributes, TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input 
      className={cn(
        "w-full px-5 py-4 rounded-2xl bg-white/70 dark:bg-black/50 border-2 border-border focus:border-primary focus:ring-4 focus:ring-primary/15 transition-all outline-none text-foreground font-medium shadow-sm placeholder:text-muted-foreground/70",
        className
      )} 
      {...props} 
    />
  );
}

export function Textarea({ className, ...props }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea 
      className={cn(
        "w-full px-5 py-4 rounded-2xl bg-white/70 dark:bg-black/50 border-2 border-border focus:border-primary focus:ring-4 focus:ring-primary/15 transition-all outline-none text-foreground font-medium shadow-sm resize-none placeholder:text-muted-foreground/70",
        className
      )} 
      {...props} 
    />
  );
}

export function Label({ className, children, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return (
    <label className={cn("block text-sm font-bold text-foreground/80 mb-2 ml-1", className)} {...props}>
      {children}
    </label>
  );
}
