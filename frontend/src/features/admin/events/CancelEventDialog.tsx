import { useEffect, useRef, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { cancelEvent } from '@/api/events';
import { buttonClass, FormMessage, inputClass } from '@/components/ui/FormField';

const MAX_REASON = 500;

interface Props {
  eventId: string;
  eventTitle: string;
  onClose: () => void;
  /** Zavolá se po úspěšném zrušení (po invalidaci dat). */
  onCancelled?: () => void;
}

/** US5 Zrušení akce – potvrzení s nepovinným důvodem, který uvidí návštěvníci. */
export function CancelEventDialog({ eventId, eventTitle, onClose, onCancelled }: Props) {
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    textareaRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const mutation = useMutation({
    mutationFn: () => cancelEvent(eventId, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['events-admin'] });
      queryClient.invalidateQueries({ queryKey: ['events'] });
      onCancelled?.();
      onClose();
    },
    onError: () => {
      // 409 (např. akci mezitím zrušil někdo jiný) – načteme aktuální stav, ať seznam sedí.
      queryClient.invalidateQueries({ queryKey: ['events-admin'] });
    },
  });

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={(e) => e.target === e.currentTarget && !mutation.isPending && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-event-title"
        className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-xl"
      >
        <h2 id="cancel-event-title" className="text-lg font-bold">
          Zrušit akci „{eventTitle}“?
        </h2>
        <p className="mt-2 text-sm text-muted">
          Akce zůstane v programu označená jako zrušená a návštěvníci uvidí důvod zrušení. Zrušenou
          akci už nepůjde upravovat ani znovu zveřejnit.
        </p>
        <label className="mt-4 block text-sm">
          <span className="mb-1 block font-medium">Důvod zrušení (nepovinné)</span>
          <textarea
            ref={textareaRef}
            rows={3}
            maxLength={MAX_REASON}
            className={inputClass}
            value={reason}
            disabled={mutation.isPending}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Např. nemoc účinkujícího"
          />
          <span className="mt-1 block text-right text-xs text-muted">
            {reason.length}/{MAX_REASON}
          </span>
        </label>
        {mutation.error && (
          <div className="mt-3">
            <FormMessage kind="error">{mutation.error.message}</FormMessage>
          </div>
        )}
        <div className="mt-4 flex justify-end gap-3">
          <button
            type="button"
            className="rounded-lg border border-border px-4 py-2 text-sm hover:bg-border/40 disabled:opacity-50"
            disabled={mutation.isPending}
            onClick={onClose}
          >
            Zpět
          </button>
          <button
            type="button"
            className={`${buttonClass} !bg-red-500 !text-white`}
            disabled={mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? 'Ruším...' : 'Zrušit akci'}
          </button>
        </div>
      </div>
    </div>
  );
}
