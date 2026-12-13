import Link from 'next/link';
import { cn } from '@/lib/utils';

interface ToolLinkCardProps {
  title: string;
  description: string;
  href: string;
  tint: 'mint' | 'marigold';
}

/** One Islamic-tool tile (tools hub + home row share this — DRY). */
export function ToolLinkCard({ title, description, href, tint }: ToolLinkCardProps) {
  return (
    <Link
      href={href}
      className={cn(
        'block h-full rounded-[20px] border border-sand p-5 transition-transform hover:-translate-y-0.5',
        tint === 'mint' ? 'bg-mint-soft/70' : 'bg-marigold-soft/80',
      )}
    >
      <span className="font-display text-lg font-semibold text-primary">
        {title}
      </span>
      <span className="mt-1 block text-text/65">{description}</span>
    </Link>
  );
}
