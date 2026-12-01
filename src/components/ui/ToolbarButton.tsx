import type { ButtonHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router-dom';

/** Botão da barra superior do protótipo: secundário, com 40px de altura. */
const TOOLBAR_CLASSES = `flex h-10 shrink-0 items-center rounded-16 border-[3px] border-ink
  bg-surface px-6 font-heading text-lg font-bold text-ink shadow-[0px_4px_0px_0px_#1f2945]
  disabled:cursor-not-allowed disabled:opacity-60`;

export function ToolbarButton({
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button type="button" className={`${TOOLBAR_CLASSES} ${className}`} {...props} />;
}

/** Link com a aparência do botão da barra, para trocar de página. */
export function ToolbarLink({ className = '', ...props }: LinkProps) {
  return <Link className={`${TOOLBAR_CLASSES} ${className}`} {...props} />;
}
