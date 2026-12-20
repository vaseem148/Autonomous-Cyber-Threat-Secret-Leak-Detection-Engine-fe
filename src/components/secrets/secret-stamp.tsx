import { useTranslations } from 'next-intl';
import { Stamp, type StampTone } from '@/components/stamp';
import type { SecretRow } from '@/lib/api/types';

const TONES = {
  open: 'alarm',
  review: 'ink',
  rotating: 'ink',
  revoked: 'safe',
  false_alarm: 'quiet',
  ignored: 'quiet',
} as const satisfies Record<string, StampTone>;

/** An open secret is either a leak or one that a person still has to look at. */
export const stateOf = ({ status, verdict }: Pick<SecretRow, 'status' | 'verdict'>) =>
  status === 'open' && verdict === 'review' ? 'review' : status;

export function SecretStamp({ secret }: { secret: Pick<SecretRow, 'status' | 'verdict'> }) {
  const t = useTranslations('secrets.status');
  const state = stateOf(secret);
  return <Stamp tone={TONES[state]}>{t(state)}</Stamp>;
}
