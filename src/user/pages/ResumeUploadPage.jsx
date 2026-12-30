import { PortalToggle } from '../../components/PortalToggle'
import { ThemeToggle } from '../../components/ThemeToggle'
import { ResumeUploadForm } from '../components/resume/ResumeUploadForm'
import { UploadSuccess } from '../components/resume/UploadSuccess'
import { useResumeUpload } from '../hooks/useResumeUpload'
import { isS3Configured, isS3Enabled } from '../services/s3UploadService'
import './ResumeUploadPage.css'

export function ResumeUploadPage({ onOpenAdmin, onSwitchPortal }) {
  const {
    candidate,
    selectedFile,
    error,
    progress,
    uploadResult,
    isUploading,
    isSuccess,
    updateCandidate,
    selectFile,
    removeFile,
    submitResume,
    resetForm,
  } = useResumeUpload()

  return (
    <div className="upload-page">
      <header className="page-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            C2H
          </span>
          <span className="brand-name">Resume Portal</span>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div className="status-pill" title="Storage connection status">
            <span
              className={`status-dot ${
                isS3Configured
                  ? 'status-dot-connected'
                  : isS3Enabled
                    ? 'status-dot-warning'
                    : ''
              }`}
              aria-hidden="true"
            />
            <span>
              {isS3Configured
                ? 'S3 Connected'
                : isS3Enabled
                  ? 'S3 Config Missing'
                  : 'S3 Preview Mode'}
            </span>
          </div>

          <PortalToggle
            activePortal="upload"
            onSwitch={onSwitchPortal || ((p) => p === 'admin' && onOpenAdmin?.())}
            compact
          />
          <ThemeToggle compact />
        </div>
      </header>

      <main className="page-main">
        <section className="upload-card" aria-labelledby="upload-page-title">
          {!isSuccess && (
            <div className="card-header">
              <span className="card-eyebrow">Candidate Submission</span>
              <h1 id="upload-page-title" className="card-title">
                Upload your resume
              </h1>
              <p className="card-subtitle">
                Share your latest resume in Microsoft Word (<code>.doc</code> or{' '}
                <code>.docx</code>) format. After submission, it will be stored
                securely in Amazon S3.
              </p>
            </div>
          )}

          {isSuccess && uploadResult ? (
            <UploadSuccess result={uploadResult} onReset={resetForm} />
          ) : (
            <ResumeUploadForm
              candidate={candidate}
              selectedFile={selectedFile}
              error={error}
              progress={progress}
              isUploading={isUploading}
              onCandidateChange={updateCandidate}
              onFileSelect={selectFile}
              onFileRemove={removeFile}
              onSubmit={submitResume}
            />
          )}
        </section>
      </main>
    </div>
  )
}
