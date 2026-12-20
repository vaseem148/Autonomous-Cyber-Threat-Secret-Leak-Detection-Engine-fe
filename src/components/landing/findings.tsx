'use client';

import { ChevronDownIcon } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId } from 'react';
import { useFactItems } from '@/components/credential/fact-items';
import { Facts } from '@/components/facts';
import { Reasons } from '@/components/reasons';
import { Redacted } from '@/components/redacted';
import { Stamp } from '@/components/stamp';
import type { Finding } from '@/lib/api/types';
import { useText } from '@/lib/text';
import { useFormat } from '@/lib/use-format';
import { cn } from '@/lib/utils';
import { Chip } from './chip';

const STAMPS = { leak: 'alarm', review: 'ink', ignored: 'safe' } as const;

function Found({
  finding,
  number,
  open,
  onToggle,
}: {
  finding: Finding;
  number: number;
  open: boolean;
  onToggle: () => void;
}) {
  const t = useTranslations('landing.scan');
  const t2 = useText();
  const format = useFormat();
  const toItems = useFactItems();
  const id = useId();
  return (
    <li data-finding={finding.verdict}>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={onToggle}
          className="flex w-full cursor-pointer items-start gap-3 px-4 py-3 text-start -outline-offset-2 transition-colors hover:bg-muted sm:px-5"
        >
          <Chip
            number={number}
            tone={finding.verdict}
            chosen={open}
            className="mt-0.5 size-4.5 text-2xs"
          />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold">{t2(finding.name)}</span>
            <Redacted mask={finding.mask} className="mt-0.5 text-xs" />
          </span>
          <span className="flex flex-col items-end gap-1">
            <Stamp tone={STAMPS[finding.verdict]}>{t(finding.verdict)}</Stamp>
            <span className="text-xs font-semibold tabular">
              <span className="sr-only">{t('probability')}: </span>
              {format.probability(finding.probability)}
            </span>
          </span>
          <ChevronDownIcon
            className={cn(
              'mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform',
              open && 'rotate-180',
            )}
            aria-hidden
          />
        </button>
      </h3>
      <div id={id} hidden={!open} className="space-y-4 px-4 pt-1 pb-5 sm:px-5">
        {finding.layers.length ? (
          <p className="flex flex-wrap items-center gap-1.5 text-sm">
            <span className="text-muted-foreground">{t('layers')}</span>
            {finding.layers.map((layer, index) => (
              <Stamp key={index}>{t2(layer)}</Stamp>
            ))}
          </p>
        ) : null}
        <Reasons items={finding.reasons} label={t('reasons')} />
        {finding.facts.length ? <Facts items={toItems(finding.facts)} /> : null}
      </div>
    </li>
  );
}

/** What was found, in the order of the text. One of them shows its reasons. */
export function Findings({
  findings,
  open,
  onOpen,
}: {
  findings: readonly Finding[];
  open: number | null;
  onOpen: (index: number | null) => void;
}) {
  return (
    <ol className="divide-y">
      {findings.map((finding, index) => (
        <Found
          key={index}
          finding={finding}
          number={index + 1}
          open={open === index}
          onToggle={() => onOpen(open === index ? null : index)}
        />
      ))}
    </ol>
  );
}
