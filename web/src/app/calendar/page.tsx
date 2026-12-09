'use client'

import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  addMonths, eachDayOfInterval, endOfMonth, endOfWeek, format,
  isSameMonth, startOfMonth, startOfWeek,
} from 'date-fns'
import { ChevronLeft, ChevronRight, ExternalLink } from 'lucide-react'
import Header from '@/components/Header'
import { cn, getApplyPeriod, getSourceMeta, type Notice } from '@/lib/utils'
import { useLocalStorage } from '@/lib/useLocalStorage'

type Item = { notice: Notice; start: string; end: string }

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토']
const MAX_CHIPS = 3

export default function CalendarPage() {
  const [notices, setNotices] = useState<Notice[]>([])
  const [loading, setLoading] = useState(true)
  const [month, setMonth] = useState(() => startOfMonth(new Date()))
  const todayKey = format(new Date(), 'yyyy-MM-dd')
  const [selectedDay, setSelectedDay] = useState(todayKey)
  const [readList, setReadList] = useLocalStorage<string[]>('agentive:read', []) // 공지 목록과 공유

  useEffect(() => {
    // ponytail: 최근 300건만. 오래된 달까지 보려면 API에 기간 필터 추가
    fetch('/api/notices?limit=300')
      .then((res) => (res.ok ? res.json() : Promise.reject()))
      .then(setNotices)
      .catch(() => toast.error('공지 목록을 불러오는 데 실패했습니다.'))
      .finally(() => setLoading(false))
  }, [])

  const items = useMemo<Item[]>(
    () =>
      notices.flatMap((notice) => {
        const p = getApplyPeriod(notice)
        return p ? [{ notice, start: p[0], end: p[1] }] : []
      }).sort((a, b) => a.end.localeCompare(b.end)), // 마감 임박 순
    [notices]
  )

  const days = useMemo(
    () => eachDayOfInterval({ start: startOfWeek(month), end: endOfWeek(endOfMonth(month)) }),
    [month]
  )

  // YYYY-MM-DD 문자열 비교라 타임존 영향 없음
  const itemsOn = (key: string) => items.filter((i) => i.start <= key && key <= i.end)
  const selectedItems = itemsOn(selectedDay)

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Header />

      <main className="flex-1 max-w-6xl mx-auto w-full px-4 sm:px-6 py-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-xl font-extrabold text-gray-900 tracking-tight">공지 캘린더</h1>
            <p className="text-sm text-gray-400 mt-0.5">
              신청 기간이 있는 공지 {items.length}개를 달력에 표시합니다.
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setMonth((m) => addMonths(m, -1))}
              aria-label="이전 달"
              className="p-2 rounded-lg hover:bg-gray-200 text-gray-600"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              onClick={() => { setMonth(startOfMonth(new Date())); setSelectedDay(todayKey) }}
              className="px-3 py-1.5 text-sm font-semibold text-gray-800 rounded-lg hover:bg-gray-200 tabular-nums"
            >
              {format(month, 'yyyy.MM')}
            </button>
            <button
              onClick={() => setMonth((m) => addMonths(m, 1))}
              aria-label="다음 달"
              className="p-2 rounded-lg hover:bg-gray-200 text-gray-600"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className={cn('bg-white rounded-2xl border border-gray-100 overflow-hidden', loading && 'opacity-50')}>
          <div className="grid grid-cols-7 border-b border-gray-100">
            {WEEKDAYS.map((w, i) => (
              <div
                key={w}
                className={cn(
                  'py-2 text-center text-xs font-semibold',
                  i === 0 ? 'text-red-400' : i === 6 ? 'text-blue-400' : 'text-gray-400'
                )}
              >
                {w}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7">
            {days.map((day) => {
              const key = format(day, 'yyyy-MM-dd')
              const dayItems = itemsOn(key)
              return (
                <button
                  key={key}
                  onClick={() => setSelectedDay(key)}
                  className={cn(
                    'min-h-[72px] sm:min-h-[104px] p-1 sm:p-1.5 border-b border-r border-gray-50 text-left align-top flex flex-col gap-0.5 hover:bg-blue-50/40 transition-colors',
                    !isSameMonth(day, month) && 'bg-gray-50/60 text-gray-300',
                    selectedDay === key && 'bg-blue-50 ring-2 ring-inset ring-cnu-light/40'
                  )}
                >
                  <span
                    className={cn(
                      'text-xs font-semibold w-6 h-6 flex items-center justify-center rounded-full',
                      key === todayKey && 'bg-cnu-blue text-white'
                    )}
                  >
                    {day.getDate()}
                  </span>
                  {/* 모바일: 점, 데스크톱: 제목 칩 */}
                  <div className="flex flex-wrap gap-0.5 sm:hidden">
                    {dayItems.slice(0, 4).map((i) => (
                      <span
                        key={i.notice.id}
                        className="w-1.5 h-1.5 rounded-full"
                        style={{ background: getSourceMeta(i.notice.source).color }}
                      />
                    ))}
                  </div>
                  <div className="hidden sm:flex flex-col gap-0.5 w-full">
                    {dayItems.slice(0, MAX_CHIPS).map((i) => (
                      <span
                        key={i.notice.id}
                        className={cn(
                          'truncate text-[11px] leading-4 px-1 rounded text-white',
                          i.end === key && 'font-bold'
                        )}
                        style={{ background: getSourceMeta(i.notice.source).color }}
                        title={i.notice.title}
                      >
                        {i.end === key && '마감 '}
                        {i.notice.title}
                      </span>
                    ))}
                    {dayItems.length > MAX_CHIPS && (
                      <span className="text-[11px] text-gray-400 px-1">+{dayItems.length - MAX_CHIPS}</span>
                    )}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        <section className="mt-6">
          <h2 className="text-sm font-bold text-gray-700 mb-3">
            {selectedDay.replace(/-/g, '.')} 신청 가능한 공지 {selectedItems.length}개
          </h2>
          {selectedItems.length === 0 ? (
            <p className="text-sm text-gray-400">이 날짜에 신청 기간인 공지가 없습니다.</p>
          ) : (
            <ul className="space-y-2">
              {selectedItems.map(({ notice, start, end }) => {
                const meta = getSourceMeta(notice.source)
                return (
                  <li key={notice.id}>
                    <a
                      href={notice.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setReadList((p) => (p.includes(notice.id) ? p : [...p, notice.id]))}
                      className="flex items-center gap-3 bg-white border border-gray-100 rounded-xl px-4 py-3 hover:border-cnu-light/50 transition-colors"
                    >
                      <span className="w-1 self-stretch rounded-full" style={{ background: meta.color }} />
                      <div className="flex-1 min-w-0">
                        <p className={cn('text-sm font-semibold truncate', readList.includes(notice.id) ? 'text-gray-500' : 'text-gray-900')}>{notice.title}</p>
                        <p className="text-xs text-gray-400 mt-0.5 tabular-nums">
                          {meta.label} · {start.replace(/-/g, '.')} ~ {end.replace(/-/g, '.')}
                          {end === selectedDay && <span className="ml-1.5 text-red-500 font-bold">마감일</span>}
                        </p>
                      </div>
                      <ExternalLink className="w-4 h-4 text-gray-300 flex-shrink-0" />
                    </a>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </main>
    </div>
  )
}
