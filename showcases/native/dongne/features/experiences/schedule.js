// Public availability is derived per schedule so one closed branch cannot hide an open branch.
export function getScheduleStatus(experience, schedule, now = Date.now()) {
  if (experience.publicationStatus !== 'published') return experience.publicationStatus
  if (schedule.experiencePeriod.endsAt && Date.parse(schedule.experiencePeriod.endsAt) <= now) return 'ended'
  if (schedule.applicationPeriod.endsAt && Date.parse(schedule.applicationPeriod.endsAt) <= now) return 'closed'
  if (['paused', 'full', 'closed'].includes(schedule.availability)) return schedule.availability
  if (schedule.remaining === 0) return 'full'
  if (schedule.availability === 'unknown') return 'needs_verification'
  if (schedule.type !== 'always' && !schedule.experiencePeriod.startsAt && !(schedule.type === 'recurring' && schedule.weekdays.length && schedule.timeDescription)) return 'needs_verification'
  if (schedule.applicationPeriod.startsAt && Date.parse(schedule.applicationPeriod.startsAt) > now) return 'upcoming'
  if (schedule.applicationPeriod.endsAt && Date.parse(schedule.applicationPeriod.endsAt) - now <= 3 * 86400000) return 'closing_soon'
  return 'open'
}

export function getDateWindow(type, date, now = Date.now()) {
  const day = 86400000
  const kst = new Date(now + 9 * 3600000)
  const today = Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate()) - 9 * 3600000
  const weekday = kst.getUTCDay() || 7
  const monday = today - (weekday - 1) * day
  if(type==='month'&&/^\d{4}-\d{2}-\d{2}$/.test(date||'')){const [y,m]=date.split('-').map(Number);return [Date.UTC(y,m-1,1)-9*3600000,Date.UTC(y,m,1)-9*3600000]}
  if (type === 'today') return [today, today + day]
  if (type === 'week') return [today, monday + 7 * day]
  if (type === 'weekend') return [Math.max(today, monday + 5 * day), monday + 7 * day]
  if (type === 'next_week') return [monday + 7 * day, monday + 14 * day]
  if (type === 'custom' && /^\d{4}-\d{2}-\d{2}$/.test(date || '')) {
    const start = Date.parse(`${date}T00:00:00+09:00`)
    if (Number.isFinite(start)) return [start, start + day]
  }
  return null
}
