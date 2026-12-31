import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import path from 'path';

export function AuditMarkdown({ markdown }: { markdown: string }) {
  return (
    <div className="audit-markdown">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          table: ({ children }) => <div className="audit-table-scroll"><table>{children}</table></div>,
          a: ({ href, children }) => {
            if (!href) return <span>{children}</span>;
            if (/^https?:\/\//i.test(href)) {
              return <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>;
            }
            if (href.startsWith('#')) return <a href={href}>{children}</a>;
            const filename = path.posix.basename(href.split('#')[0]);
            if (/^(?:\d+-[\w-]+|README)\.md$/i.test(filename)) {
              return <a href={`#report-${filename.replace(/\.md$/i, '').toLowerCase()}`}>{children}</a>;
            }
            // Repository paths are shown as references, since source files are
            // not public web routes.
            return <span className="audit-source-ref" title={href}>{children}</span>;
          },
        }}
      >
        {markdown}
      </ReactMarkdown>
    </div>
  );
}
