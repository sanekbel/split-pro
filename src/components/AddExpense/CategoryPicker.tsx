import { CATEGORIES } from '~/lib/category';
import { useMemo } from 'react';

import { cn } from '~/lib/utils';
import { useTranslation } from 'next-i18next';

import { Button } from '../ui/button';
import { CategoryTile } from '../ui/categoryIcons';
import { AppDrawer, AppDrawerClose } from '../ui/drawer';

export const CategoryPicker: React.FC<{
  category: string;
  onCategoryPick: (category: string) => void;
}> = ({ category, onCategoryPick }) => {
  const { t } = useTranslation('categories');

  const trigger = useMemo(
    () => (
      <div className="shrink-0 cursor-pointer">
        <CategoryTile category={category} className="size-13 rounded-xl" iconClassName="size-6" />
      </div>
    ),
    [category],
  );

  return (
    <AppDrawer trigger={trigger} title={t('title')} className="h-[70vh]" shouldCloseOnAction>
      {Object.entries(CATEGORIES).map(([categoryName, categoryItems]) => (
        <div key={categoryName} className="mb-6">
          <h3 className="text-muted-foreground mb-3 text-sm font-medium">
            {t(`categories_list.${categoryName}.name`)}
          </h3>
          <div className="grid grid-cols-4 gap-x-1 gap-y-3">
            {categoryItems.map((key: string) => (
              <AppDrawerClose key={key} asChild>
                <Button
                  variant="ghost"
                  className="flex h-auto min-w-0 flex-col items-center justify-start gap-1.5 px-0 py-1 text-center"
                  onClick={() => onCategoryPick('other' === key ? categoryName : key)}
                >
                  <CategoryTile
                    category={key === 'other' ? categoryName : key}
                    iconClassName="size-6"
                    className={cn(
                      'size-13 rounded-2xl',
                      category === (key === 'other' ? categoryName : key) && 'ring-primary ring-2',
                    )}
                  />
                  <span className="line-clamp-2 w-full text-[10px] leading-tight text-wrap break-words min-[360px]:text-[11px]">
                    {t(`categories_list.${categoryName}.items.${key}`, { ns: 'categories' })}
                  </span>
                </Button>
              </AppDrawerClose>
            ))}
          </div>
        </div>
      ))}
    </AppDrawer>
  );
};
