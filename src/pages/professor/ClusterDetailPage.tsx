import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ChevronLeft, MessageCircle, Brain, Heart, Download, Send,
  Loader2, AlertTriangle, Sparkles, ArrowLeft, Square, CheckCircle2,
} from 'lucide-react'
import { api } from '@/lib/api'
import { exportElementToPdf } from '@/lib/pdfExport'
import type { ClusterDetail, ExplanationDraft, Job } from '@/types/api'
import styles from './ClusterDetailPage.module.css'

const STYLE_OPTIONS = [
  { value: 'SIMPLE', label: '쉬운 설명' },
  { value: 'ANALOGY', label: '비유 설명' },
  { value: 'EXAMPLE', label: '예시 중심' },
  { value: 'STEP', label: '단계별 설명' },
] as const

export default function ClusterDetailPage() {
  const { sessionId, clusterId } = useParams<{ sessionId: string; clusterId: string }>()
  const navigate = useNavigate()

  const [cluster, setCluster] = useState<ClusterDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [drafts, setDrafts] = useState<ExplanationDraft[]>([])

  const [answeringId, setAnsweringId] = useState<string | null>(null)
  const [answerContent, setAnswerContent] = useState('')
  const [answerSending, setAnswerSending] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [style, setStyle] = useState<string>('ANALOGY')
  const [targetLevel, setTargetLevel] = useState('학부 2학년')
  const [maxLength, setMaxLength] = useState('600')

  const [generating, setGenerating] = useState(false)
  const [jobStatus, setJobStatus] = useState<string | null>(null)
  const [jobError, setJobError] = useState(false)
  const [pdfLoading, setPdfLoading] = useState(false)
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const draftRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!clusterId || !sessionId) return
    setLoading(true)
    api.get<ClusterDetail>(`/sessions/${sessionId}/clusters/${clusterId}`)
      .then((c) => {
        setCluster(c)
      })
      .catch(() => {})
      .finally(() => setLoading(false))
  }, [clusterId, sessionId])

  const stopPolling = useCallback(() => {
    if (pollRef.current) {
      clearInterval(pollRef.current)
      pollRef.current = null
    }
  }, [])

  useEffect(() => () => stopPolling(), [stopPolling])

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!clusterId) return

    setGenerating(true)
    setJobError(false)
    setJobStatus('생성 요청 중...')
    setShowForm(false)

    try {
      const job = await api.post<Job>(`/clusters/${clusterId}/explanation`, {
        style,
        target_level: targetLevel,
        max_length: Number(maxLength) || 600,
      })

      setJobStatus('AI가 재설명 초안을 생성하고 있습니다...')

      pollRef.current = setInterval(async () => {
        try {
          const j = await api.get<Job>(`/jobs/${job.jobId}`)
          if (j.status === 'DONE') {
            stopPolling()
            setJobStatus(null)
            setGenerating(false)
            api.get<{ items: ExplanationDraft[] }>(`/clusters/${clusterId}/explanations`)
              .then((r) => {
                setDrafts(r.items ?? [])
                setTimeout(() => {
                  if (draftRef.current) {
                    exportElementToPdf(draftRef.current, `재설명_초안_${cluster?.title ?? clusterId}.pdf`).catch(() => {})
                  }
                }, 500)
              })
              .catch(() => {})
          } else if (j.status === 'FAILED') {
            stopPolling()
            setJobStatus(null)
            setJobError(true)
            setGenerating(false)
          }
        } catch {
          stopPolling()
          setJobStatus(null)
          setJobError(true)
          setGenerating(false)
        }
      }, 2000)
    } catch {
      setJobStatus(null)
      setJobError(true)
      setGenerating(false)
    }
  }

  const handleAnswer = async (questionId: string) => {
    if (!answerContent.trim()) return
    setAnswerSending(true)
    try {
      await api.post(`/questions/${questionId}/answer`, { content: answerContent.trim() })
      setCluster((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          questions: prev.questions.map((q) =>
            q.id === questionId ? { ...q, answerContent: answerContent.trim(), status: 'ANSWERED' as const } : q,
          ),
        }
      })
      setAnsweringId(null)
      setAnswerContent('')
    } catch {
      alert('답변 전송에 실패했습니다.')
    } finally {
      setAnswerSending(false)
    }
  }

  if (loading) {
    return (
      <div className={styles.loadingCenter}>
        <Loader2 size={32} className={styles.spinner} color="var(--color-primary)" />
      </div>
    )
  }

  if (!cluster) {
    return <div className={styles.emptyState}>질문 묶음을 찾을 수 없습니다.</div>
  }

  return (
    <div className={styles.page}>
      <button className={styles.backLink} onClick={() => navigate(`/professor/session/${sessionId}`)}>
        <ChevronLeft size={16} />
        수업 화면으로 돌아가기
      </button>

      <div className={styles.header}>
        <h1 className={styles.title}>{cluster.title}</h1>
        <p className={styles.summary}>{cluster.summary}</p>
        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statValue}>{cluster.confusionScore?.toFixed(0) ?? '-'}</span>
            <span className={styles.statLabel}>이해도 점수</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statValue}>{cluster.questionCount}</span>
            <span className={styles.statLabel}>질문 수</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statValue}>{cluster.uniqueStudentCount}</span>
            <span className={styles.statLabel}>관련 학생</span>
          </div>
        </div>
      </div>

      <div className={styles.section}>
        <h2 className={styles.sectionTitle}>
          <MessageCircle size={18} />
          관련 질문 목록
        </h2>
        <div className={styles.questionList}>
          {cluster.questions?.length > 0 ? (
            cluster.questions.map((q) => (
              <div key={q.id} className={styles.questionItem}>
                <div className={styles.questionItemRow}>
                  <span className={styles.questionItemText}>{q.content}</span>
                  <span className={styles.questionItemUpvote}>
                    <Heart size={14} />
                    {q.upvoteCount}
                  </span>
                </div>
                {q.answerContent && (
                  <div className={styles.answerBox}>
                    <div className={styles.answerLabel}>답변</div>
                    <p className={styles.answerText}>{q.answerContent}</p>
                  </div>
                )}
                {!q.answerContent && answeringId === q.id ? (
                  <div className={styles.answerForm}>
                    <textarea
                      className={styles.answerInput}
                      value={answerContent}
                      onChange={(e) => setAnswerContent(e.target.value)}
                      placeholder="답변을 입력하세요..."
                      rows={3}
                      autoFocus
                    />
                    <div className={styles.answerActions}>
                      <button
                        className={styles.answerCancel}
                        onClick={() => { setAnsweringId(null); setAnswerContent('') }}
                        type="button"
                      >
                        취소
                      </button>
                      <button
                        className={styles.answerSend}
                        onClick={() => handleAnswer(q.id)}
                        disabled={answerSending || !answerContent.trim()}
                        type="button"
                      >
                        <Send size={14} />
                        {answerSending ? '전송 중...' : '답변'}
                      </button>
                    </div>
                  </div>
                ) : !q.answerContent ? (
                  <button
                    className={styles.answerBtn}
                    onClick={() => { setAnsweringId(q.id); setAnswerContent('') }}
                    type="button"
                  >
                    답변하기
                  </button>
                ) : null}
              </div>
            ))
          ) : (
            <div className={styles.emptyState}>질문이 없습니다.</div>
          )}
        </div>
      </div>

      <div className={styles.explainSection}>
        <h2 className={styles.sectionTitle}>
          <Brain size={18} />
          AI 재설명 초안
        </h2>
        <p className={styles.explainDesc}>
          다시 설명할 실마리 — AI가 관련 질문을 바탕으로 수업에서 참고할 초안을 준비해요.
        </p>

        {drafts.map((d, idx) => (
          <div key={d.id} className={styles.draftCard} ref={idx === 0 ? draftRef : undefined}>
            <div className={styles.draftLabel}>
              <CheckCircle2 size={14} />
              AI 초안 · 생성 완료
            </div>
            <div className={styles.draftHeadline}>{d.content.headline}</div>
            <div className={styles.draftSection}>
              <div className={styles.draftSectionLabel}>핵심 설명</div>
              <div className={styles.draftSectionContent}>{d.content.explanation}</div>
            </div>
            <div className={styles.draftSection}>
              <div className={styles.draftSectionLabel}>비유로 이해하기</div>
              <div className={styles.draftSectionContent}>{d.content.example}</div>
            </div>
            <div className={styles.draftSection}>
              <div className={styles.draftSectionLabel}>이렇게 물어보세요 (확인 질문)</div>
              <div className={styles.checkQuestion}>{d.content.checkQuestion}</div>
            </div>
            <div className={styles.aiWarning}>
              <AlertTriangle size={14} />
              AI 생성 초안입니다. 수업 맥락과 정확성을 확인한 뒤 활용하세요.
            </div>
            <button
              className={styles.pdfBtn}
              disabled={pdfLoading}
              onClick={async () => {
                if (!draftRef.current) return
                setPdfLoading(true)
                try {
                  await exportElementToPdf(draftRef.current, `재설명_초안_${cluster?.title ?? clusterId}.pdf`)
                } catch {
                  alert('PDF 생성에 실패했습니다.')
                } finally {
                  setPdfLoading(false)
                }
              }}
            >
              <Download size={14} />
              {pdfLoading ? 'PDF 생성 중...' : '재설명 초안 PDF'}
            </button>
          </div>
        ))}

        {generating && jobStatus && (
          <div className={styles.generatingCard}>
            <Loader2 size={20} className={styles.spinner} />
            질문 속 어려움을 정리하고 있어요 — 관련 질문 {cluster.questionCount}개를 읽고 비유와 확인 질문을 준비합니다.
          </div>
        )}

        {!generating && jobStatus && (
          <div className={styles.jobStatus}>
            <Loader2 size={18} className={styles.spinner} />
            {jobStatus}
          </div>
        )}

        {jobError && (
          <div className={`${styles.jobStatus} ${styles.jobFailed}`}>
            <AlertTriangle size={18} />
            AI 초안 생성에 실패했습니다. 다시 시도해 주세요.
          </div>
        )}

        {!generating && !showForm && (
          <button className={styles.generateBtn} onClick={() => setShowForm(true)}>
            <Sparkles size={16} />
            AI 재설명 초안 생성
          </button>
        )}

        {showForm && (
          <form className={styles.generateForm} onSubmit={handleGenerate}>
            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label>설명 스타일</label>
                <select value={style} onChange={(e) => setStyle(e.target.value)}>
                  {STYLE_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div className={styles.formGroup}>
                <label>대상 수준</label>
                <input value={targetLevel} onChange={(e) => setTargetLevel(e.target.value)} />
              </div>
              <div className={styles.formGroup}>
                <label>최대 길이</label>
                <input type="number" value={maxLength} onChange={(e) => setMaxLength(e.target.value)} />
              </div>
            </div>
            <div className={styles.formActions}>
              <button type="button" style={{ background: 'var(--color-surface)', color: 'var(--color-text-secondary)', border: '1px solid var(--color-border)' }} onClick={() => setShowForm(false)}>
                취소
              </button>
              <button type="submit" style={{ background: 'var(--color-primary)', color: 'white' }}>
                생성 시작
              </button>
            </div>
          </form>
        )}
      </div>

      <div className={styles.bottomActions}>
        <button className={styles.dashboardBtn} onClick={() => navigate('/professor/dashboard')}>
          <ArrowLeft size={14} />
          대시보드로
        </button>
        <button
          className={styles.endSessionBtn}
          onClick={async () => {
            if (!sessionId) return
            if (!window.confirm('수업을 종료하시겠습니까?')) return
            try {
              await api.patch(`/sessions/${sessionId}/end`)
              navigate('/professor/dashboard')
            } catch {
              navigate('/professor/dashboard')
            }
          }}
        >
          <Square size={14} />
          수업 종료
        </button>
      </div>
    </div>
  )
}
