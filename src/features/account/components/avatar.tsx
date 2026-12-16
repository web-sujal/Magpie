'use client'

import { Person } from '@/components/icons'
import { useSetting } from '@/features/settings/hooks/useSetting'
import { cn } from '@/lib/cn'

/** The user's photo, else the first letter of their name, else a person. Name and photo are synced settings. */
const Avatar = ({ className }: { className?: string }) => {
  const [name] = useSetting('name', '')
  const [photo] = useSetting<string | null>('avatar', null)
  return (
    <span
      className={cn(
        'grid place-items-center overflow-hidden bg-tertiary-container font-display font-extrabold text-on-tertiary-container',
        className,
      )}
    >
      {photo ? (
        // A small data URL made on this device; next/image adds nothing here.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={photo} alt="" className="size-full object-cover" />
      ) : name.trim() ? (
        name.trim()[0].toUpperCase()
      ) : (
        <Person className="size-5.5" fill />
      )}
    </span>
  )
}

export default Avatar
