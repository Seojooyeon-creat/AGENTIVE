import { type ClassValue, clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export type Notice = {
  id: string
  source: string
  title: string
  url: string
  date: string | null
  summary: string | null
  apply_start: string | null
  apply_deadline: string | null
  activity_start: string | null
  activity_end: string | null
  matched_keywords: string[] | null
  posted_at: string
}

export type CalendarEventDates = {
  start: string
  end: string
  isAllDay: boolean
}

export function parseCalendarDates(notice: Notice): CalendarEventDates {
  const fallback = notice.posted_at.slice(0, 10)

  if (notice.date) {
    // "신청기간 2025.03.01 ~ 2025.03.15" 형식 파싱
    const rangeMatch = notice.date.match(
      /(\d{4})[.\-](\d{1,2})[.\-](\d{1,2})\s*~\s*(\d{4})[.\-](\d{1,2})[.\-](\d{1,2})/
    )
    if (rangeMatch) {
      const [, sy, sm, sd, ey, em, ed] = rangeMatch
      const start = `${sy}-${sm.padStart(2, '0')}-${sd.padStart(2, '0')}`
      const endDate = new Date(`${ey}-${em.padStart(2, '0')}-${ed.padStart(2, '0')}`)
      endDate.setDate(endDate.getDate() + 1)
      const end = endDate.toISOString().slice(0, 10)
      return { start, end, isAllDay: true }
    }

    // 단일 날짜 "2025.03.15" 형식 파싱
    const singleMatch = notice.date.match(/(\d{4})[.\-](\d{1,2})[.\-](\d{1,2})/)
    if (singleMatch) {
      const [, y, m, d] = singleMatch
      const start = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
      const endDate = new Date(start)
      endDate.setDate(endDate.getDate() + 1)
      return { start, end: endDate.toISOString().slice(0, 10), isAllDay: true }
    }
  }

  const endDate = new Date(fallback)
  endDate.setDate(endDate.getDate() + 1)
  return { start: fallback, end: endDate.toISOString().slice(0, 10), isAllDay: true }
}

export type SourceMeta = {
  label: string
  color: string
  badgeClass: string
}

/** 공지 카테고리. source의 "-" 앞 prefix로 매칭 (크롤러 출처 = src/main.py SOURCE_CONFIGS 키). */
export const CATEGORIES = [
  { label: '장학', source: '포털', color: '#2563EB', badgeClass: 'bg-blue-100 text-blue-700 border-blue-200' },
  { label: '비교과', source: '비교과', color: '#EA580C', badgeClass: 'bg-orange-100 text-orange-700 border-orange-200' },
  { label: '학과 공지', source: '학과', color: '#059669', badgeClass: 'bg-emerald-100 text-emerald-700 border-emerald-200' },
  { label: '소프트웨어중심대학사업단', source: '소중대', color: '#9333EA', badgeClass: 'bg-violet-100 text-violet-700 border-violet-200' },
] as const

export type CategoryLabel = (typeof CATEGORIES)[number]['label']

export function getCategory(source: string) {
  return CATEGORIES.find((c) => source.split('-')[0] === c.source)
}

export function getSourceMeta(source: string): SourceMeta {
  const c = getCategory(source)
  if (c) return { label: c.label, color: c.color, badgeClass: c.badgeClass }
  // 새 크롤러 출처가 CATEGORIES에 없으면 여기로 → 위 목록에 추가할 것
  return { label: '기타', color: '#6B7280', badgeClass: 'bg-gray-100 text-gray-600 border-gray-200' }
}

export function isExpired(notice: Notice): boolean {
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  if (notice.apply_deadline) {
    return new Date(notice.apply_deadline) < today
  }

  // apply_deadline이 없으면 date 텍스트에서 종료일 파싱
  // 예: "신청기간 2026.04.22 00:00~2026.04.28 23:59"
  if (notice.date) {
    const match = notice.date.match(/~\s*(\d{4})[.\-](\d{1,2})[.\-](\d{1,2})/)
    if (match) {
      const [, y, m, d] = match
      const deadline = new Date(`${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`)
      return deadline < today
    }
  }

  return false
}

export function formatPeriod(start: string | null, end: string | null): string | null {
  if (!start && !end) return null
  const fmt = (iso: string) => iso.replace(/-/g, '.')
  if (start && end) return `${fmt(start)} ~ ${fmt(end)}`
  if (start) return `${fmt(start)} ~`
  return `~ ${fmt(end!)}`
}

export function formatDisplayDate(date: string | null, postedAt: string): string {
  if (date) {
    // "신청기간 2026.04.22 00:00~2026.04.28 23:59" → "2026.04.22 ~ 2026.04.28"
    const cleaned = date
      .replace(/신청기간\s*/g, '')
      .replace(/\s*\d{2}:\d{2}/g, '')   // 시간 제거
      .replace(/~/g, '~')
      .trim()
    return cleaned
  }
  return new Date(postedAt).toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

type CalendarDraft = {
  notice: Notice
  title: string
  startDate: string
  endDate: string
}

function nextDay(iso: string): string {
  const d = new Date(iso)
  d.setDate(d.getDate() + 1)
  return d.toISOString().slice(0, 10)
}

export function buildCalendarDrafts(notice: Notice): CalendarDraft[] {
  // 활동 기간 이벤트
  if (notice.activity_start || notice.activity_end) {
    const start = notice.activity_start ?? notice.activity_end!
    const end = notice.activity_end
      ? nextDay(notice.activity_end)
      : nextDay(notice.activity_start!)
    return [{ notice, title: notice.title, startDate: start, endDate: end }]
  }

  // 활동 기간 없으면 기존 date 필드로 폴백
  const { start, end } = parseCalendarDates(notice)
  return [{ notice, title: notice.title, startDate: start, endDate: end }]
}

/** 신청 기간 [시작, 마감] (YYYY-MM-DD). 한쪽만 있으면 그 하루로, 없으면 date 텍스트에서 파싱. */
export function getApplyPeriod(notice: Notice): [string, string] | null {
  const s = notice.apply_start?.slice(0, 10)
  const e = notice.apply_deadline?.slice(0, 10)
  if (s || e) return [s ?? e!, e ?? s!]
  const m = notice.date?.match(
    /(\d{4})[.\-](\d{1,2})[.\-](\d{1,2}).*?~\s*(\d{4})[.\-](\d{1,2})[.\-](\d{1,2})/
  )
  if (!m) return null
  const iso = (y: string, mo: string, d: string) => `${y}-${mo.padStart(2, '0')}-${d.padStart(2, '0')}`
  return [iso(m[1], m[2], m[3]), iso(m[4], m[5], m[6])]
}

/** 신고 유형. supabase_schema.sql notice_reports.type CHECK와 맞출 것 */
export const REPORT_TYPES = ['분류 오류', '요약 오류', '링크 오류', '기타'] as const
export type ReportType = (typeof REPORT_TYPES)[number]
