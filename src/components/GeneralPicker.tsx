import { Check } from 'lucide-react';
import React, { useCallback } from 'react';
import { AppDrawer } from '~/components/ui/drawer';
import { cn } from '~/lib/utils';
import {
  Command,
  CommandEmpty,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from './ui/command';

export const GeneralPicker: React.FC<{
  className?: string;
  trigger: React.ReactNode;
  onSelect: (value: string) => void;
  items: any[];
  /** How many leading items stand apart from the rest of the list. */
  pinnedCount?: number;
  extractValue: (item: any) => string;
  extractKey: (item: any) => string;
  extractKeywords?: (item: any) => string[];
  selected: (item: any) => boolean;
  render: (item: any) => React.ReactNode;
  placeholderText: string;
  noOptionsText: string;
  title: string;
}> = ({
  className,
  trigger,
  onSelect,
  items,
  pinnedCount = 0,
  extractValue,
  extractKey,
  extractKeywords,
  render,
  placeholderText,
  noOptionsText,
  title,
  selected,
}) => {
  const [open, setOpen] = React.useState(false);

  const onSelectAndClose: typeof onSelect = useCallback(
    (value) => {
      setOpen(false);
      onSelect(value);
    },
    [onSelect],
  );

  return (
    <AppDrawer
      trigger={trigger}
      title={title}
      open={open}
      onOpenChange={setOpen}
      className={cn('h-[70vh]', className)}
      shouldCloseOnAction
    >
      <Command className="h-[52vh] bg-transparent">
        <CommandInput className="text-base" placeholder={placeholderText} />
        <CommandList>
          <CommandEmpty>{noOptionsText}</CommandEmpty>
          {items.map((item, index) => (
            <React.Fragment key={extractKey(item)}>
              {0 < index && index === pinnedCount ? <CommandSeparator className="my-2" /> : null}
              <CommandItem
                value={extractValue(item)}
                keywords={extractKeywords ? extractKeywords(item) : []}
                onSelect={onSelectAndClose}
                className="flex cursor-pointer items-center"
              >
                <Check
                  className={cn(
                    'text-primary mr-1 size-4',
                    selected(item) ? 'opacity-100' : 'opacity-0',
                  )}
                />
                <div className="flex gap-2">{render(item)}</div>
              </CommandItem>
            </React.Fragment>
          ))}
        </CommandList>
      </Command>
    </AppDrawer>
  );
};
