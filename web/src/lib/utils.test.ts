// 실행: npm test  (tsc로 컴파일 후 node 내장 테스트 러너)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { CATEGORIES, REPORT_TYPES, getApplyPeriod, getCategory, getSourceMeta, type Notice } from './utils'

const ROOT = join(__dirname, '..', '..', '..') // .test-out/lib → 저장소 루트

const notice = (over: Partial<Notice>): Notice => ({
  id: 'x', source: '학과-학부공지', title: 't', url: 'u', date: null, summary: null,
  apply_start: null, apply_deadline: null, activity_start: null, activity_end: null,
  matched_keywords: null, posted_at: '2026-12-01T00:00:00Z', ...over,
})

test('getApplyPeriod: 시작·마감 둘 다', () => {
  assert.deepEqual(getApplyPeriod(notice({ apply_start: '2026-12-01', apply_deadline: '2026-12-10' })), ['2026-12-01', '2026-12-10'])
})

test('getApplyPeriod: 한쪽만 있으면 그 하루', () => {
  assert.deepEqual(getApplyPeriod(notice({ apply_deadline: '2026-12-10' })), ['2026-12-10', '2026-12-10'])
  assert.deepEqual(getApplyPeriod(notice({ apply_start: '2026-12-01' })), ['2026-12-01', '2026-12-01'])
})

test('getApplyPeriod: 타임스탬프는 날짜만', () => {
  assert.deepEqual(
    getApplyPeriod(notice({ apply_start: '2026-12-01T09:00:00+09:00', apply_deadline: '2026-12-10T23:59:00+09:00' })),
    ['2026-12-01', '2026-12-10']
  )
})

test('getApplyPeriod: date 텍스트 폴백 (한 자리 월/일 패딩)', () => {
  assert.deepEqual(
    getApplyPeriod(notice({ date: '신청기간 2026.4.1 00:00~2026.04.28 23:59' })),
    ['2026-04-01', '2026-04-28']
  )
})

test('getApplyPeriod: 기간 정보 없으면 null', () => {
  assert.equal(getApplyPeriod(notice({})), null)
  assert.equal(getApplyPeriod(notice({ date: '26.06.20' })), null) // 단일 게시일은 기간 아님
})

test('getCategory: 실제 출처 4종이 모두 카테고리에 연결됨', () => {
  assert.equal(getCategory('포털-장학공지')?.label, '장학')
  assert.equal(getCategory('비교과-개인')?.label, '비교과')
  assert.equal(getCategory('학과-학부공지')?.label, '학과 공지')
  assert.equal(getCategory('소중대-소중대공지')?.label, '소프트웨어중심대학사업단')
})

test('getCategory: prefix가 정확히 일치할 때만 매칭', () => {
  assert.equal(getCategory('학과공지-x'), undefined)
  assert.equal(getSourceMeta('새출처-게시판').label, '기타')
})

test('카테고리 색이 모두 다름 (캘린더 구분용)', () => {
  assert.equal(new Set(CATEGORIES.map((c) => c.color)).size, CATEGORIES.length)
})

test('CATEGORIES가 크롤러 출처(main.py SOURCE_CONFIGS)를 모두 덮음', () => {
  const main = readFileSync(join(ROOT, 'src', 'main.py'), 'utf8')
  const block = main.slice(main.indexOf('SOURCE_CONFIGS = {'), main.indexOf('}', main.indexOf('SOURCE_CONFIGS = {')))
  const keys = Array.from(block.matchAll(/"([^"]+)":\s*SourceConfig/g), (m) => m[1])
  assert.ok(keys.length > 0)
  assert.deepEqual(keys.filter((k) => !CATEGORIES.some((c) => c.source === k)), [])
})

test('REPORT_TYPES가 DB CHECK 제약과 일치', () => {
  const sql = readFileSync(join(ROOT, 'supabase_schema.sql'), 'utf8')
  const check = sql.match(/type TEXT NOT NULL CHECK \(type IN \(([^)]+)\)\)/)?.[1] ?? ''
  assert.deepEqual(Array.from(check.matchAll(/'([^']+)'/g), (m) => m[1]), [...REPORT_TYPES])
})
