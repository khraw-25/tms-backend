interface AvatarProps {
  src?: string | null
  name?: string
  size?: 'sm' | 'md' | 'lg' | 'xl'
  alt?: string
}

const DEFAULT_AVATAR = '/default_user_logo.jpg'

function isMeaningfulSrc(src?: string | null): boolean {
  if (!src) return false
  // Avoid showing placeholder URLs the backend may return
  if (src.includes('your-cdn.com')) return false
  return true
}

export function Avatar({ src, name, size = 'sm', alt }: AvatarProps) {
  const initials = (name ?? '?')
    .split(' ')
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()

  const resolvedSrc = isMeaningfulSrc(src) ? (src as string) : DEFAULT_AVATAR

  return (
    <div className={`avatar avatar-${size}`} title={name} aria-label={alt ?? name}>
      <img
        src={resolvedSrc}
        alt={alt ?? name ?? 'avatar'}
        onError={(e) => {
          const img = e.currentTarget
          if (img.src.endsWith(DEFAULT_AVATAR)) {
            img.style.display = 'none'
          } else {
            img.src = DEFAULT_AVATAR
          }
        }}
      />
      <span style={{ display: 'none' }}>{initials}</span>
    </div>
  )
}
