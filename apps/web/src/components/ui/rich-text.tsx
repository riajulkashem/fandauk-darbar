import { cn } from '@/lib/utils';

/**
 * Renders a CMS rich-text body. HTML bodies are the sanitized subset
 * written by the TipTap editor and bleach-cleaned server-side
 * (apps/content/serializers.py); legacy plain-text bodies render as
 * paragraphs so old content keeps its shape.
 */
export function RichText({
  html,
  className,
}: {
  html: string | null | undefined;
  className?: string;
}) {
  if (!html?.trim()) return null;
  if (!/<[a-z][\s\S]*>/i.test(html)) {
    return (
      <div className={cn('rich-text', className)}>
        {html.split(/\n\n+/).map((para, i) => (
          <p key={i}>
            {para.split('\n').map((line, j) => (
              <span key={j}>
                {j > 0 ? <br /> : null}
                {line}
              </span>
            ))}
          </p>
        ))}
      </div>
    );
  }
  return (
    <div
      className={cn('rich-text', className)}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
