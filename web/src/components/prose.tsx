import { cn } from '@/lib/utils';

// `html` is one of our own static files (see lib/content.ts), not user input.
export function Prose({ html, className }: { html: string; className?: string }) {
  return (
    <article
      className={cn(
        'prose prose-neutral dark:prose-invert max-w-none leading-loose',
        'prose-headings:font-bold prose-h1:text-3xl prose-h2:mt-12 prose-h2:text-xl',
        'prose-a:text-foreground prose-a:underline-offset-4',
        'prose-table:text-sm',
        className,
      )}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}
