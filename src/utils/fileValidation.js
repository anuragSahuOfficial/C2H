import { RESUME_UPLOAD_CONFIG } from '../constants/uploadConfig'

export function getFileExtension(fileName = '') {
  const lastDotIndex = fileName.lastIndexOf('.')
  if (lastDotIndex === -1) return ''
  return fileName.slice(lastDotIndex).toLowerCase()
}

export function formatFileSize(bytes = 0) {
  if (bytes === 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const exponent = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1,
  )
  const size = bytes / Math.pow(1024, exponent)
  return `${size >= 10 || exponent === 0 ? size.toFixed(0) : size.toFixed(1)} ${units[exponent]}`
}

export function validateResumeFile(file) {
  if (!file) {
    return { valid: false, error: 'Please select a resume file to upload.' }
  }

  const extension = getFileExtension(file.name)
  const isAllowedExtension =
    RESUME_UPLOAD_CONFIG.allowedExtensions.includes(extension)
  const isAllowedMime =
    !file.type ||
    file.type === 'application/octet-stream' ||
    RESUME_UPLOAD_CONFIG.allowedMimeTypes.includes(file.type)

  if (!isAllowedExtension || !isAllowedMime) {
    return {
      valid: false,
      error: 'Only Microsoft Word documents (.doc or .docx) are allowed.',
    }
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: 'The selected file is empty. Please choose a valid document.',
    }
  }

  if (file.size > RESUME_UPLOAD_CONFIG.maxFileSizeBytes) {
    return {
      valid: false,
      error: `File size exceeds the ${RESUME_UPLOAD_CONFIG.maxFileSizeLabel} limit.`,
    }
  }

  return { valid: true, error: null }
}

export function sanitizeFileName(name = 'resume.docx') {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9.-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
}
