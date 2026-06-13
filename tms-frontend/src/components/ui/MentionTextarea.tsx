import { useEffect, useMemo, useRef, useState } from 'react'
import type { ProjectMember } from '../../types'
import { Avatar } from './Avatar'

interface Props {
  value: string
  onChange: (v: string) => void
  members: ProjectMember[]
  placeholder?: string
  rows?: number
  testid?: string
}

interface MentionState {
  startIndex: number   // index of '@' in value
  query: string
}

/** Returns the active mention trigger if the caret is right after an "@word" without a space. */
function detectMention(value: string, caret: number): MentionState | null {
  // Walk back from caret until we hit whitespace or start
  let i = caret - 1
  while (i >= 0 && /\S/.test(value[i])) i--
  const tokenStart = i + 1
  if (value[tokenStart] !== '@') return null
  const token = value.slice(tokenStart + 1, caret)
  if (/\s/.test(token)) return null
  return { startIndex: tokenStart, query: token }
}

function memberLabel(m: ProjectMember): string {
  const fn = `${m.user.firstName ?? ''} ${m.user.lastName ?? ''}`.trim()
  return fn || m.user.username
}

export function MentionTextarea({ value, onChange, members, placeholder, rows = 2, testid }: Props) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const [mention, setMention] = useState<MentionState | null>(null)
  const [activeIdx, setActiveIdx] = useState(0)

  const filtered = useMemo(() => {
    if (!mention) return []
    const q = mention.query.toLowerCase()
    const matches = members.filter((m) => {
      const label = memberLabel(m).toLowerCase()
      return !q || label.includes(q) || m.user.username.toLowerCase().includes(q)
    })
    return matches.slice(0, 6)
  }, [mention, members])

  useEffect(() => { setActiveIdx(0) }, [mention?.query])

  const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const next = e.target.value
    onChange(next)
    const caret = e.target.selectionStart ?? next.length
    setMention(detectMention(next, caret))
  }

  const insertMention = (m: ProjectMember) => {
    if (!mention || !textareaRef.current) return
    const before = value.slice(0, mention.startIndex)
    const afterFrom = mention.startIndex + 1 + mention.query.length
    const after = value.slice(afterFrom)
    const inserted = `@${m.user.username} `
    const next = `${before}${inserted}${after}`
    onChange(next)
    setMention(null)
    requestAnimationFrame(() => {
      const ta = textareaRef.current
      if (!ta) return
      const pos = before.length + inserted.length
      ta.focus()
      ta.setSelectionRange(pos, pos)
    })
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (!mention || filtered.length === 0) return
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIdx((i) => (i + 1) % filtered.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIdx((i) => (i - 1 + filtered.length) % filtered.length)
    } else if (e.key === 'Enter' || e.key === 'Tab') {
      e.preventDefault()
      insertMention(filtered[activeIdx])
    } else if (e.key === 'Escape') {
      setMention(null)
    }
  }

  return (
    <div style={{ position: 'relative' }}>
      <textarea
        ref={textareaRef}
        className="textarea"
        value={value}
        onChange={handleInput}
        onKeyDown={handleKeyDown}
        onBlur={() => setTimeout(() => setMention(null), 120)}
        placeholder={placeholder}
        rows={rows}
        data-testid={testid}
      />
      {mention && filtered.length > 0 && (
        <div
          className="mention-popover"
          style={{ left: 0, bottom: '100%', marginBottom: 4 }}
          data-testid="mention-popover"
        >
          {filtered.map((m, idx) => (
            <div
              key={m.id}
              className={`mention-item ${idx === activeIdx ? 'active' : ''}`}
              onMouseDown={(e) => { e.preventDefault(); insertMention(m) }}
              data-testid={`mention-option-${m.user.username}`}
            >
              <Avatar src={m.user.avatarUrl} name={memberLabel(m)} size="sm" />
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span className="mn-name">{memberLabel(m)}</span>
                <span className="mn-handle">@{m.user.username}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

/** Renders comment text with @username highlighting. */
export function CommentText({ content }: { content: string }) {
  const parts = content.split(/(@[a-zA-Z0-9_.-]+)/g)
  return (
    <>
      {parts.map((p, i) =>
        p.startsWith('@')
          ? <span key={i} className="mention-chip">{p}</span>
          : <span key={i}>{p}</span>
      )}
    </>
  )
}
