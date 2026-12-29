export const ROLE_LABELS = {
  data: 'Data',
  devops: 'DevOps',
  developer: 'Developer',
}

export const ROLE_CARD_TONES = {
  data: 'accent',
  devops: 'warning',
  developer: 'success',
}

export const ROLE_BADGE_TONES = {
  data: 'purple',
  devops: 'warning',
  developer: 'success',
}

export function normalizeRoleCategory(value = '') {
  const normalized = String(value || '').trim().toLowerCase()
  if (normalized === 'data' || normalized === 'devops' || normalized === 'developer') {
    return normalized
  }
  return null
}

export function extractRoleFromS3Key(key = '') {
  const lower = String(key || '').toLowerCase()
  const match = lower.match(/(?:^|\/)(data|devops|developer)\//)
  return match ? match[1] : null
}

export function classifyRoleBucket(title = '', skills = []) {
  const roleText = String(title).toLowerCase()
  const skillsText = (skills || []).join(' ').toLowerCase()

  if (
    /data|analytics|bi\b|etl|ml\b|machine learning|scientist/.test(roleText) ||
    (!/devops|developer|frontend|backend|full stack|sdet|qa/.test(roleText) &&
      /\b(etl|airflow|spark|data)\b/.test(skillsText))
  ) {
    return 'data'
  }

  if (
    /devops|sre|cloud|infra|platform/.test(roleText) ||
    (!/developer|frontend|backend|full stack|sdet|qa/.test(roleText) &&
      /\b(terraform|kubernetes|k8s)\b/.test(skillsText))
  ) {
    return 'devops'
  }

  return 'developer'
}

export function getCandidateRoleBucket(candidate) {
  if (!candidate) return 'developer'

  const explicit = normalizeRoleCategory(candidate.roleCategory)
  if (explicit) return explicit

  const fromKey = extractRoleFromS3Key(candidate.resumeS3Key)
  if (fromKey) return fromKey

  return classifyRoleBucket(candidate.currentRole, candidate.skills)
}
