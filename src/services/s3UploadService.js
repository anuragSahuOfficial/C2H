import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { fromCognitoIdentityPool } from '@aws-sdk/credential-provider-cognito-identity'
import { getFileExtension, sanitizeFileName } from '../utils'

// Environment configuration
const USE_REAL_S3 = import.meta.env.VITE_USE_REAL_S3 === 'true'

const AWS_REGION = (
  import.meta.env.VITE_AWS_REGION || ''
).trim()

const S3_BUCKET = (
  import.meta.env.VITE_S3_BUCKET || ''
).trim()

const S3_PREFIX = (
  import.meta.env.VITE_S3_PREFIX || 'resumes'
)
  .trim()
  .replace(/^\/+|\/+$/g, '')

const COGNITO_REGION = (
  import.meta.env.VITE_COGNITO_REGION || ''
).trim()

const COGNITO_IDENTITY_POOL_ID = (
  import.meta.env.VITE_COGNITO_IDENTITY_POOL_ID || ''
).trim()

// Validate required environment variables
export function getMissingS3EnvVars() {
  const missing = []

  if (!AWS_REGION)
    missing.push('VITE_AWS_REGION')

  if (!S3_BUCKET)
    missing.push('VITE_S3_BUCKET')

  if (!COGNITO_REGION)
    missing.push('VITE_COGNITO_REGION')

  if (!COGNITO_IDENTITY_POOL_ID)
    missing.push('VITE_COGNITO_IDENTITY_POOL_ID')

  return missing
}

// Supported file content types
const MIME_BY_EXTENSION = {
  '.pdf': 'application/pdf',
  '.doc': 'application/msword',
  '.docx':
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
}

function resolveContentType(file) {
  if (file.type && file.type !== 'application/octet-stream') {
    return file.type
  }

  const ext = getFileExtension(file.name)

  return MIME_BY_EXTENSION[ext] || 'application/octet-stream'
}

// Generate a unique S3 object key
function buildObjectKey(fileName) {
  const safeName = sanitizeFileName(fileName)
  const folder = S3_PREFIX ? `${S3_PREFIX}/` : ''

  return `${folder}${Date.now()}-${safeName}`
}

// Convert metadata values into supported ASCII format
function toAsciiMetadataValue(value = '') {
  const cleaned = String(value)
    .replace(/[\r\n]+/g, ' ')
    .trim()

  if (!cleaned) return ''

  return /^[\x20-\x7E]*$/.test(cleaned)
    ? cleaned
    : encodeURIComponent(cleaned)
}

// Handle AWS upload errors
function formatS3UploadError(error) {
  const message = error?.message || ''
  const name = error?.name || ''

  if (
    name === 'AccessDenied' ||
    message.includes('not authorized to perform')
  ) {
    return 'Permission denied by AWS. Verify that the Cognito guest IAM role allows s3:PutObject on the bucket prefix.'
  }

  if (
    name === 'ResourceNotFoundException' ||
    name === 'InvalidIdentityPoolConfigurationException'
  ) {
    return 'Invalid Cognito Identity Pool configuration. Verify the Identity Pool ID, Cognito region, guest access, and IAM role.'
  }

  if (name === 'NotAuthorizedException') {
    return 'Cognito authorization failed. Verify that guest access is enabled and the IAM role trust relationship is correct.'
  }

  if (
    name === 'PermanentRedirect' ||
    name === 'AuthorizationHeaderMalformed'
  ) {
    return 'Incorrect S3 bucket region. Verify VITE_AWS_REGION in the .env file.'
  }

  if (name === 'NoSuchBucket') {
    return 'S3 bucket not found. Verify VITE_S3_BUCKET in the .env file.'
  }

  if (
    name === 'TypeError' &&
    message.toLowerCase().includes('failed to fetch')
  ) {
    return 'Browser could not reach AWS. Check your internet connection, S3 CORS configuration, bucket name, and AWS regions.'
  }

  return message ||
    'Failed to upload resume to Amazon S3. Please try again.'
}

