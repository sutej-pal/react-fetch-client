import { CodeBlock } from '../CodeBlock';
import { UPLOAD_USAGE_SNIPPET } from './uploadExplanationContent';

export function UploadExplanation() {
  return (
    <div className="space-y-3">
      <p className="m-0 text-sm text-muted">
        Upload files with axios-style{' '}
        <code className="text-primary/90">onUploadProgress</code> (XHR under the hood). <br></br>Wire an{' '}
        <code className="text-primary/90">AbortController</code> per file for cancel, and raise{' '}
        <code className="text-primary/90">timeout</code> for large payloads — the default 30s is
        often too short.
      </p>
      <CodeBlock
        className="custom-scrollbar min-w-0 w-full max-w-full"
        fontSize="0.75rem"
        wrapLongLines
      >
        {UPLOAD_USAGE_SNIPPET}
      </CodeBlock>
    </div>
  );
}
