import { MapPin } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { TagChip } from '@/components/ui/TagChip';
import { tagsOf } from '@/lib/tags';
import type { ApiMerchant } from '@/types/api';

export function MerchantCard({ merchant }: { merchant: ApiMerchant }) {
  const tags = tagsOf(merchant);
  return (
    <Card className="flex items-center gap-3 !p-3">
      {merchant.imageUrl ? (
        <img src={merchant.imageUrl} alt={merchant.name} className="size-11 shrink-0 rounded-xl object-cover" />
      ) : (
        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-border/50 text-accent">
          <MapPin size={20} />
        </span>
      )}
      <div className="min-w-0">
        <h3 className="font-bold">{merchant.name}</h3>
        <p className="truncate text-sm text-muted">{merchant.description}</p>
        {tags.length > 0 && (
          <ul className="mt-1 flex flex-wrap gap-1">
            {tags.map((t) => (
              <li key={t._id}>
                <TagChip tag={t} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}
