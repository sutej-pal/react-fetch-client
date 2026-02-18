import React, { ReactNode, useState } from "react";
import { CircleDashed } from "lucide-react";

export type FeatureStatus =
  | "loading"
  | "success"
  | "error"
  | "cache"
  | "offline"
  | null;

interface FeatureCardProps {
  title: string;
  description: string;
  docs?: string;
  children: ReactNode;
  status?: FeatureStatus;
  responseTime?: number | null;
}

export const FeatureCard: React.FC<FeatureCardProps> = ({
  title,
  description,
  docs,
  children,
  status,
  responseTime,
}) => {
  const isLoading = status === "loading";
  return (
    <div className="bg-white min-h-full p-8 rounded-2xl w-full">
      <div className="flex flex-wrap justify-between items-start gap-4 mb-6">
        <div>
          <h3 className="m-0 text-2xl font-bold text-primary">{title}</h3>
          <p className="mt-2 text-muted text-sm max-w-2xl">{description}</p>
          {docs && (
            <p className="mt-2 text-muted/80 text-xs max-w-2xl border-l-2 border-primary/40 pl-3">
              {docs}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          {responseTime != null && (
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-panel text-muted">
              {responseTime}ms
            </span>
          )}
          {status === "loading" && (
            <>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-primary text-white">
                Loading
              </span>
              <CircleDashed className="animate-spin [animation-duration:1.5s] w-4 h-4 text-primary" />
            </>
          )}
          {status === "success" && (
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500 text-white">
              Success
            </span>
          )}
          {status === "error" && (
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-red-500 text-white">
              Error
            </span>
          )}
          {status === "cache" && (
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/80 text-white">
              Cached
            </span>
          )}
          {status === "offline" && (
            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-amber-500 text-white">
              Offline
            </span>
          )}
        </div>
      </div>
      {children}
    </div>
  );
};

interface DataItemProps {
  label: string;
  value: ReactNode;
  icon?: string;
}

export const DataItem: React.FC<DataItemProps> = ({ label, value, icon }) => (
  <div className="flex items-center justify-between py-2 border-b border-edge last:border-0">
    <div className="flex items-center gap-2">
      {icon && <span className="opacity-70">{icon}</span>}
      <span className="text-sm text-muted font-medium">{label}</span>
    </div>
    <span className="text-sm font-semibold text-fg">{value}</span>
  </div>
);

interface RawResponseProps {
  data: object | string | number | boolean | null;
  title?: string;
  defaultOpen?: boolean;
}

export const RawResponse: React.FC<RawResponseProps> = ({
  data,
  title = "Raw response",
  defaultOpen = false,
}) => {
  const [open, setOpen] = useState(defaultOpen);
  if (data == null) return null;
  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="text-xs font-semibold uppercase text-primary hover:text-secondary transition-colors"
      >
        {open ? "Hide " : "Show "}
        {title}
      </button>
      {open && (
        <pre className="mt-2 p-4 rounded-xl bg-code-bg text-code-fg text-xs border border-code-border overflow-auto max-h-48">
          {JSON.stringify(data, null, 2)}
        </pre>
      )}
    </div>
  );
};
