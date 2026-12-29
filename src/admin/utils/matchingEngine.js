function normalizeSkill(skill) {
  return String(skill || '').trim().toLowerCase()
}

export function evaluateCandidateMatch(candidate, requirement) {
  if (!candidate || !requirement) {
    return null
  }

  const candidateSkillsMap = new Map(
    (candidate.skills || []).map((s) => [normalizeSkill(s), s]),
  )

  const mandatorySkills = requirement.mandatorySkills || []
  const preferredSkills = requirement.preferredSkills || []

  const matchingMandatory = []
  const missingMandatory = []
  mandatorySkills.forEach((skill) => {
    if (candidateSkillsMap.has(normalizeSkill(skill))) {
      matchingMandatory.push(skill)
    } else {
      missingMandatory.push(skill)
    }
  })

  const matchingPreferred = []
  const missingPreferred = []
  preferredSkills.forEach((skill) => {
    if (candidateSkillsMap.has(normalizeSkill(skill))) {
      matchingPreferred.push(skill)
    } else {
      missingPreferred.push(skill)
    }
  })

  const mandatoryRatio =
    mandatorySkills.length === 0
      ? 1
      : matchingMandatory.length / mandatorySkills.length
  const preferredRatio =
    preferredSkills.length === 0
      ? 1
      : matchingPreferred.length / preferredSkills.length

  // Skill score: 70% mandatory weight, 30% preferred weight
  const skillScore = Math.round((mandatoryRatio * 0.7 + preferredRatio * 0.3) * 100)

  // Experience score
  const exp = Number(candidate.experienceYears) || 0
  const minExp = Number(requirement.experienceMin) || 0
  const maxExp = Number(requirement.experienceMax) || 99
  let experienceScore = 100
  let experienceFit = 'Ideal'
  if (exp < minExp) {
    const gap = minExp - exp
    experienceScore = Math.max(20, Math.round(100 - gap * 25))
    experienceFit = `${gap} yr below range`
  } else if (exp > maxExp) {
    const gap = exp - maxExp
    experienceScore = Math.max(55, Math.round(100 - gap * 10))
    experienceFit = `${gap} yr above range`
  }

  // Availability & notice period compatibility
  const noticeDays = Number(candidate.noticePeriodDays) || 0
  let availabilityScore
  let availabilityLabel
  if (noticeDays === 0) {
    availabilityScore = 100
    availabilityLabel = 'Immediate Joiner'
  } else if (noticeDays <= 15) {
    availabilityScore = 92
    availabilityLabel = `${noticeDays} days notice`
  } else if (noticeDays <= 30) {
    availabilityScore = 80
    availabilityLabel = `${noticeDays} days notice`
  } else if (noticeDays <= 60) {
    availabilityScore = 58
    availabilityLabel = `${noticeDays} days notice`
  } else {
    availabilityScore = 35
    availabilityLabel = `${noticeDays} days notice`
  }

  // Compensation check
  const expectedComp = Number(candidate.expectedMonthlyRate) || 0
  const maxComp = Number(requirement.compMax) || Infinity
  const meetsComp = expectedComp <= maxComp

  // Location / work mode check
  const isRemote = (requirement.workMode || '').toLowerCase() === 'remote'
  const sameLocation =
    isRemote ||
    (candidate.location || '').toLowerCase() ===
      (requirement.location || '').toLowerCase()

  // Weighted total score
  const totalScore = Math.round(
    skillScore * 0.55 + experienceScore * 0.25 + availabilityScore * 0.2,
  )

  const mandatoryEligible =
    missingMandatory.length === 0 && exp >= minExp && meetsComp

  return {
    totalScore,
    skillScore,
    experienceScore,
    experienceFit,
    availabilityScore,
    availabilityLabel,
    matchingSkills: [...matchingMandatory, ...matchingPreferred],
    missingSkills: [...missingMandatory, ...missingPreferred],
    matchingMandatory,
    missingMandatory,
    matchingPreferred,
    missingPreferred,
    meetsComp,
    meetsExperience: exp >= minExp && exp <= maxExp,
    meetsLocation: sameLocation,
    mandatoryEligible,
  }
}

export function findDuplicateCandidates(candidates) {
  const byEmail = new Map()
  const byPhone = new Map()
  const duplicateIds = new Set()
  const groups = []

  candidates.forEach((c) => {
    const email = (c.email || '').trim().toLowerCase()
    const phone = (c.phone || '').replace(/\D+/g, '').slice(-10)

    if (email) {
      if (!byEmail.has(email)) byEmail.set(email, [])
      byEmail.get(email).push(c)
    }
    if (phone && phone.length >= 10) {
      if (!byPhone.has(phone)) byPhone.set(phone, [])
      byPhone.get(phone).push(c)
    }
  })

  byEmail.forEach((list, email) => {
    if (list.length > 1) {
      list.forEach((c) => duplicateIds.add(c.id))
      groups.push({ reason: `Same email: ${email}`, candidates: list })
    }
  })

  byPhone.forEach((list, phone) => {
    if (list.length > 1) {
      const alreadySameGroup = list.every((c) => duplicateIds.has(c.id))
      if (!alreadySameGroup) {
        groups.push({ reason: `Same phone: ${phone}`, candidates: list })
      }
      list.forEach((c) => duplicateIds.add(c.id))
    }
  })

  return { duplicateIds, groups }
}
