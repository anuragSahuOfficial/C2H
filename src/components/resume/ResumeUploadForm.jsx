import { isS3Configured } from '../../services/s3UploadService'
import { Alert } from '../common/Alert'
import { Button } from '../common/Button'
import { FileDropzone } from './FileDropzone'
import { SelectedFileCard } from './SelectedFileCard'
import { UploadProgress } from './UploadProgress'
import './ResumeUploadForm.css'

export function ResumeUploadForm({
  candidate,
  selectedFile,
  error,
  progress,
  isUploading,
  onCandidateChange,
  onFileSelect,
  onFileRemove,
  onSubmit,
}) {
  const handleSubmit = (event) => {
    event.preventDefault()
    onSubmit()
  }

  return (
    <form className="resume-form" onSubmit={handleSubmit} noValidate>
      <div className="form-grid">
        <div className="field">
          <label className="field-label" htmlFor="fullName">
            Full name
            <span className="field-required" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id="fullName"
            name="fullName"
            type="text"
            className="field-input"
            placeholder="e.g. Priya Sharma"
            autoComplete="name"
            required
            disabled={isUploading}
            value={candidate.fullName}
            onChange={(e) => onCandidateChange('fullName', e.target.value)}
          />
        </div>

        <div className="field">
          <label className="field-label" htmlFor="email">
            Email address
            <span className="field-required" aria-hidden="true">
              *
            </span>
          </label>
          <input
            id="email"
            name="email"
            type="email"
            className="field-input"
            placeholder="you@example.com"
            autoComplete="email"
            required
            disabled={isUploading}
            value={candidate.email}
            onChange={(e) => onCandidateChange('email', e.target.value)}
          />
        </div>

        <div className="field field-full">
          <label className="field-label" htmlFor="role">
            Target role
            <span className="field-optional">(optional)</span>
          </label>
          <input
            id="role"
            name="role"
            type="text"
            className="field-input"
            placeholder="e.g. Frontend Engineer"
            disabled={isUploading}
            value={candidate.role}
            onChange={(e) => onCandidateChange('role', e.target.value)}
          />
        </div>
      </div>

      <div className="field">
        <span className="field-label">
          Resume document
          <span className="field-required" aria-hidden="true">
            *
          </span>
        </span>
        {selectedFile ? (
          <SelectedFileCard
            file={selectedFile}
            onReplace={onFileSelect}
            onRemove={onFileRemove}
            disabled={isUploading}
          />
        ) : (
          <FileDropzone onFileSelect={onFileSelect} disabled={isUploading} />
        )}
      </div>

      {error && (
        <Alert variant="error" role="alert">
          {error}
        </Alert>
      )}

      {isUploading && (
        <UploadProgress
          progress={progress}
          label={
            isS3Configured
              ? 'Uploading resume to S3...'
              : 'Simulating upload to S3...'
          }
        />
      )}

      <Button
        type="submit"
        variant="primary"
        fullWidth
        loading={isUploading}
      >
        {isUploading ? 'Submitting resume...' : 'Submit resume'}
      </Button>

      <p className="form-footer-note">
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        <span>
          {isS3Configured
            ? 'Uploaded directly to Amazon S3 via Cognito temporary credentials.'
            : 'Preview mode active — add your Cognito & S3 settings in .env to go live.'}
        </span>
      </p>
    </form>
  )
}
