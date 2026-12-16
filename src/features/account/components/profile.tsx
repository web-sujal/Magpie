'use client'

import { useRef, useState } from 'react'
import { useSetting } from '@/features/settings/hooks/useSetting'
import Avatar from './avatar'

/** Shrinks a picked photo to a 128px square JPEG data URL (a few KB), so it syncs like any setting. */
const shrink = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const img = new Image()
    img.onload = () => {
      const side = Math.min(img.width, img.height)
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = 128
      canvas.getContext('2d')!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 128, 128)
      URL.revokeObjectURL(img.src)
      resolve(canvas.toDataURL('image/jpeg', 0.85))
    }
    img.onerror = reject
    img.src = URL.createObjectURL(file)
  })

/** Name and photo, shown on the avatar that opens Settings. */
const Profile = () => {
  const [name, setName] = useSetting('name', '')
  const [photo, setPhoto] = useSetting<string | null>('avatar', null)
  const [draft, setDraft] = useState<string | null>(null)
  const file = useRef<HTMLInputElement>(null)
  const save = () => {
    if (draft !== null && draft.trim() !== name) setName(draft.trim().slice(0, 60))
    setDraft(null)
  }

  return (
    <div className="flex items-center gap-4">
      <button type="button" onClick={() => file.current?.click()} aria-label="Change photo" className="group shrink-0">
        <Avatar className="size-16 rounded-[32px] text-[26px] transition-morph group-hover:rounded-[22px]" />
      </button>
      <input
        ref={file}
        type="file"
        accept="image/*"
        hidden
        onChange={async (e) => {
          const picked = e.target.files?.[0]
          e.target.value = ''
          if (picked) setPhoto(await shrink(picked).catch(() => photo))
        }}
      />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <input
          value={draft ?? name}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={save}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          placeholder="Your name"
          aria-label="Your name"
          maxLength={60}
          className="-ml-3 h-11 w-full rounded-[14px] bg-transparent px-3 font-display text-[20px] font-extrabold outline-none hover:bg-surface-high focus:bg-surface-high"
        />
        {photo && (
          <button type="button" onClick={() => setPhoto(null)} className="w-fit text-[13px] font-bold text-text-muted hover:text-text">
            Remove photo
          </button>
        )}
      </div>
    </div>
  )
}

export default Profile
