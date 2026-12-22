export const RESUME_UPLOAD_CONFIG = {
  allowedExtensions: ['.doc', '.docx'],
  allowedMimeTypes: [
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
  maxFileSizeBytes: 5 * 1024 * 1024, // 5 MB
  maxFileSizeLabel: '5 MB',
  acceptAttribute:
    '.doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document',
}

export const UPLOAD_STATUS = {
  IDLE: 'idle',
  UPLOADING: 'uploading',
  SUCCESS: 'success',
  ERROR: 'error',
}
