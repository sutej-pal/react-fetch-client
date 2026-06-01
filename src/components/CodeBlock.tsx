import { Light as SyntaxHighlighter } from 'react-syntax-highlighter';
import typescript from 'react-syntax-highlighter/dist/esm/languages/hljs/typescript';
import tomorrow from 'react-syntax-highlighter/dist/esm/styles/hljs/tomorrow';
import tomorrowNightBright from 'react-syntax-highlighter/dist/esm/styles/hljs/tomorrow-night-bright';
import { useTheme } from '../theme';

SyntaxHighlighter.registerLanguage('typescript', typescript);

export interface CodeBlockProps {
  children: string;
  language?: string;
  className?: string;
  fontSize?: string;
  showLineNumbers?: boolean;
  wrapLongLines?: boolean;
}

export function CodeBlock({
  children,
  language = 'typescript',
  className,
  fontSize = '0.875rem',
  showLineNumbers = false,
  wrapLongLines = false,
}: Readonly<CodeBlockProps>) {
  const { theme } = useTheme();
  let syntaxStyle = tomorrow;
  if (theme === 'dark') {
    syntaxStyle = tomorrowNightBright;
  }

  return (
    <div className={className}>
      <SyntaxHighlighter
        language={language}
        style={syntaxStyle}
        customStyle={{
          margin: 0,
          borderRadius: '0.375rem',
          border: '1px solid var(--theme-code-border)',
          background: 'var(--theme-code-bg)',
          color: 'var(--theme-code-fg)',
          padding: '0.75rem',
          fontSize,
          overflowX: 'auto',
        }}
        codeTagProps={{ className: 'font-mono' }}
        wrapLongLines={wrapLongLines}
        showLineNumbers={showLineNumbers}
      >
        {children}
      </SyntaxHighlighter>
    </div>
  );
}
