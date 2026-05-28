import React, { ReactNode, useEffect, useState } from 'react';
import { Button } from './Button';
import { Check, Copy } from 'lucide-react';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneLight } from 'react-syntax-highlighter/dist/esm/styles/prism';

interface FeatureCardProps {
  title: string;
  description: ReactNode;
  docs?: string;
  children?: ReactNode;
}

export const FeatureCard: React.FC<FeatureCardProps> = ({
  title,
  description,
  docs,
  children,
}) => {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timeoutId = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(timeoutId);
  }, [copied]);

  const handleCopyDocs = async () => {
    if (!docs) return;
    try {
      await navigator.clipboard.writeText(docs);
      setCopied(true);
    } catch {
      // noop: ignore clipboard permission/runtime errors
    }
  };

  return (
    <div className="bg-card border border-edge min-h-full min-w-0 max-w-full rounded-md p-4 sm:p-8 w-full">
      <div className="mb-6 min-w-0">
        <h3 className="m-0 text-2xl font-bold text-primary">{title}</h3>
        <div className="mt-2 max-w-2xl text-sm text-muted">{description}</div>
        {docs && (
          <div className="group relative mt-2 min-w-0 w-full max-w-full sm:max-w-2xl">
            <button
              type="button"
              onClick={handleCopyDocs}
              aria-label="Copy code"
              className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded border border-edge bg-card/95 text-muted opacity-0 transition-opacity hover:text-primary focus-visible:opacity-100 group-hover:opacity-100"
            >
              {(copied && <Check size={16} className="text-primary" />) || <Copy size={16} />}
            </button>
            <SyntaxHighlighter
              language="typescript"
              style={oneLight}
              customStyle={{
                margin: 0,
                borderRadius: '0.375rem',
                border: '1px solid var(--theme-code-border)',
                background: 'var(--theme-code-bg)',
                color: 'var(--theme-code-fg)',
                padding: '0.75rem',
                fontSize: '0.875rem',
                overflowX: 'auto',
              }}
              codeTagProps={{ className: 'font-mono' }}
              wrapLongLines={false}
              showLineNumbers={true}
            >
              {docs}
            </SyntaxHighlighter>
          </div>
        )}
      </div>
      {children}
    </div>
  );
};
interface DataItemProps {
  label: string;
  value: ReactNode;
  icon?: string;
  className?: string;
}

export const DataItem: React.FC<DataItemProps> = ({ label, value, icon, className }) => (
  <div className="grid grid-cols-1 gap-x-4 gap-y-2 py-2 border-b border-edge last:border-0 sm:grid-cols-[minmax(10rem,max-content)_minmax(0,1fr)] sm:items-start sm:gap-y-0">
    <div className="flex min-w-0 items-center gap-2 sm:pt-0.5">
      {icon && <span className="shrink-0 opacity-70">{icon}</span>}
      <span className="text-sm font-medium text-muted">{label}</span>
    </div>
    <div className={`min-w-0 text-sm font-semibold text-fg break-words [overflow-wrap:anywhere] ${className ?? ''}`}>
      {value}
    </div>
  </div>
);

interface RawResponseProps {
  data: object | string | number | boolean | null;
  title?: string;
  defaultOpen?: boolean;
}

export const RawResponse: React.FC<RawResponseProps> = ({
  data,
  title = 'Raw response',
  defaultOpen = false,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  if (data == null) return null;
  return (
    <div className="mt-4">
      <Button variant="link" onClick={() => setOpen(!open)}>
        {open && 'Hide '}
        {!open && 'Show '}
        {title}
      </Button>
      {open && (
        <pre className="custom-scrollbar mt-2 max-h-80 overflow-auto rounded border border-code-border bg-code-bg p-4 font-mono text-sm text-code-fg">
          {JSON.stringify(data, null, 2)}
        </pre>
      )}
    </div>
  );
};
