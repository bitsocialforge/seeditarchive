'use client';

import { CheckIcon } from './Icons';

export function InterfaceChoices({ old, cookieName }: { old: boolean; cookieName: string }) {
  return (
    <fieldset>
      <legend>Interface</legend>
      {(['modern', 'old'] as const).map((mode) => {
        const selected = old === (mode === 'old');
        return (
          <button
            key={mode}
            type="button"
            aria-pressed={selected}
            popoverTarget="archive-settings"
            popoverTargetAction="hide"
            onClick={() => {
              if (selected) return;
              document.cookie = `${cookieName}=${mode}; Path=/; SameSite=Lax; Max-Age=31536000`;
              // Re-render this URL on the server and discard prefetched pages in the previous interface.
              window.location.reload();
            }}
          >
            {mode === 'modern' ? 'Modern' : 'Old school'}
            {selected && <CheckIcon size={16} />}
          </button>
        );
      })}
    </fieldset>
  );
}
