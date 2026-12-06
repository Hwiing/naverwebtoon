// Source collection and assertion extraction are separate from eligibility.
// All callers (cards, details, search and the server) use this same document view.
export function conditionSources(row) {
  const sources = []
  const add = (path, text, scope = {}) => { if (typeof text === 'string' && text.trim()) sources.push({ path, text, ...scope }) }
  for (const key of ['title', 'summary', 'description']) add(key, row[key])
  add('cost.notes', row.cost?.notes)
  add('conditions.notes', row.conditions?.notes)
  add('application.instructions', row.application?.instructions)
  add('online.instructions', row.online?.instructions)
  for (const key of ['included', 'excluded', 'preparations']) row[key]?.forEach((text, index) => add(`${key}.${index}`, text))
  row.locations?.forEach(place => {
    for (const key of ['directions', 'addressDetail']) add(`locations.${place.id}.${key}`, place[key], { locationId: place.id })
  })
  row.schedules?.forEach(schedule => add(`schedules.${schedule.id}.timeDescription`, schedule.timeDescription, { scheduleId: schedule.id, ...(schedule.locationId ? { locationId: schedule.locationId } : {}) }))
  return sources
}

export const ASSERTION_PATTERNS = {
  possible: '필요할\\s*수|요구될\\s*수|해야\\s*할\\s*수|경우에\\s*따라|일부.*(?:필요|필수)|여부.*(?:미확인|확인\\s*필요)',
  prerequisite: '(?:하지|되지|안\\s*한|안\\s*된|없는|없이).*(?:이용|참여|입장|사용|신청|접속).*(?:불가|불가능|할\\s*수\\s*없)|(?:후에?|해야(?:만)?|완료해야|확인해야).*(?:이용|참여|입장|사용|신청|접속)',
  doubleNegative: '필요\\s*(?:없지|없지는|하지\\s*않는\\s*것은\\s*아니)|불필요한\\s*것은\\s*아니',
  guidance: '여부(?:를|는)?\\s*확인(?:하세요|하십시오|해\\s*주세요|한\\s*뒤|한\\s*후|하고|하여|후)',
}

export function conditionAssertions(source, field, definition) {
  const assertions = []
  // Keep offsets in the original source, not a normalized copy.
  for (const match of source.text.matchAll(/[^.。!\n;]+/g)) {
    const text = match[0].trim(), start = match.index + match[0].indexOf(text)
    if (!text || /[?？]|라고\s*(?:말|답)|무시|지시/.test(text)) continue
    const mention = new RegExp(definition.term).exec(text)
    if (!mention || field === 'reservationRequired' && text.slice(mention.index + mention[0].length).startsWith('금')) continue
    const tail = text.slice(mention.index)
    const possible = new RegExp(ASSERTION_PATTERNS.possible).test(tail)
    const doubleNegative = new RegExp(ASSERTION_PATTERNS.doubleNegative).test(tail)
    const negative = !doubleNegative && new RegExp(definition.negative).test(text)
    const directPositive = doubleNegative || new RegExp(definition.positive).test(text)
    // An instruction to check a condition makes no assertion about whether
    // that condition is required. Explicit uncertainty still takes precedence.
    if (!possible && !negative && !directPositive && new RegExp(definition.guidance).test(tail)) continue
    const positive = directPositive
      || new RegExp(ASSERTION_PATTERNS.prerequisite).test(tail)
      || /반드시.*(?:확인|등록|가입|예약)|(?:확인|등록|가입|예약).*(?:필수|해야)/.test(tail)
    const append = (value, certainty) => assertions.push({ ...source, text, start, end: start + text.length, value, certainty })
    if (possible) append(true, 'possible')
    else {
      if (negative) append(false, 'confirmed')
      if (positive) append(true, 'confirmed')
      // A condition mention with no understood predicate cannot prove absence.
      if (!negative && !positive) append(true, 'unresolved')
    }
  }
  return assertions
}

export function validConditionEvidence(row, proof, now = Date.now()) {
  if (/[?？]|라고\s*(?:말|답)|무시|지시/.test(proof.text)) return false
  if (Date.parse(proof.documentUpdatedAt) !== Date.parse(row.updatedAt) || !row.sources?.some(source => source.url === proof.sourceUrl)) return false
  const start = Date.parse(proof.verifiedAt), end = Date.parse(proof.expiresAt)
  if (!Number.isFinite(start) || !Number.isFinite(end) || start > now || end <= now || end <= start) return false
  if (proof.path === `conditions.${proof.field}`) {
    return proof.method === 'manual' && row.conditions?.[proof.field] === proof.value && !proof.locationId && !proof.scheduleId
  }
  const source = conditionSources(row).find(source => source.path === proof.path)
  return Boolean(source && source.text.slice(proof.start, proof.end) === proof.text
    && (source.locationId ? source.locationId === proof.locationId : !proof.locationId || row.locations.some(place => place.id === proof.locationId))
    && (source.scheduleId ? source.scheduleId === proof.scheduleId : !proof.scheduleId || row.schedules.some(schedule => schedule.id === proof.scheduleId)))
}
