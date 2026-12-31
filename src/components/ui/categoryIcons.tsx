import { SplitType } from '@prisma/client';
import {
  Baby,
  Backpack,
  Banknote,
  Bike,
  Bone,
  Bus,
  Car,
  CarTaxiFront,
  Construction,
  DollarSign,
  DoorOpen,
  FerrisWheel,
  Flame,
  Fuel,
  Gamepad2,
  Gift,
  GlassWater,
  Globe,
  GraduationCap,
  Hammer,
  HandCoins,
  HandIcon,
  Home,
  Hotel,
  type LucideIcon,
  type LucideProps,
  Music,
  Paintbrush,
  Paintbrush2,
  ParkingCircle,
  Phone,
  Pizza,
  Plane,
  Plug,
  Popcorn,
  ReceiptText,
  Shield,
  Shirt,
  ShoppingCart,
  Sofa,
  Sprout,
  Stethoscope,
  TrainFront,
  Trash,
  Trophy,
  Utensils,
  Wine,
  Wrench,
  Zap,
} from 'lucide-react';

import { type CategoryItem, DEFAULT_CATEGORY } from '~/lib/category';
import { categoryHue, tileHue } from '~/lib/tileColor';
import { cn } from '~/lib/utils';

export const CategoryIcons: Record<CategoryItem, LucideIcon> = {
  games: Gamepad2,
  movies: Popcorn,
  music: Music,
  sports: Trophy,
  entertainment: FerrisWheel,
  food: Pizza,
  diningOut: Utensils,
  groceries: ShoppingCart,
  liquor: Wine,
  home: Home,
  electronics: Plug,
  furniture: Sofa,
  supplies: Paintbrush2,
  maintenance: Construction,
  mortgage: HandIcon,
  pets: Bone,
  rent: DoorOpen,
  services: Hammer,
  life: Sprout,
  childcare: Baby,
  clothing: Shirt,
  education: GraduationCap,
  gifts: Gift,
  medical: Stethoscope,
  taxes: ReceiptText,
  travel: Backpack,
  bus: Bus,
  train: TrainFront,
  car: Car,
  fuel: Fuel,
  parking: ParkingCircle,
  plane: Plane,
  taxi: CarTaxiFront,
  utilities: Wrench,
  electricity: Zap,
  gas: Flame,
  internet: Globe,
  phone: Phone,
  water: GlassWater,
  general: Banknote,
  cleaning: Paintbrush,
  trash: Trash,
  insurance: Shield,
  bicycle: Bike,
  hotel: Hotel,
};

export const CurrencyConversionIcon = DollarSign;

export const SettleupIcon = HandCoins;

export const DefaultCategoryIcon = CategoryIcons[DEFAULT_CATEGORY];

export const CategoryIcon: React.FC<{ category?: string; splitType?: SplitType } & LucideProps> = ({
  category = DEFAULT_CATEGORY,
  ...props
}) => {
  const Icon = CategoryIcons[category as CategoryItem] ?? DefaultCategoryIcon;

  return <Icon {...props} />;
};

/** A category icon on a square of its section's colour. */
export const CategoryTile: React.FC<{
  category?: string;
  className?: string;
  iconClassName?: string;
}> = ({ category = DEFAULT_CATEGORY, className, iconClassName }) => {
  const hue = categoryHue(category);

  return (
    <span
      className={cn(
        'flex size-10 shrink-0 items-center justify-center rounded-xl',
        undefined === hue ? 'bg-secondary text-muted-foreground' : 'tile',
        className,
      )}
      style={undefined === hue ? undefined : tileHue(hue)}
    >
      <CategoryIcon
        category={category}
        strokeWidth={1.75}
        className={cn('size-5', iconClassName)}
      />
    </span>
  );
};

/** The same square for entries that are not purchases: settlements and conversions. */
export const TransferTile: React.FC<{ Icon: LucideIcon; className?: string }> = ({
  Icon,
  className,
}) => (
  <span
    className={cn(
      'bg-positive/12 text-positive flex size-10 shrink-0 items-center justify-center rounded-xl',
      className,
    )}
  >
    <Icon strokeWidth={1.75} className="size-5" />
  </span>
);
