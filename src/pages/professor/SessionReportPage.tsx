import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ChevronLeft, BarChart3, Download, Sparkles,
  Brain, Loader2, FileText, ChevronRight, AlertTriangle,
} from 'lucide-react'
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
} from 'recharts'
import { api } from '@/lib/api'
import { exportElementToPdf } from '@/lib/pdfExport'
import { containsProfanity, isGreetingOrNoise } from '@/lib/profanityFilter'
import type {
  Session, SessionStats, TimelinePoint, TopCluster,
  PriorConcept, SessionReport, Job,
} from '@/types/api'
import styles from './SessionReportPage.module.css'

export default function SessionReportPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()

  const [session, setSession] = useState<Session | null>(null)
  const [stats, setStats] = useState<SessionStats | null>(null)
  const [timeline, setTimeline] = useState<TimelinePoint[]>([])
  const [clusters, setClusters] = useState<TopCluster[]>([])
  const [priorConcepts, setPriorConcepts] = useState<PriorConcept[]>([])
  const [report, setReport] = useState<SessionReport | null>(null)
  const [loading, setLoading] = useState(true)
  const [reportError, setReportError] = useState(false)
  const [pdfLoading, setPdfLoading] = useState(false)
  const [reportGenerating, setReportGenerating] = useState(false)
  const [reportGenStatus, setReportGenStatus] = useState<string | null>(null)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const reportPageRef = useRef<HTMLDivElement>(null)

  const load = useCallback(async () => {
    if (!sessionId) return
    setLoading(true)
    try {
      const [sess, st, tl, cl, pc] = await Promise.all([
        api.get<Session>(`/sessions/${sessionId}`),
        api.get<SessionStats>(`/sessions/${sessionId}/stats`).catch(() => null),
        api.get<TimelinePoint[]>(`/sessions/${sessionId}/timeline`).catch(() => []),
        api.get<{ items: TopCluster[] }>(`/sessions/${sessionId}/clusters/top?limit=5`).catch(() => ({ items: [] })),
        api.get<PriorConcept[]>(`/sessions/${sessionId}/prior-concepts`).catch(() => []),
      ])
      setSession(sess)
      setStats(st)
      setTimeline(Array.isArray(tl) ? tl : [])
      setClusters(cl.items ?? [])
      setPriorConcepts(Array.isArray(pc) ? pc : [])

      try {
        const r = await api.get<SessionReport>(`/sessions/${sessionId}/report`)
        setReport(r)
      } catch {
        setReportError(true)
      }
    } catch {
      // session not found
    } finally {
      setLoading(false)
    }
  }, [sessionId])

  useEffect(() => { load() }, [load])
  useEffect(() => () => { if (pollRef.current) clearInterval(pollRef.current) }, [])

  const handleGenerateReport = async () => {
    if (!sessionId) return
    setReportGenerating(true)
    setReportGenStatus('리포트 생성 요청 중...')
    try {
      const job = await api.post<Job>(`/sessions/${sessionId}/report`)
      setReportGenStatus('AI가 리포트를 생성하고 있습니다...')

      pollRef.current = setInterval(async () => {
        try {
          const j = await api.get<Job>(`/jobs/${job.jobId}`)
          if (j.status === 'DONE') {
            if (pollRef.current) clearInterval(pollRef.current)
            setReportGenStatus(null)
            setReportGenerating(false)
            setReportError(false)
            const r = await api.get<SessionReport>(`/sessions/${sessionId}/report`).catch(() => null)
            if (r) {
              setReport(r)
              setTimeout(() => {
                if (reportPageRef.current) {
                  exportElementToPdf(reportPageRef.current, `리포트_${session?.title ?? sessionId}.pdf`).catch(() => {})
                }
              }, 500)
            }
          } else if (j.status === 'FAILED') {
            if (pollRef.current) clearInterval(pollRef.current)
            setReportGenStatus(null)
            setReportGenerating(false)
            alert('리포트 생성에 실패했습니다.')
          }
        } catch {
          if (pollRef.current) clearInterval(pollRef.current)
          setReportGenStatus(null)
          setReportGenerating(false)
        }
      }, 2000)
    } catch {
      setReportGenStatus(null)
      setReportGenerating(false)
      alert('리포트 생성 요청에 실패했습니다.')
    }
  }

  const filteredClusters = clusters.filter((c) => !containsProfanity(c.title) && !isGreetingOrNoise(c.title))

  const scoreColor = (score: number) => {
    if (score < 40) return styles.priorScoreLow
    if (score < 70) return styles.priorScoreMid
    return styles.priorScoreOk
  }

  const scoreBg = (score: number) => {
    if (score < 40) return 'var(--color-danger)'
    if (score < 70) return 'var(--color-warning)'
    return 'var(--color-success)'
  }

  if (loading) {
    return (
      <div className={styles.loadingCenter}>
        <Loader2 size={32} className={styles.spinner} color="var(--color-primary)" />
      </div>
    )
  }

  if (!session) {
    return (
      <div className={styles.page}>
        <p style={{ textAlign: 'center', color: 'var(--color-text-muted)', padding: 'var(--space-12)' }}>
          세션을 찾을 수 없습니다.
        </p>
      </div>
    )
  }

  return (
    <div className={styles.page} ref={reportPageRef}>
      <button className={styles.backLink} onClick={() => navigate('/professor/dashboard')}>
        <ChevronLeft size={16} />
        대시보드로 돌아가기
      </button>

      <div className={styles.header}>
        <div className={styles.titleRow}>
          <h1 className={styles.title}>{session.title}</h1>
          <span className={styles.badgeEnded}>종료됨</span>
        </div>
        <div className={styles.scheduledAt}>
          {new Date(session.scheduledAt).toLocaleString('ko-KR')}
        </div>
      </div>

      {stats && (
        <div className={styles.kpiGrid}>
          <div className={styles.kpiCard}>
            <div className={styles.kpiValue}>{stats.participantCount}</div>
            <div className={styles.kpiLabel}>참여 학생</div>
          </div>
          <div className={styles.kpiCard}>
            <div className={styles.kpiValue}>{stats.questionCount}</div>
            <div className={styles.kpiLabel}>총 질문</div>
          </div>
          <div className={styles.kpiCard}>
            <div className={styles.kpiValue}>{((stats.answerRate ?? 0) * 100).toFixed(0)}%</div>
            <div className={styles.kpiLabel}>답변율</div>
          </div>
          <div className={styles.kpiCard}>
            <div className={styles.kpiValue}>{stats.clusterCount ?? 0}</div>
            <div className={styles.kpiLabel}>질문 클러스터</div>
          </div>
        </div>
      )}

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>
          <BarChart3 size={18} />
          질문 타임라인
        </h2>
        <div className={styles.chartWrap}>
          {timeline.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={timeline} margin={{ top: 8, right: 8, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.15} />
                    <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis
                  dataKey="minute"
                  tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }}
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
                  formatter={(value) => [`${value}개`, '질문 수']}
                  labelFormatter={(label) => `${label}`}
                />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="var(--color-primary)"
                  strokeWidth={2}
                  fill="url(#areaGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className={styles.chartEmpty}>타임라인 데이터가 없습니다.</div>
          )}
        </div>
      </div>

      {filteredClusters.length > 0 && (
        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>
            <Brain size={18} />
            헷갈림 클러스터 Top {filteredClusters.length}
          </h2>
          <div className={styles.clusterList}>
            {filteredClusters.map((c) => (
              <div
                key={c.clusterId}
                className={styles.clusterItem}
                onClick={() => navigate(`/professor/session/${sessionId}/cluster/${c.clusterId}`)}
              >
                <div className={styles.clusterRank}>{c.rank}</div>
                <div className={styles.clusterInfo}>
                  <div className={styles.clusterTitle}>{c.title}</div>
                  <div className={styles.clusterMeta}>
                    질문 {c.questionCount}개 · {c.uniqueStudentCount}명 관련
                  </div>
                </div>
                <div className={styles.clusterScore}>{(c.confusionScore ?? 0).toFixed(0)}점</div>
                <ChevronRight size={16} color="var(--color-text-muted)" />
              </div>
            ))}
          </div>
        </div>
      )}

      {priorConcepts.length > 0 && (
        <div className={styles.section}>
          <h2 className={styles.sectionTitle}>
            <AlertTriangle size={18} />
            이전 회차 취약 개념
          </h2>
          <div className={styles.priorList}>
            {priorConcepts.map((pc) => (
              <div key={pc.unitId} className={styles.priorItem}>
                <div className={styles.priorTitle}>{pc.title}</div>
                <div className={styles.priorBar}>
                  <div
                    className={styles.priorBarFill}
                    style={{ width: `${Math.min(pc.score, 100)}%`, background: scoreBg(pc.score) }}
                  />
                </div>
                <div className={`${styles.priorScore} ${scoreColor(pc.score)}`}>
                  {pc.score}점
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>
          <FileText size={18} />
          AI 분석 리포트
        </h2>
        {report ? (
          <div className={styles.reportCard}>
            <span>{report.title ?? '리포트가 생성되었습니다.'}</span>
            <button
              className={styles.pdfBtn}
              disabled={pdfLoading}
              onClick={async () => {
                if (!reportPageRef.current) return
                setPdfLoading(true)
                try {
                  await exportElementToPdf(reportPageRef.current, `리포트_${session?.title ?? sessionId}.pdf`)
                } catch {
                  alert('PDF 생성에 실패했습니다.')
                } finally {
                  setPdfLoading(false)
                }
              }}
            >
              <Download size={14} />
              {pdfLoading ? 'PDF 생성 중...' : '리포트 PDF'}
            </button>
          </div>
        ) : (
          <div className={styles.reportEmpty}>
            {reportGenerating && reportGenStatus ? (
              <div className={styles.reportGenerating}>
                <Loader2 size={18} className={styles.spinner} />
                {reportGenStatus}
              </div>
            ) : reportError ? (
              <>
                <p>리포트가 아직 생성되지 않았습니다.</p>
                <button
                  className={styles.generateReportBtn}
                  onClick={handleGenerateReport}
                  disabled={reportGenerating}
                >
                  <Sparkles size={14} />
                  리포트 생성
                </button>
              </>
            ) : (
              '리포트를 불러오는 중...'
            )}
          </div>
        )}
      </div>
    </div>
  )
}
