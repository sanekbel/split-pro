import BoringAvatar from 'boring-avatars';
import { Avatar as AvatarPrimitive } from 'radix-ui';
import * as React from 'react';
import { useTranslation } from 'next-i18next';

import { groupHue, tileHue } from '~/lib/tileColor';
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

const DEFAULT_AVATAR_COLORS = ['#4FD6B8', '#FFD25E', '#FF9F6B', '#FF8FA3', '#8E9BFF'];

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
          ...tileHue(groupHue(entity?.id)),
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
          // colors={['#ADDFD3', '#EAE3D0', '#DBC4B6', '#FFA5AA', '#EFD5C4']}
          // colors={['#565175', '#538A95', '#67B79E', '#FFB727', '#E4491C']}
          colors={DEFAULT_AVATAR_COLORS}
        />
      </AvatarFallback>
    </Avatar>
  );
};

export { Avatar, AvatarImage, AvatarFallback, EntityAvatar };