// Initialize S3 client with temporary Cognito credentials
let s3ClientInstance = null

function getS3Client() {
  if (!s3ClientInstance) {
    s3ClientInstance = new S3Client({
      region: AWS_REGION,

      requestChecksumCalculation: 'WHEN_REQUIRED',

      credentials: fromCognitoIdentityPool({
        clientConfig: {
          region: COGNITO_REGION,
        },
        identityPoolId: COGNITO_IDENTITY_POOL_ID,
      }),
    })
  }

  return s3ClientInstance
}

// Simulate upload when demo mode is enabled
function simulateResumeUpload({
  file,
  candidate,
  onProgress,
  signal,
}) {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new Error('Upload cancelled.'))
      return
    }

    let progress = 0

    const interval = setInterval(() => {
      progress = Math.min(
        progress + Math.floor(Math.random() * 18) + 12,
        100
      )

      onProgress?.(progress)

      if (progress >= 100) {
        clearInterval(interval)

        resolve({
          mode: 'demo',
          key: buildObjectKey(file.name),
          fileName: file.name,
          fileSize: file.size,
          contentType: resolveContentType(file),
          uploadedAt: new Date().toISOString(),
          candidate,
        })
      }
    }, 180)

    signal?.addEventListener(
      'abort',
      () => {
        clearInterval(interval)
        reject(new Error('Upload cancelled.'))
      },
      { once: true }
    )
  })
}

// Main resume upload function
export async function uploadResumeToS3({
  file,
  candidate,
  onProgress,
  signal,
}) {
  if (!file) {
    throw new Error('Please select a resume file.')
  }

  if (!candidate) {
    throw new Error('Candidate details are required.')
  }

  if (signal?.aborted) {
    throw new Error('Upload cancelled.')
  }

  // Preview/demo mode
  if (!USE_REAL_S3) {
    return simulateResumeUpload({
      file,
      candidate,
      onProgress,
      signal,
    })
  }

  // Validate AWS configuration
  const missing = getMissingS3EnvVars()

  if (missing.length > 0) {
    throw new Error(
      `Missing required S3/Cognito environment variables in .env: ${missing.join(', ')}`
    )
  }

  // Validate Cognito region
  if (
    !COGNITO_IDENTITY_POOL_ID.startsWith(
      `${COGNITO_REGION}:`
    )
  ) {
    throw new Error(
      'Cognito region does not match the Identity Pool ID.'
    )
  }

  const key = buildObjectKey(file.name)
  const contentType = resolveContentType(file)
  const uploadedAt = new Date().toISOString()

  onProgress?.(15)

  const fileBytes = new Uint8Array(
    await file.arrayBuffer()
  )

  onProgress?.(45)

  // Candidate details stored as S3 object metadata
  const metadata = {
    fullname: toAsciiMetadataValue(candidate.fullName),
    email: toAsciiMetadataValue(candidate.email),
    originalname: toAsciiMetadataValue(file.name),
    uploadedat: uploadedAt,
  }

  if (candidate.role) {
    metadata.role = toAsciiMetadataValue(candidate.role)
  }

  // Prepare S3 upload request
  const command = new PutObjectCommand({
    Bucket: S3_BUCKET,
    Key: key,
    Body: fileBytes,
    ContentType: contentType,
    Metadata: metadata,
  })

  try {
    await getS3Client().send(
      command,
      signal ? { abortSignal: signal } : undefined
    )

    onProgress?.(100)

    console.log('Resume uploaded successfully:', key)

  } catch (error) {
    console.error('S3 upload failed:', error)

    throw new Error(
      formatS3UploadError(error),
      { cause: error }
    )
  }

  return {
    mode: 's3',
    bucket: S3_BUCKET,
    region: AWS_REGION,
    key,
    fileName: file.name,
    fileSize: file.size,
    contentType,
    uploadedAt,
    candidate,
  }
}

export const isS3Enabled = USE_REAL_S3

export const isS3Configured =
  USE_REAL_S3 && getMissingS3EnvVars().length === 0