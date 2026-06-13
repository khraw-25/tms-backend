import { useEffect, useRef, useState } from 'react'
import { Download, File, FileText, Image as ImageIcon, Paperclip, Trash2, UploadCloud } from 'lucide-react'
import { deleteTaskAttachment, listTaskAttachments, uploadTaskAttachments, type Attachment } from '../../api/attachments'
import { useToast } from '../../context/ToastContext'

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}

function FileIcon({ type }: { type: string }) {
  if (type.startsWith('image/')) return <ImageIcon size={28} />
  if (type === 'application/pdf' || type.includes('document') || type.includes('word')) return <FileText size={28} />
  return <File size={28} />
}

interface Props {
  taskId: string
  canEdit?: boolean
}

export function Attachments({ taskId, canEdit = true }: Props) {
  const toast = useToast()
  const [items, setItems] = useState<Attachment[]>([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [drag, setDrag] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const load = async () => {
    setLoading(true)
    try {
      const r = await listTaskAttachments(taskId)
      setItems(r.attachments ?? [])
    } catch {
      // Endpoint may not exist, ignore silently
      setItems([])
    } finally { setLoading(false) }
  }
  useEffect(() => { load() }, [taskId])

  const upload = async (files: File[]) => {
    if (!files.length) return
    setBusy(true)
    try {
      await uploadTaskAttachments(taskId, files)
      toast.success(`${files.length} file${files.length === 1 ? '' : 's'} uploaded`)
      load()
    } catch (err) {
      toast.error((err as Error).message)
    } finally { setBusy(false) }
  }

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? [])
    upload(files)
    if (inputRef.current) inputRef.current.value = ''
  }

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setDrag(false)
    const files = Array.from(e.dataTransfer.files)
    upload(files)
  }

  const remove = async (id: string) => {
    if (!confirm('Delete this attachment?')) return
    try {
      await deleteTaskAttachment(taskId, id)
      setItems((arr) => arr.filter((a) => a.id !== id))
    } catch (err) { toast.error((err as Error).message) }
  }

  return (
    <div data-testid="task-attachments">
      <div className="issue-section-title">
        <Paperclip size={12} style={{ display: 'inline', marginRight: 4, verticalAlign: -1 }} />
        Attachments ({items.length}) · Proof of work
      </div>

      {canEdit && (
        <div
          className={`attachment-dropzone ${drag ? 'over' : ''}`}
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true) }}
          onDragLeave={() => setDrag(false)}
          onDrop={onDrop}
          data-testid="attachment-dropzone"
        >
          <UploadCloud size={24} style={{ marginBottom: 6 }} />
          <div>{busy ? 'Uploading...' : 'Drop files here or click to upload'}</div>
          <small className="tl-muted">Images, PDFs and documents up to 10 MB each.</small>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="image/*,application/pdf,.doc,.docx,.xls,.xlsx,.txt,.zip"
            onChange={onPick}
            style={{ display: 'none' }}
            data-testid="attachment-input"
          />
        </div>
      )}

      {!loading && items.length > 0 && (
        <div className="attachments-grid" style={{ marginTop: 12 }}>
          {items.map((a) => (
            <div key={a.id} className="attachment-item" data-testid={`attachment-${a.id}`}>
              <div className="thumb">
                {a.fileType?.startsWith('image/') ? (
                  <img src={a.fileUrl} alt={a.fileName} />
                ) : (
                  <FileIcon type={a.fileType ?? ''} />
                )}
              </div>
              <div className="filename tl-truncate" title={a.fileName}>{a.fileName}</div>
              <div className="actions">
                <span className="filesize">{formatBytes(a.fileSize ?? 0)}</span>
                <div style={{ display: 'flex', gap: 2 }}>
                  <a className="icon-btn" href={a.fileUrl} target="_blank" rel="noreferrer" aria-label="Download">
                    <Download size={14} />
                  </a>
                  {canEdit && (
                    <button type="button" className="icon-btn" onClick={() => remove(a.id)} aria-label="Delete">
                      <Trash2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
