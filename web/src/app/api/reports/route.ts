import { NextRequest, NextResponse } from 'next/server'
import { getToken } from 'next-auth/jwt'
import { createClient } from '@supabase/supabase-js'
import { REPORT_TYPES } from '@/lib/utils'

/** 공지 오류 신고. 로그인 필요. 관리자 페이지에서 조회. */

export const dynamic = 'force-dynamic'

export async function POST(req: NextRequest) {
  const token = await getToken({ req, secret: process.env.NEXTAUTH_SECRET })
  if (!token?.email) return NextResponse.json({ error: '로그인이 필요합니다.' }, { status: 401 })

  const { noticeId, type, message } = await req.json().catch(() => ({}))
  const text = typeof message === 'string' ? message.trim().slice(0, 500) : ''
  if (typeof noticeId !== 'string' || !noticeId || !REPORT_TYPES.includes(type)) {
    return NextResponse.json({ error: '잘못된 요청입니다.' }, { status: 400 })
  }

  const { error } = await createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
    .from('notice_reports')
    .insert({ notice_id: noticeId, user_id: token.email, type, message: text || null })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
