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

export const ROLE_SUBCATEGORIES = {
  data: [
    {
      id: 'data-engineering',
      label: 'Data Engineering',
      description: 'ETL pipelines, warehouses, Airflow, Spark & Kafka',
      regex: /data\s*eng|etl|airflow|spark|pipeline|warehouse|dbt|snowflake|kafka/,
    },
    {
      id: 'data-analytics',
      label: 'Data Analytics & BI',
      description: 'Analytics, SQL, Power BI, Tableau & Looker',
      regex: /analy|bi\b|power\s*bi|tableau|looker|reporting|dashboard|\bsql\b/,
    },
    {
      id: 'data-science',
      label: 'Data Science & ML',
      description: 'Machine learning, AI, NLP & predictive modeling',
      regex: /scien|\bml\b|machine\s*learning|\bai\b|nlp|deep\s*learning|pytorch|tensorflow/,
    },
    {
      id: 'database-admin',
      label: 'Database Administration',
      description: 'PostgreSQL, Oracle, MySQL & MongoDB ops',
      regex: /\bdba\b|database|postgres|oracle|mysql|mongodb/,
    },
    {
      id: 'data-other',
      label: 'General Data Roles',
      description: 'Other data-focused profiles',
      regex: null,
    },
  ],
  devops: [
    {
      id: 'cloud-eng',
      label: 'Cloud Engineering',
      description: 'AWS, Azure, GCP & cloud architecture',
      regex: /cloud|aws|azure|gcp|solutions\s*architect/,
    },
    {
      id: 'devops-cicd',
      label: 'DevOps & CI/CD',
      description: 'CI/CD automation, Docker, Jenkins & GitHub Actions',
      regex: /devops|ci\/cd|jenkins|github\s*actions|gitlab|docker|build|release/,
    },
    {
      id: 'infra-iac',
      label: 'Infrastructure & IaC',
      description: 'Terraform, Ansible, Linux & provisioning',
      regex: /terraform|ansible|\biac\b|infra|linux|sysadmin/,
    },
    {
      id: 'k8s-sre',
      label: 'Kubernetes & SRE',
      description: 'SRE, Kubernetes, platform reliability & monitoring',
      regex: /\bsre\b|kubernetes|k8s|reliability|prometheus|grafana|platform/,
    },
    {
      id: 'devops-other',
      label: 'General DevOps Roles',
      description: 'Other DevOps & infrastructure profiles',
      regex: null,
    },
  ],
  developer: [
    {
      id: 'frontend',
      label: 'Frontend Development',
      description: 'React, Angular, Vue, TypeScript & UI architecture',
      regex: /front\s*end|react|angular|vue|next\.?js|css|vite|\bui\b/,
    },
    {
      id: 'backend',
      label: 'Backend Development',
      description: 'Node.js, Java, Python, Go, APIs & microservices',
      regex: /back\s*end|node|express|java\b|spring|django|fastapi|\bgo\b|golang|\.net|php|api/,
    },
    {
      id: 'fullstack',
      label: 'Full Stack Development',
      description: 'End-to-end web engineering (MERN, MEAN & more)',
      regex: /full\s*stack|mern|mean/,
    },
    {
      id: 'mobile',
      label: 'Mobile Development',
      description: 'Android, iOS, Flutter & React Native',
      regex: /mobile|android|ios|flutter|react\s*native|kotlin|swift/,
    },
    {
      id: 'qa-automation',
      label: 'QA & Automation',
      description: 'Playwright, Selenium, SDET & API testing',
      regex: /\bqa\b|sdet|test|playwright|selenium|cypress|automation/,
    },
    {
      id: 'developer-other',
      label: 'General Development',
      description: 'Other software engineering profiles',
      regex: null,
    },
  ],
}

export function getCandidateSubCategory(candidate, bucket = null) {
  const resolvedBucket = bucket || getCandidateRoleBucket(candidate)
  const categories = ROLE_SUBCATEGORIES[resolvedBucket] || []
  if (categories.length === 0) return 'general'

  const roleText = String(candidate?.currentRole || '').toLowerCase()
  const skillsText = (candidate?.skills || []).join(' ').toLowerCase()

  // First match against current role title for highest precision
  for (const cat of categories) {
    if (cat.regex && cat.regex.test(roleText)) return cat.id
  }

  // Fallback to matching against skills
  for (const cat of categories) {
    if (cat.regex && cat.regex.test(skillsText)) return cat.id
  }

  return categories[categories.length - 1].id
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
