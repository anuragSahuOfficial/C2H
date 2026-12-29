import { useCallback, useEffect, useRef, useState } from 'react'
import { appendUploadedCandidateToStore } from '../../admin/context/AdminDataContext'
import { UPLOAD_STATUS } from '../constants/uploadConfig'
import { uploadResumeToS3 } from '../services/s3UploadService'
import { validateResumeFile } from '../utils'

const INITIAL_CANDIDATE = {
  fullName: '',
  email: '',
  roleCategory: '',
  role: '',
}

export function useResumeUpload() {
  const [candidate, setCandidate] = useState(INITIAL_CANDIDATE)
  const [selectedFile, setSelectedFile] = useState(null)
  const [error, setError] = useState('')
  const [progress, setProgress] = useState(0)
  const [status, setStatus] = useState(UPLOAD_STATUS.IDLE)
  const [uploadResult, setUploadResult] = useState(null)
  const abortControllerRef = useRef(null)

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort()
    }
  }, [])

  const updateCandidate = useCallback((field, value) => {
    setCandidate((prev) => ({ ...prev, [field]: value }))
    setError((prev) => (prev ? '' : prev))
  }, [])

  const selectFile = useCallback(
    (file) => {
      if (!file) return
      const validation = validateResumeFile(file)
      if (!validation.valid) {
        setError(validation.error)
        return
      }
      setSelectedFile(file)
      setError('')
      setProgress(0)
      if (status === UPLOAD_STATUS.ERROR) {
        setStatus(UPLOAD_STATUS.IDLE)
      }
    },
    [status],
  )

  const removeFile = useCallback(() => {
    setSelectedFile(null)
    setError('')
    setProgress(0)
    setStatus(UPLOAD_STATUS.IDLE)
  }, [])

  const submitResume = useCallback(async () => {
    const trimmedName = candidate.fullName.trim()
    const trimmedEmail = candidate.email.trim()

    if (!trimmedName) {
      setError('Please enter your full name.')
      return
    }

    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.')
      return
    }

    if (!candidate.roleCategory) {
      setError('Please select the role you are applying for (Data, DevOps, or Developer).')
      return
    }

    const validation = validateResumeFile(selectedFile)
    if (!validation.valid) {
      setError(validation.error)
      return
    }

    abortControllerRef.current?.abort()
    const controller = new AbortController()
    abortControllerRef.current = controller

    setError('')
    setProgress(0)
    setStatus(UPLOAD_STATUS.UPLOADING)

    try {
      const result = await uploadResumeToS3({
        file: selectedFile,
        candidate: {
          fullName: trimmedName,
          email: trimmedEmail,
          roleCategory: candidate.roleCategory,
          role: candidate.role.trim(),
        },
        onProgress: setProgress,
        signal: controller.signal,
      })

      if (controller.signal.aborted) return

      appendUploadedCandidateToStore(result)
      setUploadResult(result)
      setStatus(UPLOAD_STATUS.SUCCESS)
    } catch (uploadError) {
      if (controller.signal.aborted) return
      setStatus(UPLOAD_STATUS.ERROR)
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : 'Upload failed. Please try again.',
      )
    } finally {
      if (abortControllerRef.current === controller) {
        abortControllerRef.current = null
      }
    }
  }, [candidate, selectedFile])

  const resetForm = useCallback(() => {
    abortControllerRef.current?.abort()
    setCandidate(INITIAL_CANDIDATE)
    setSelectedFile(null)
    setError('')
    setProgress(0)
    setStatus(UPLOAD_STATUS.IDLE)
    setUploadResult(null)
  }, [])

  return {
    candidate,
    selectedFile,
    error,
    progress,
    status,
    uploadResult,
    isUploading: status === UPLOAD_STATUS.UPLOADING,
    isSuccess: status === UPLOAD_STATUS.SUCCESS,
    updateCandidate,
    selectFile,
    removeFile,
    submitResume,
    resetForm,
  }
}
