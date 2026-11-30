import type { ButtonHTMLAttributes } from 'react';

/** Botão da barra superior do protótipo: secundário, com 40px de altura. */
export function ToolbarButton({
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type="button"
      className={`h-10 shrink-0 rounded-16 border-[3px] border-ink bg-surface px-6 font-heading
        text-lg font-bold text-ink shadow-[0px_4px_0px_0px_#1f2945]
        disabled:cursor-not-allowed disabled:opacity-60 ${className}`}
      {...props}
    />
  );
}
