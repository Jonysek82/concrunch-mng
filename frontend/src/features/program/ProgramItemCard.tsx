import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { MapPin } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Avatar } from '@/components/ui/Avatar';
import type { ProgramItem } from '@/types';
import { CancelledBadge, EventTypeLabel } from './EventTypeLabel';

export function ProgramItemCard({ item }: { item: ProgramItem }) {
  return (
    <li className="grid grid-cols-[3rem_1rem_1fr] gap-x-2">
      <time className={clsx('pt-4 text-sm text-muted', item.cancelled && 'line-through')}>{item.startTime}</time>

      {/* časová osa: tečka + svislá čára */}
      <div className="relative">
        <span className="absolute left-1/2 top-5 size-2.5 -translate-x-1/2 rounded-full bg-border" />
        <span className="absolute bottom-0 left-1/2 top-5 w-px -translate-x-1/2 bg-border" />
      </div>

      <Link to={`/program/${item.id}`} className="mb-4 block rounded-2xl">
        <Card className="transition-colors hover:border-accent">
          <div className="flex items-center gap-2">
            <EventTypeLabel type={item.type} />
            {item.cancelled && <CancelledBadge />}
          </div>
          <h3 className={clsx('mt-1 font-bold', item.cancelled && 'text-muted line-through')}>
            {item.title}
          </h3>
          {item.cancelled && item.cancellationReason && (
            <p className="mt-1 text-sm text-red-400">Důvod zrušení: {item.cancellationReason}</p>
          )}
          <p className="mt-1 flex items-center gap-1.5 text-sm text-muted">
            <MapPin size={14} />
            {item.venueName}
          </p>
          <p className="mt-1 text-sm text-muted">{item.performersLabel}</p>
          {item.performers.length > 0 && (
            <div className="mt-3 flex gap-2">
              {item.performers.map((p) => (
                <Avatar key={p.id} name={p.name} src={p.avatarUrl} />
              ))}
            </div>
          )}
        </Card>
      </Link>
    </li>
  );
}
