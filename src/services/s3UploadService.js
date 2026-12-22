import { sanitizeFileName } from '../utils'

const USE_REAL_S3 = import.meta.env.VITE_USE_REAL_S3 === 'true'
const UPLOAD_API_URL = import.meta.env.VITE_UPLOAD_API_URL || ''

/**
 * Simulates an S3 upload with progress updates while the backend endpoint
 * is not connected yet.
 */
function simulateResumeUpload({ file, candidate, onProgress }) {
  return new Promise((resolve) => {
    let progress = 0
    const interval = setInterval(() => {
      progress = Math.min(progress + Math.floor(Math.random() * 18) + 12, 100)
      onProgress?.(progress)

      if (progress >= 100) {
        clearInterval(interval)
        const safeName = sanitizeFileName(file.name)
        const key = `resumes/${Date.now()}-${safeName}`
        resolve({
          mode: 'demo',
          key,
          fileName: file.name,
          fileSize: file.size,
          contentType:
            file.type ||
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          uploadedAt: new Date().toISOString(),
          candidate,
        })
      }
    }, 180)
  })
}

/**
 * Uploads the file directly to AWS S3 using a backend-issued presigned PUT URL.
 * Tracks real upload progress via XMLHttpRequest.
 */
function putFileToPresignedUrl({ uploadUrl, file, onProgress }) {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    xhr.open('PUT', uploadUrl, true)
    xhr.setRequestHeader(
      'Content-Type',
      file.type || 'application/octet-stream',
    )

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const percent = Math.round((event.loaded / event.total) * 100)
        onProgress?.(percent)
      }
    }

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        resolve()
      } else {
        reject(new Error(`S3 upload failed with status ${xhr.status}.`))
      }
    }

    xhr.onerror = () => {
      reject(
        new Error(
          'Network error while uploading to S3. Please check CORS and connection settings.',
        ),
      )
    }

    xhr.send(file)
  })
}

/**
 * Main upload entry point used by the UI.
 * When VITE_USE_REAL_S3=true, requests a presigned URL from your backend and
 * uploads the .doc/.docx file straight to S3. Otherwise runs in demo mode.
 */
export async function uploadResumeToS3({ file, candidate, onProgress }) {
  if (!USE_REAL_S3) {
    return simulateResumeUpload({ file, candidate, onProgress })
  }

  if (!UPLOAD_API_URL) {
    throw new Error(
      'VITE_UPLOAD_API_URL is not configured. Add your backend presigned URL endpoint in .env.',
    )
  }

  const response = await fetch(UPLOAD_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      fileName: file.name,
      fileType: file.type || 'application/octet-stream',
      fileSize: file.size,
      candidate,
    }),
  })

  if (!response.ok) {
    throw new Error('Could not get an S3 upload URL from the server.')
  }

  const { uploadUrl, key, fileUrl } = await response.json()

  if (!uploadUrl) {
    throw new Error('Server response is missing a valid S3 uploadUrl.')
  }

  await putFileToPresignedUrl({ uploadUrl, file, onProgress })

  return {
    mode: 's3',
    key,
    fileUrl,
    fileName: file.name,
    fileSize: file.size,
    contentType: file.type,
    uploadedAt: new Date().toISOString(),
    candidate,
  }
}

export const isS3Connected = USE_REAL_S3
