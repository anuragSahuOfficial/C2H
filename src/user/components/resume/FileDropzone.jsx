import { useRef, useState } from 'react'
import { RESUME_UPLOAD_CONFIG } from '../../constants/uploadConfig'
import './FileDropzone.css'

export function FileDropzone({ onFileSelect, disabled = false }) {
  const inputRef = useRef(null)
  const [isDragActive, setIsDragActive] = useState(false)

  const openFilePicker = () => {
    if (disabled) return
    inputRef.current?.click()
  }

  const handleInputChange = (event) => {
    const file = event.target.files?.[0]
    if (file) {
      onFileSelect(file)
    }
    // Reset input value so selecting the same file again still triggers onChange
    event.target.value = ''
  }

  const handleDragOver = (event) => {
    event.preventDefault()
    if (disabled) return
    setIsDragActive(true)
  }

  const handleDragLeave = (event) => {
    event.preventDefault()
    setIsDragActive(false)
  }

  const handleDrop = (event) => {
    event.preventDefault()
    setIsDragActive(false)
    if (disabled) return
    const file = event.dataTransfer.files?.[0]
    if (file) {
      onFileSelect(file)
    }
  }

  const handleKeyDown = (event) => {
    if (disabled) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      openFilePicker()
    }
  }

  const className = [
    'dropzone',
    isDragActive ? 'dropzone-active' : '',
    disabled ? 'dropzone-disabled' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <div
      role="button"
      tabIndex={disabled ? -1 : 0}
      aria-label="Upload resume document (.doc or .docx)"
      aria-disabled={disabled}
      className={className}
      onClick={openFilePicker}
      onKeyDown={handleKeyDown}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
    >
      <input
        ref={inputRef}
        type="file"
        accept={RESUME_UPLOAD_CONFIG.acceptAttribute}
        className="sr-only"
        disabled={disabled}
        onChange={handleInputChange}
      />

      <div className="dropzone-icon-wrap" aria-hidden="true">
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="17 8 12 3 7 8" />
          <line x1="12" y1="3" x2="12" y2="15" />
        </svg>
      </div>

      <p className="dropzone-title">
        Drag and drop your resume here, or{' '}
        <span className="dropzone-link">browse files</span>
      </p>

      <div className="dropzone-meta">
        <span className="dropzone-pill">.DOC</span>
        <span className="dropzone-pill">.DOCX</span>
        <span>Max {RESUME_UPLOAD_CONFIG.maxFileSizeLabel}</span>
      </div>
    </div>
  )
}
