import { useState, useEffect, useCallback, useMemo } from 'react'
import { BarChart2, TrendingDown, Loader2, Table2, AlertTriangle } from 'lucide-react'
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell,
} from 'recharts'
import { api } from '@/lib/api'
import type { Session, ConceptScore, Unit, SessionStats } from '@/types/api'
import styles from './AnalyticsDashboardPage.module.css'

interface UnitScoreRow {
  unitId: string
  title: string
  score: number
  questionCount: number
  uniqueStudentCount: number
  unresolvedRatio: number
  sessionCount: number
}

export default function AnalyticsDashboardPage() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [conceptScores, setConceptScores] = useState<ConceptScore[]>([])
  const [unitStatsMap, setUnitStatsMap] = useState<Record<string, { questionCount: number; uniqueStudentCount: number; answeredCount: number }>>({})
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [sortKey, setSortKey] = useState<'score' | 'title'>('score')
  const [sortAsc, setSortAsc] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [sessRaw, uRaw, csRaw] = await Promise.all([
        api.get<Session[] | { items: Session[] }>('/sessions').catch(() => []),
        api.get<Unit[] | { items: Unit[] }>('/units').catch(() => []),
        api.get<ConceptScore[] | { items: ConceptScore[] }>('/professors/me/concept-scores').catch(() => []),
      ])
      const sessList = Array.isArray(sessRaw) ? sessRaw : (sessRaw as { items: Session[] }).items ?? []
      const unitList = Array.isArray(uRaw) ? uRaw : (uRaw as { items: Unit[] }).items ?? []
      const csList = Array.isArray(csRaw) ? csRaw : (csRaw as { items: ConceptScore[] }).items ?? []
      setSessions(sessList)
      setUnits(unitList)
      setConceptScores(csList)

      const endedSessions = sessList.filter((s) => s.status === 'ENDED')
      const statsMap: Record<string, { questionCount: number; uniqueStudentCount: number; answeredCount: number }> = {}

      const statsResults = await Promise.allSettled(
        endedSessions.map((s) =>
          api.get<SessionStats>(`/sessions/${s.id}/stats`).then((st) => ({ sessionId: s.id, unitIds: s.unitIds, stats: st }))
        )
      )

      for (const r of statsResults) {
        if (r.status !== 'fulfilled') continue
        const { unitIds, stats } = r.value
        if (!unitIds?.length || !stats) continue
        for (const uid of unitIds) {
          if (!statsMap[uid]) statsMap[uid] = { questionCount: 0, uniqueStudentCount: 0, answeredCount: 0 }
          statsMap[uid].questionCount += stats.questionCount ?? 0
          statsMap[uid].uniqueStudentCount += stats.participantCount ?? 0
          statsMap[uid].answeredCount += stats.answeredCount ?? 0
        }
      }

      setUnitStatsMap(statsMap)
    } catch {
      // silent
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const unitMap = useMemo(() => {
    const map: Record<string, string> = {}
    for (const u of units) map[u.id] = u.title
    return map
  }, [units])

  const rows: UnitScoreRow[] = useMemo(() => {
    const allUnitIds = new Set([
      ...units.map((u) => u.id),
      ...conceptScores.map((cs) => cs.unitId),
    ])

    return Array.from(allUnitIds).map((uid) => {
      const cs = conceptScores.find((c) => c.unitId === uid)
      const aggStats = unitStatsMap[uid]
      const linkedSessions = sessions.filter((s) => s.unitIds?.includes(uid))
      const qCount = cs?.questionCount ?? aggStats?.questionCount ?? 0
      const sCount = cs?.uniqueStudentCount ?? aggStats?.uniqueStudentCount ?? 0
      const answered = aggStats?.answeredCount ?? 0
      const unresolvedRatio = cs?.unresolvedRatio ?? (qCount > 0 ? (qCount - answered) / qCount : 0)
      return {
        unitId: uid,
        title: unitMap[uid] ?? uid,
        score: cs?.score ?? 0,
        questionCount: qCount,
        uniqueStudentCount: sCount,
        unresolvedRatio,
        sessionCount: linkedSessions.length,
      }
    })
  }, [units, conceptScores, unitStatsMap, sessions, unitMap])

  const filteredRows = useMemo(() => {
    let r = rows
    if (search) {
      const q = search.toLowerCase()
      r = r.filter((row) => row.title.toLowerCase().includes(q))
    }
    r = [...r].sort((a, b) => {
      const av = a[sortKey]
      const bv = b[sortKey]
      if (typeof av === 'string') return sortAsc ? (av as string).localeCompare(bv as string) : (bv as string).localeCompare(av as string)
      return sortAsc ? (av as number) - (bv as number) : (bv as number) - (av as number)
    })
    return r
  }, [rows, search, sortKey, sortAsc])

  const weakest = useMemo(() => [...rows].sort((a, b) => a.score - b.score).slice(0, 5), [rows])

  const avgScore = useMemo(() => {
    if (rows.length === 0) return 0
    return Math.round(rows.reduce((s, r) => s + r.score, 0) / rows.length)
  }, [rows])

  const totalQuestions = useMemo(() => rows.reduce((s, r) => s + r.questionCount, 0), [rows])
  const totalStudents = useMemo(() => rows.reduce((s, r) => s + r.uniqueStudentCount, 0), [rows])

  const endedSessions = useMemo(() => sessions.filter((s) => s.status === 'ENDED'), [sessions])

  const handleSort = (key: typeof sortKey) => {
    if (sortKey === key) {
      setSortAsc(!sortAsc)
    } else {
      setSortKey(key)
      setSortAsc(key === 'title')
    }
  }

  const scoreColor = (score: number) => {
    if (score < 40) return 'var(--color-danger)'
    if (score < 70) return 'var(--color-warning-solid)'
    return 'var(--color-primary)'
  }

  const scoreBadgeClass = (score: number) => {
    if (score < 40) return styles.scoreLow
    if (score < 70) return styles.scoreMid
    return styles.scoreOk
  }

  if (loading) {
    return (
      <div className={styles.loadingCenter}>
        <Loader2 size={32} className={styles.spinner} color="var(--color-primary)" />
      </div>
    )
  }

  if (rows.length === 0) {
    return (
      <div className={styles.page}>
        <div className={styles.headerRow}>
          <h2 className={styles.title}>학습 분석</h2>
        </div>
        <div className={styles.emptyState}>
          <AlertTriangle size={32} />
          <p style={{ marginTop: 'var(--space-3)' }}>아직 분석할 데이터가 없습니다. 수업을 진행하면 이해도 데이터가 쌓입니다.</p>
        </div>
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <div className={styles.headerRow}>
        <h2 className={styles.title}>학습 분석</h2>
      </div>

      <div className={styles.kpiGrid}>
        <div className={styles.kpiCard}>
          <div className={styles.kpiLabel}>전체 평균 이해도</div>
          <div className={`${styles.kpiValue} ${styles.kpiHighlight}`}>{avgScore}점</div>
          <div className={styles.kpiSub}>{rows.length}개 단원 기준</div>
        </div>
        <div className={styles.kpiCard}>
          <div className={styles.kpiLabel}>가장 취약한 단원</div>
          <div className={`${styles.kpiValue} ${styles.kpiWarning}`}>
            {weakest[0]?.title ?? '-'}
          </div>
          <div className={styles.kpiSub}>{weakest[0]?.score ?? 0}점</div>
        </div>
        <div className={styles.kpiCard}>
          <div className={styles.kpiLabel}>총 질문 수</div>
          <div className={styles.kpiValue}>{totalQuestions || '—'}</div>
          <div className={styles.kpiSub}>전체 단원 합계</div>
        </div>
        <div className={styles.kpiCard}>
          <div className={styles.kpiLabel}>총 참여 학생</div>
          <div className={styles.kpiValue}>{totalStudents || '—'}</div>
          <div className={styles.kpiSub}>완료된 수업 {endedSessions.length}회</div>
        </div>
      </div>

      <div className={styles.mainGrid}>
        <div className={styles.panel}>
          <h3 className={styles.panelTitle}>
            <BarChart2 size={16} />
            단원별 이해도 (낮은 순)
          </h3>
          {weakest.length > 0 ? (
            <ResponsiveContainer width="100%" height={Math.max(weakest.length * 48, 180)}>
              <BarChart data={weakest} layout="vertical" margin={{ top: 0, right: 8, bottom: 0, left: 0 }}>
                <XAxis type="number" domain={[0, 100]} hide />
                <YAxis
                  type="category"
                  dataKey="title"
                  width={100}
                  tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  contentStyle={{
                    background: 'var(--color-surface)',
                    border: '1px solid var(--color-border)',
                    borderRadius: 'var(--radius-md)',
                    fontSize: 13,
                  }}
                  formatter={(value) => [`${value}점`, '이해도']}
                />
                <Bar dataKey="score" radius={[0, 4, 4, 0]} maxBarSize={20}>
                  {weakest.map((entry, i) => (
                    <Cell key={`${entry.unitId}-${i}`} fill={scoreColor(entry.score)} fillOpacity={0.8} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div className={styles.emptyState}>데이터 없음</div>
          )}
        </div>

        <div className={styles.panel}>
          <h3 className={styles.panelTitle}>
            <TrendingDown size={16} />
            취약 단원 Top 5
          </h3>
          {weakest.map((item, i) => (
            <div key={`${item.unitId}-${i}`} className={styles.insightItem}>
              <div className={styles.insightRank}>{i + 1}</div>
              <div className={styles.insightInfo}>
                <div className={styles.insightName}>{item.title}</div>
                <div className={styles.insightMeta}>
                  {item.questionCount ? `질문 ${item.questionCount}개` : ''}
                  {item.questionCount && item.uniqueStudentCount ? ' · ' : ''}
                  {item.uniqueStudentCount ? `${item.uniqueStudentCount}명` : ''}
                  {!item.questionCount && !item.uniqueStudentCount ? `이해도 ${item.score}점` : ''}
                </div>
              </div>
              <div className={styles.insightBar}>
                <div
                  className={styles.insightBarFill}
                  style={{
                    width: `${Math.min(item.score, 100)}%`,
                    background: scoreColor(item.score),
                  }}
                />
              </div>
              <div className={styles.insightValue} style={{ color: scoreColor(item.score) }}>
                {item.score}점
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className={styles.tableSection}>
        <div className={styles.tableHeader}>
          <h3 className={styles.tableTitle}>
            <Table2 size={16} />
            전체 단원 세부 데이터
          </h3>
          <input
            className={styles.searchInput}
            placeholder="단원 이름 검색"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th onClick={() => handleSort('title')}>
                  단원명 {sortKey === 'title' ? (sortAsc ? '↑' : '↓') : ''}
                </th>
                <th onClick={() => handleSort('score')}>
                  이해도 {sortKey === 'score' ? (sortAsc ? '↑' : '↓') : ''}
                </th>
                <th>질문 수</th>
                <th>관련 학생</th>
                <th>미해결 비율</th>
                <th>수업 횟수</th>
              </tr>
            </thead>
            <tbody>
              {filteredRows.map((row) => (
                <tr key={row.unitId}>
                  <td>{row.title}</td>
                  <td>
                    <span className={`${styles.scoreBadge} ${scoreBadgeClass(row.score)}`}>
                      {row.score}점
                    </span>
                  </td>
                  <td>{row.questionCount || '—'}</td>
                  <td>{row.uniqueStudentCount ? `${row.uniqueStudentCount}명` : '—'}</td>
                  <td>{row.unresolvedRatio ? `${Math.round(row.unresolvedRatio * 100)}%` : '—'}</td>
                  <td>{row.sessionCount}회</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
