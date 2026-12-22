import './UploadProgress.css'

export function UploadProgress({ progress = 0, label = 'Uploading resume...' }) {
  const clamped = Math.min(Math.max(progress, 0), 100)

  return (
    <div
      className="upload-progress"
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <div className="upload-progress-header">
        <span>{label}</span>
        <span className="upload-progress-percent">{clamped}%</span>
      </div>
      <div className="upload-progress-track">
        <div
          className="upload-progress-bar"
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  )
}
