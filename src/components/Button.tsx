import React, { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../utils';

type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'outlineDanger'
  | 'outlineWarning'
  | 'danger'
  | 'ghost'
  | 'link'
  | 'icon';

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'rounded border border-edge/60 bg-secondary text-bg hover:bg-accent font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-colors',
  secondary:
    'rounded border border-edge bg-panel text-fg hover:bg-surface font-semibold transition-colors disabled:opacity-50',
  outline:
    'rounded-lg border border-edge text-muted hover:bg-panel font-semibold transition-colors duration-200 ease-in-out',
  outlineDanger:
    'rounded border border-red-500/50 text-red-500 hover:bg-red-500/10 font-semibold transition-colors disabled:opacity-50',
  outlineWarning:
    'rounded border border-amber-500/50 text-amber-500 hover:bg-amber-500/10 font-semibold transition-colors disabled:opacity-50',
  danger:
    'rounded bg-gradient-to-br from-red-500 to-red-700 text-white hover:brightness-110 font-semibold transition-all disabled:opacity-50',
  ghost:
    'rounded border border-edge text-muted hover:bg-panel font-semibold transition-colors duration-200 ease-in-out',
  link: 'text-xs font-semibold uppercase text-primary hover:text-secondary transition-colors bg-transparent border-0 rounded p-0',
  icon: 'rounded border border-edge bg-card hover:bg-panel transition-colors p-2',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
  children: ReactNode;
  className?: string;
  fullWidth?: boolean;
}

const sizeClasses: Record<string, string> = {
  sm: 'inline-flex h-9 items-center justify-center gap-1.5 px-4 text-sm leading-none',
  md: 'inline-flex h-11 items-center justify-center gap-1.5 px-3 text-sm leading-none',
};

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  children,
  className = '',
  fullWidth = false,
  type = 'button',
  disabled,
  ...rest
}) => {
  let finalSizeClass = sizeClasses[size];
  if (variant === 'icon' || variant === 'link') {
    finalSizeClass = '';
  }
  const combined = cn(
    variantClasses[variant],
    variant !== 'icon' && finalSizeClass,
    fullWidth && variant !== 'icon' && 'w-full',
    className
  );

  return (
    <button type={type} className={combined} disabled={disabled} {...rest}>
      {children}
    </button>
  );
};

export default Button;
