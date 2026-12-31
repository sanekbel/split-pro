import { type LucideIcon, Moon, Palette, Smartphone, Sun } from 'lucide-react';
import { useTranslation } from 'next-i18next';
import { useTheme } from 'next-themes';
import { RadioGroup } from 'radix-ui';
import React, { useId, useSyncExternalStore } from 'react';

const THEMES = [
  { value: 'system', icon: Smartphone },
  { value: 'light', icon: Sun },
  { value: 'dark', icon: Moon },
] as const satisfies readonly { value: string; icon: LucideIcon }[];

const subscribe = () => () => {};

export const ThemePicker: React.FC = () => {
  const { t } = useTranslation();
  const { theme, setTheme } = useTheme();
  const labelId = useId();
  // The choice lives in localStorage, so the server cannot know it: select it after hydration.
  const isClient = useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );

  return (
    <div className="flex flex-col gap-3 px-4 py-3">
      <div id={labelId} className="flex items-center gap-4 text-base">
        <Palette className="text-muted-foreground size-5" />
        {t('account.theme.title')}
      </div>
      <RadioGroup.Root
        aria-labelledby={labelId}
        value={isClient ? (theme ?? null) : null}
        onValueChange={setTheme}
        className="bg-muted grid grid-cols-3 rounded-xl p-1"
      >
        {THEMES.map(({ value, icon: Icon }) => (
          <RadioGroup.Item
            key={value}
            value={value}
            className="text-muted-foreground data-[state=checked]:bg-card data-[state=checked]:text-foreground dark:data-[state=checked]:bg-foreground/12 focus-visible:ring-ring flex h-10 min-w-0 items-center justify-center gap-1.5 rounded-[9px] px-1 text-sm font-medium focus-visible:ring-2 focus-visible:outline-hidden data-[state=checked]:shadow-sm"
          >
            <Icon className="size-4 shrink-0" aria-hidden />
            <span className="truncate">{t(`account.theme.${value}`)}</span>
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
    </div>
  );
};
