import { useRef } from 'react'
import { RESUME_UPLOAD_CONFIG } from '../../constants/uploadConfig'
import { formatFileSize, getFileExtension } from '../../utils'
import { Button } from '../common/Button'
import './SelectedFileCard.css'

export function SelectedFileCard({ file, onReplace, onRemove, disabled }) {
  const inputRef = useRef(null)
  const extLabel = getFileExtension(file.name).replace('.', '').toUpperCase() || 'DOC'

  const handleReplaceClick = () => {
    inputRef.current?.click()
  }

  const handleFileChange = (event) => {
    const nextFile = event.target.files?.[0]
    if (nextFile) {
      onReplace(nextFile)
    }
    event.target.value = ''
  }

  return (
    <div className="file-card">
      <div className="file-card-main">
        <div className="file-type-badge" aria-hidden="true">
          {extLabel}
        </div>
        <div className="file-card-info">
          <p className="file-card-name" title={file.name}>
            {file.name}
          </p>
          <p className="file-card-meta">
            {formatFileSize(file.size)} · Ready to upload
          </p>
        </div>
      </div>

      <div className="file-card-actions">
        <input
          ref={inputRef}
          type="file"
          accept={RESUME_UPLOAD_CONFIG.acceptAttribute}
          className="sr-only"
          disabled={disabled}
          onChange={handleFileChange}
        />
        <Button
          variant="ghost"
          disabled={disabled}
          onClick={handleReplaceClick}
        >
          Replace
        </Button>
        <Button
          variant="danger-ghost"
          disabled={disabled}
          onClick={onRemove}
        >
          Remove
        </Button>
      </div>
    </div>
  )
}
