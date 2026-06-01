import React, { SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../utils';

export type SelectFieldProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'className'> & {
  className?: string;
  /** Tailwind focus ring color (default matches theme primary). */
  ringColorClass?: string;
};

function isNonEmptyOptionalString(value: string | undefined | null): boolean {
  if (value == null) {
    return false;
  }
  return value.length > 0;
}

/**
 * Native select with consistent styling and inset chevron (avoids flush browser arrow).
 */
export const SelectField = React.forwardRef<HTMLSelectElement, SelectFieldProps>(
  (
    { ringColorClass = 'focus:ring-primary', className = '', id, name, children, ...rest },
    ref
  ) => {
    const autoId = React.useId();
    const hasId = isNonEmptyOptionalString(id);
    const hasName = isNonEmptyOptionalString(name);
    let resolvedId: string | undefined;
    if (hasId) {
      resolvedId = id;
    } else if (!hasName) {
      resolvedId = autoId;
    } else {
      resolvedId = undefined;
    }

    return (
      <div className={cn('relative w-full', className)}>
        <select
          ref={ref}
          id={resolvedId}
          name={name}
          className={cn(
            'w-full appearance-none rounded-lg border border-edge bg-bg py-2 pl-3 pr-10 text-sm text-fg focus:outline-none focus:ring-2',
            ringColorClass
          )}
          {...rest}
        >
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          aria-hidden
        />
      </div>
    );
  }
);

SelectField.displayName = 'SelectField';
