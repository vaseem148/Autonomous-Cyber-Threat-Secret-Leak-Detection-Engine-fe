'use client';

import { useTranslations } from 'next-intl';
import { PageHeader, QueryView } from '@/components/states';
import { Skeleton } from '@/components/ui/skeleton';
import type { Live } from '@/lib/api/types';
import { useWs } from '@/lib/queries';
import { FirstSteps } from './first-steps';
import { Happening } from './happening';
import { useNews } from './news';
import { Numbers } from './numbers';
import { Waiting } from './waiting';
import { Wall } from './wall';

/** The places of the real page, so that nothing moves when the answer arrives. */
function Loading() {
  return (
    <div className="space-y-4" aria-busy="true">
      <Skeleton className="h-56 md:h-40 xl:h-28" />
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <Skeleton className="h-[60rem]" />
        <Skeleton className="h-96" />
      </div>
    </div>
  );
}

function Board({ live }: { live: Live }) {
  const news = useNews(live);
  return (
    <div className="space-y-4">
      <Numbers live={live} />
      {/* Decisions come first on a small screen. On a wide one the wall stands at the start. */}
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_20rem] xl:grid-rows-[auto_1fr]">
        <Waiting live={live} className="xl:col-start-2" />
        <Wall live={live} news={news} className="xl:col-start-1 xl:row-span-2 xl:row-start-1" />
        <Happening
          live={live}
          happened={news.happened}
          isNews={news.isNews}
          className="xl:col-start-2 xl:row-start-2"
        />
      </div>
    </div>
  );
}

export function LiveView() {
  const t = useTranslations('live');
  const live = useWs<Live>('live', '/live');
  return (
    <>
      <PageHeader title={t('title')} subtitle={t('subtitle')} />
      <QueryView query={live} loading={<Loading />}>
        {(data) =>
          data.credentials.length || data.commits.length ? <Board live={data} /> : <FirstSteps />
        }
      </QueryView>
    </>
  );
}
