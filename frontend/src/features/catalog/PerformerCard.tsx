import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { TagChip } from '@/components/ui/TagChip';
import { tagsOf } from '@/lib/tags';
import type { ApiPerformer } from '@/types/api';

export function PerformerCard({ performer }: { performer: ApiPerformer }) {
  const tags = tagsOf(performer);
  return (
    <Card className="flex items-center gap-3 !p-3">
      <Avatar name={performer.name} src={performer.imageUrl || undefined} />
      <div className="min-w-0">
        <h3 className="font-bold">{performer.name}</h3>
        <p className="truncate text-sm text-muted">{performer.bio}</p>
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
