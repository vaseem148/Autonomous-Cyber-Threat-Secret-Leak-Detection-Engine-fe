const trimmed = (value: string) => value.replace(/\/+$/, '');

export const SITE_URL = trimmed(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3009');
export const WS_URL = trimmed(process.env.NEXT_PUBLIC_WS_URL ?? 'ws://127.0.0.1:4009');

export const DEMO_PASSWORD = 'Demo@123';
export const DEMO_ACCOUNTS = [
  { key: 'owner', email: 'owner@kashif.demo' },
  { key: 'analyst', email: 'analyst@kashif.demo' },
  { key: 'viewer', email: 'viewer@kashif.demo' },
] as const;
