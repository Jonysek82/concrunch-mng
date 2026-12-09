import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { getFestivalConfig, getProgram } from '@/api/events';
import { FormMessage } from '@/components/ui/FormField';
import { PageTitle } from '@/components/ui/PageTitle';
import { PillTabs } from '@/components/ui/PillTabs';
import { TagFilter } from '@/components/ui/TagFilter';
import { filterByTags, uniqueTags } from '@/lib/tags';
import { EmptyDayInfo } from './EmptyDayInfo';
import { ProgramItemCard } from './ProgramItemCard';
import { defaultDayId, getFestivalDays, toProgramItem } from './mapEvent';

export function ProgramPage() {
  const program = useQuery({ queryKey: ['events'], queryFn: getProgram });
  const festivalConfig = useQuery({ queryKey: ['festival-config'], queryFn: getFestivalConfig });
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const [selectedTags, setSelectedTags] = useState<string[]>([]);

  const events = useMemo(() => program.data ?? [], [program.data]);
  const tagOptions = useMemo(() => uniqueTags(events), [events]);
  const items = useMemo(
    () => filterByTags(events, selectedTags).map(toProgramItem),
    [events, selectedTags],
  );

  const days = useMemo(() => getFestivalDays(items, festivalConfig.data), [items, festivalConfig.data]);
  const dayId = days.some((d) => d.id === selectedDay) ? selectedDay! : defaultDayId(days);
  const dayItems = items.filter((i) => i.dayId === dayId);

  return (
    <>
      <PageTitle>Program</PageTitle>

      {program.isLoading && (
        <p role="status" className="mt-5 text-center text-muted">
          Načítání programu...
        </p>
      )}

      {program.isError && (
        <FormMessage kind="error">
          Program se nepodařilo načíst. {program.error.message}
        </FormMessage>
      )}
      {festivalConfig.isError && (
        <FormMessage kind="error">
          Termín festivalu se nepodařilo načíst. {festivalConfig.error.message}
        </FormMessage>
      )}

      {program.isSuccess && events.length === 0 && (
        <EmptyDayInfo>Program festivalu zatím nebyl zveřejněn</EmptyDayInfo>
      )}

      {program.isSuccess && events.length > 0 && dayId && (
        <>
          <PillTabs items={days} value={dayId} onChange={setSelectedDay} />
          <div className="mt-3">
            <TagFilter tags={tagOptions} value={selectedTags} onChange={setSelectedTags} />
          </div>
          {dayItems.length === 0 ? (
            selectedTags.length > 0 ? (
              <EmptyDayInfo>Pro tento den není žádná akce odpovídající filtru</EmptyDayInfo>
            ) : (
              <EmptyDayInfo />
            )
          ) : (
            <ol className="mt-5">
              {dayItems.map((item) => (
                <ProgramItemCard key={item.id} item={item} />
              ))}
            </ol>
          )}
        </>
      )}
    </>
  );
}
