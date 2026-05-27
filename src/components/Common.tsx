import React, { ReactNode, useState } from 'react';
import { Button } from './Button';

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
  return (
    <div className="bg-card border border-edge min-h-full min-w-0 max-w-full rounded-md p-4 sm:p-8 w-full">
      <div className="mb-6 min-w-0">
        <h3 className="m-0 text-2xl font-bold text-primary">{title}</h3>
        <div className="mt-2 max-w-2xl text-sm text-secondary">{description}</div>
        {docs && (
          <pre className="custom-scrollbar mt-4 min-w-0 w-full max-w-full overflow-x-auto rounded border border-code-border bg-code-bg p-3 font-mono text-sm text-code-fg sm:max-w-2xl">
            <code className="block min-w-0 whitespace-pre">{docs}</code>
          </pre>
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
      <span className="text-sm font-medium text-secondary">{label}</span>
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
