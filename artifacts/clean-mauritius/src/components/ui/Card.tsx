import React from 'react';
import { cn } from '@/lib/utils';

export function Card({ children, className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div 
      className={cn(
        "bg-card/90 backdrop-blur-xl rounded-3xl p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)] border border-white/40 dark:border-white/10 relative overflow-hidden", 
        className
      )} 
      {...props}
    >
      {children}
    </div>
  );
}
