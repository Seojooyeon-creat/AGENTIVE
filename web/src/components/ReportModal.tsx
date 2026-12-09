'use client'

import { useState, type FormEvent } from 'react'
import { toast } from 'sonner'
import { X, Flag, Loader2 } from 'lucide-react'
import { cn, REPORT_TYPES, type Notice, type ReportType } from '@/lib/utils'

type Props = {
  notice: Notice
  onClose: () => void
}

export default function ReportModal({ notice, onClose }: Props) {
  const [type, setType] = useState<ReportType>('분류 오류')
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ noticeId: notice.id, type, message }),
      })
      if (!res.ok) throw new Error((await res.json()).error)
      toast.success('신고가 접수됐어요. 확인 후 반영할게요.')
      onClose()
    } catch (e) {
      toast.error(e instanceof Error ? e.message : '신고에 실패했습니다.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />

      <form
        onSubmit={submit}
        className="relative bg-white w-full sm:max-w-md sm:mx-4 rounded-t-3xl sm:rounded-2xl shadow-2xl flex flex-col animate-slide-up"
      >
        <div className="flex items-start justify-between px-6 pt-5 pb-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center flex-shrink-0">
              <Flag className="w-5 h-5 text-red-500" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-gray-900">공지 오류 신고</h2>
              <p className="text-xs text-gray-400 mt-0.5 truncate">{notice.title}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg text-gray-400 hover:bg-gray-100" aria-label="닫기">
            <X className="w-5 h-5" />
          </button>
        </div>

        <fieldset className="px-6 pb-3 grid grid-cols-2 gap-2">
          <legend className="sr-only">신고 유형</legend>
          {REPORT_TYPES.map((t) => (
            <label
              key={t}
              className={cn(
                'flex items-center gap-2 px-3 py-2.5 rounded-xl border text-sm cursor-pointer transition-colors',
                type === t ? 'border-cnu-light bg-blue-50 text-cnu-blue font-semibold' : 'border-gray-200 text-gray-600'
              )}
            >
              <input type="radio" name="type" value={t} checked={type === t} onChange={() => setType(t)} className="accent-cnu-blue" />
              {t}
            </label>
          ))}
        </fieldset>

        <div className="px-6 pb-4">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={500}
            rows={3}
            placeholder="어떤 부분이 잘못됐는지 알려주세요 (선택)"
            className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm outline-none focus:bg-white focus:border-cnu-light focus:ring-2 focus:ring-cnu-light/20 resize-none placeholder:text-gray-400"
          />
        </div>

        <div className="px-6 pb-6">
          <button
            type="submit"
            disabled={busy}
            className="w-full flex items-center justify-center gap-2 bg-cnu-blue text-white text-sm font-semibold py-2.5 rounded-xl hover:bg-cnu-light disabled:opacity-50"
          >
            {busy && <Loader2 className="w-4 h-4 animate-spin" />}
            신고하기
          </button>
        </div>
      </form>
    </div>
  )
}
