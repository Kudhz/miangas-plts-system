import React from 'react';

interface UserAvatarProps {
  name?: string;
  username?: string;
  avatarUrl?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_MAP: Record<NonNullable<UserAvatarProps['size']>, string> = {
  sm: 'h-8 w-8 text-[11px]',
  md: 'h-9 w-9 text-xs',
  lg: 'h-12 w-12 text-sm',
  xl: 'h-24 w-24 text-2xl',
};

export function getInitials(name?: string, username?: string): string {
  const source = (name || username || 'U').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  name,
  username,
  avatarUrl,
  size = 'md',
  className = '',
}) => {
  const initials = getInitials(name, username);
  const sizeClass = SIZE_MAP[size];

  if (avatarUrl) {
    return (
      <img
        src={avatarUrl}
        alt={name || username || 'Avatar'}
        className={`${sizeClass} rounded-full object-cover shrink-0 ${className}`}
        style={{ border: '1.5px solid var(--border-strong)' }}
      />
    );
  }

  return (
    <div
      className={`${sizeClass} rounded-full flex items-center justify-center font-bold shrink-0 select-none ${className}`}
      style={{
        backgroundColor: 'var(--bg-hero)',
        color: 'var(--c-primary)',
        border: '1.5px solid var(--bg-hero-border)',
      }}
    >
      {initials}
    </div>
  );
};
