"use client";

import { Check, Copy, Mail } from "lucide-react";
import { useState } from "react";

export interface CopyableEmailChipProps {
  email: string;
}

export function CopyableEmailChip({ email }: CopyableEmailChipProps) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="inline-flex items-center gap-2 rounded-[2px] border border-border-subtle bg-surface px-3 py-2 text-xs transition-colors duration-200 hover:border-crimson">
      <a
        href={`mailto:${email}`}
        className="inline-flex items-center gap-2 font-mono text-ink-primary transition-colors hover:text-crimson"
      >
        <Mail className="h-3.5 w-3.5 shrink-0 text-crimson" strokeWidth={1.75} />
        <span className="truncate">{email}</span>
      </a>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={copied ? "Correo copiado" : "Copiar correo"}
        title={copied ? "Copiado" : "Copiar correo"}
        className="ml-0.5 inline-flex h-5 w-5 items-center justify-center rounded-[2px] text-ink-muted transition-colors hover:bg-surface-muted hover:text-crimson cursor-pointer"
      >
        {copied ? (
          <Check className="h-3 w-3 text-crimson" strokeWidth={2} />
        ) : (
          <Copy className="h-3 w-3" strokeWidth={1.75} />
        )}
      </button>
    </div>
  );
}
