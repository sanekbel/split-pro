import BoringAvatar from 'boring-avatars';
import { Avatar as AvatarPrimitive } from 'radix-ui';
import * as React from 'react';
import { useTranslation } from 'next-i18next';

import { cn } from '~/lib/utils';
import { toImageSrc } from '~/utils/imageSrc';
import { displayName } from '~/utils/strings';

const Avatar = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Root>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Root
    ref={ref}
    className={cn('relative flex h-10 w-10 shrink-0 overflow-hidden rounded-full', className)}
    {...props}
  />
));
Avatar.displayName = AvatarPrimitive.Root.displayName;

const AvatarImage = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Image>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Image>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Image
    ref={ref}
    className={cn('aspect-square h-full w-full', className)}
    {...props}
  />
));
AvatarImage.displayName = AvatarPrimitive.Image.displayName;

const AvatarFallback = React.forwardRef<
  React.ElementRef<typeof AvatarPrimitive.Fallback>,
  React.ComponentPropsWithoutRef<typeof AvatarPrimitive.Fallback>
>(({ className, ...props }, ref) => (
  <AvatarPrimitive.Fallback
    ref={ref}
    className={cn(
      'bg-muted flex h-full w-full items-center justify-center rounded-full',
      className,
    )}
    {...props}
  />
));
AvatarFallback.displayName = AvatarPrimitive.Fallback.displayName;

/** Shades of the accent, so that the money colours stand out. */
const AVATAR_COLORS = ['#5B90F5', '#A9C8FF', '#3D7BF0', '#C9DCFF', '#7FAAFB'];

const EntityAvatar: React.FC<{
  entity?: {
    id?: number;
    name?: string | null;
    image?: string | null;
    email?: string | null;
    deletedAt?: Date | null;
  } | null;
  size?: number;
  /** Groups are lettered squares, so they never look like one more person. */
  kind?: 'person' | 'group';
}> = ({ entity, size, kind = 'person' }) => {
  const { t } = useTranslation();
  const name = displayName(t, entity);
  const avatarSeed =
    entity?.deletedAt && undefined !== entity.id ? `deleted-user-${entity.id}` : name;
  const avatarSize = React.useMemo(
    () => ({
      width: size ?? 40,
      height: size ?? 40,
    }),
    [size],
  );

  if ('group' === kind && !entity?.image) {
    return (
      <span
        role="img"
        aria-label={name}
        className="tile flex shrink-0 items-center justify-center rounded-[30%] font-semibold"
        style={{
          ...avatarSize,
          fontSize: avatarSize.width * 0.45,
        }}
      >
        {Array.from(name.trim())[0]?.toUpperCase()}
      </span>
    );
  }

  return (
    <Avatar style={avatarSize} className={'group' === kind ? 'rounded-[30%]' : undefined}>
      <AvatarImage src={entity?.image ? toImageSrc(entity.image) : undefined} alt={name} />
      <AvatarFallback>
        <BoringAvatar
          size={size}
          name={avatarSeed}
          aria-label={name}
          variant="beam"
          colors={AVATAR_COLORS}
        />
      </AvatarFallback>
    </Avatar>
  );
};

export { Avatar, AvatarImage, AvatarFallback, AVATAR_COLORS, EntityAvatar };
