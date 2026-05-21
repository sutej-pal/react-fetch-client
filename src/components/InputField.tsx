import React, { InputHTMLAttributes } from 'react';

export type InputFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> & {
  className?: string;
  /** Tailwind focus ring color (default matches theme primary). */
  ringColorClass?: string;
  /** Monospace font for IDs, URLs, and similar. */
  mono?: boolean;
};

function isNonEmptyOptionalString(value: string | undefined | null): boolean {
  if (value == null) {
    return false;
  }
  return value.length > 0;
}

/**
 * Shared text/number input styling for demo forms (border, focus ring, theme colors).
 * Ensures each control has `id` or `name` for accessibility (auto `id` from useId when both are absent).
 */
export const InputField = React.forwardRef<HTMLInputElement, InputFieldProps>(
  ({ ringColorClass = 'focus:ring-primary', mono = false, className = '', id, name, ...rest }, ref) => {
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

    const pieces: string[] = [
      'rounded-lg border border-edge bg-bg px-3 py-2 text-sm text-fg placeholder-muted focus:outline-none focus:ring-2',
      ringColorClass,
    ];
    if (mono) {
      pieces.push('font-mono');
    }
    const extraClass = className.trim();
    if (extraClass.length > 0) {
      pieces.push(extraClass);
    }
    return (
      <input
        ref={ref}
        id={resolvedId}
        name={name}
        className={pieces.join(' ')}
        {...rest}
      />
    );
  }
);

InputField.displayName = 'InputField';
