import { ROLE_OPTIONS } from '../../constants/uploadConfig'
import { formatFileSize } from '../../utils'
import { Alert } from '../common/Alert'
import { Button } from '../common/Button'
import './UploadSuccess.css'

export function UploadSuccess({ result, onReset }) {
  const uploadedTime = new Date(result.uploadedAt).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  return (
    <div className="upload-success">
      <div className="success-icon-circle" aria-hidden="true">
        <svg
          width="30"
          height="30"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>

      <div>
        <h2 className="success-heading">Resume submitted</h2>
        <p className="success-subtitle">
          {result.mode === 's3'
            ? 'Your document has been securely uploaded to Amazon S3.'
            : 'Your document passed validation and completed a simulated upload.'}
        </p>
      </div>

      <div className="success-summary">
        <div className="summary-row">
          <span className="summary-label">Candidate</span>
          <span className="summary-value">{result.candidate.fullName}</span>
        </div>
        <div className="summary-row">
          <span className="summary-label">Email</span>
          <span className="summary-value">{result.candidate.email}</span>
        </div>
        {result.candidate.roleCategory && (
          <div className="summary-row">
            <span className="summary-label">Applied role</span>
            <span className="summary-value">
              {ROLE_OPTIONS.find((r) => r.value === result.candidate.roleCategory)?.label ||
                result.candidate.roleCategory}
            </span>
          </div>
        )}
        {result.candidate.role && (
          <div className="summary-row">
            <span className="summary-label">Job title</span>
            <span className="summary-value">{result.candidate.role}</span>
          </div>
        )}
        <div className="summary-row">
          <span className="summary-label">File</span>
          <span className="summary-value">{result.fileName}</span>
        </div>
        <div className="summary-row">
          <span className="summary-label">Size</span>
          <span className="summary-value">{formatFileSize(result.fileSize)}</span>
        </div>
        {result.bucket && (
          <div className="summary-row">
            <span className="summary-label">S3 bucket</span>
            <span className="summary-value">
              <code className="summary-code">{result.bucket}</code>
            </span>
          </div>
        )}
        <div className="summary-row">
          <span className="summary-label">
            {result.mode === 's3' ? 'S3 object key' : 'Preview S3 key'}
          </span>
          <span className="summary-value">
            <code className="summary-code">{result.key}</code>
          </span>
        </div>
        <div className="summary-row">
          <span className="summary-label">Submitted</span>
          <span className="summary-value">{uploadedTime}</span>
        </div>
      </div>

      {result.mode !== 's3' && (
        <div className="success-note">
          <Alert variant="info">
            <strong>Demo mode:</strong> Copy <code>.env.example</code> to{' '}
            <code>.env</code>, add your Cognito Identity Pool ID, bucket name,
            and region, and set <code>VITE_USE_REAL_S3=true</code> to upload
            directly to Amazon S3.
          </Alert>
        </div>
      )}

      <Button variant="secondary" fullWidth onClick={onReset}>
        Upload another resume
      </Button>
    </div>
  )
}
