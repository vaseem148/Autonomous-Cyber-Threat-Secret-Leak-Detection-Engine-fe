/** Where a visitor wanted to go before signing in (`?next=`): a path of this site or nothing. */
export function nextPath(search: string): string | null {
  const next = new URLSearchParams(search).get('next');
  // "//host" and "/\host" look like paths, but a browser reads them as other sites.
  return next && next.startsWith('/') && !/^\/[/\\]/.test(next) ? next : null;
}
