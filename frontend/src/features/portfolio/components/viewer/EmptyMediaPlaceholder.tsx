import { Layers } from "lucide-react";

export interface EmptyMediaPlaceholderProps {
  projectTitle: string;
}

export function EmptyMediaPlaceholder({ projectTitle }: EmptyMediaPlaceholderProps) {
  return (
    <div className="relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden rounded-[2px] border border-border-subtle bg-surface-muted/60 p-6 text-center">
      <svg
        aria-hidden="true"
        viewBox="0 0 400 225"
        className="pointer-events-none absolute inset-0 h-full w-full text-crimson opacity-25"
      >
        <line x1="0" y1="32" x2="400" y2="32" stroke="currentColor" strokeWidth="0.6" />
        <line x1="0" y1="193" x2="400" y2="193" stroke="currentColor" strokeWidth="0.6" />
        <line x1="36" y1="0" x2="36" y2="225" stroke="currentColor" strokeWidth="0.6" />
        <line x1="364" y1="0" x2="364" y2="225" stroke="currentColor" strokeWidth="0.6" />
        <circle
          cx="200"
          cy="112"
          r="64"
          fill="none"
          stroke="currentColor"
          strokeDasharray="4 6"
          strokeWidth="0.9"
        />
        <polygon
          points="200,64 248,112 200,160 152,112"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.9"
        />
      </svg>

      <div className="relative z-10 flex flex-col items-center gap-2">
        <div className="flex h-10 w-10 items-center justify-center rounded-[2px] border border-crimson-border bg-crimson-soft text-crimson">
          <Layers className="h-5 w-5" strokeWidth={1.75} />
        </div>
        <p className="font-display text-sm font-semibold tracking-[0.14em] text-ink-primary uppercase">
          {projectTitle}
        </p>
        <p className="font-mono text-[10px] tracking-[0.14em] text-ink-muted uppercase">
          MEDIA // VIDEO O CAPTURAS PENDIENTES
        </p>
      </div>
    </div>
  );
}
