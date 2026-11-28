import { useState, useEffect, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useParams, useNavigate } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import {
  Square, Brain, Heart, Send,
  ChevronRight, Loader2, QrCode, ArrowLeft, X, FileText,
} from 'lucide-react'
import { api } from '@/lib/api'
import { containsProfanity, isGreetingOrNoise } from '@/lib/profanityFilter'
import { BackButton } from '@/components/ui'
import { useSessionWs } from '@/hooks/useSessionWs'
import type { Session, TopCluster, Question, WsMessage } from '@/types/api'
import styles from './LiveSessionPage.module.css'

export default function LiveSessionPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()

  const [session, setSession] = useState<Session | null>(null)
  const [topClusters, setTopClusters] = useState<TopCluster[]>([])
  const [questions, setQuestions] = useState<Question[]>([])
  const [questionCount, setQuestionCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [showQrModal, setShowQrModal] = useState(false)
  const [sortBy, setSortBy] = useState<'rank' | 'empathy'>('rank')
  const [answeringId, setAnsweringId] = useState<string | null>(null)
  const [answerContent, setAnswerContent] = useState('')
  const [answerSending, setAnswerSending] = useState(false)
  const qrTriggerRef = useRef<HTMLButtonElement>(null)
  const qrModalRef = useRef<HTMLDivElement>(null)

  const loadData = useCallback(async () => {
    if (!sessionId) return
    try {
      const [sess, top, qs] = await Promise.all([
        api.get<Session>(`/sessions/${sessionId}`),
        api.get<{ items: TopCluster[] }>(`/sessions/${sessionId}/clusters/top?limit=5`).catch(() => ({ items: [] })),
        api.get<Question[]>(`/sessions/${sessionId}/questions`).catch(() => []),
      ])
      setSession(sess)
      setTopClusters(top.items ?? [])
      const qsList = Array.isArray(qs) ? qs : []
      setQuestions(qsList)
      setQuestionCount(qsList.length)
    } catch {
      // keep going
    } finally {
      setLoading(false)
    }
  }, [sessionId])

  useEffect(() => { loadData() }, [loadData])

  useEffect(() => {
    if (!showQrModal) return
    const el = document.getElementById('root')
    if (el) {
      el.setAttribute('inert', '')
      return () => el.removeAttribute('inert')
    }
  }, [showQrModal])

  useSessionWs(sessionId, localStorage.getItem('accessToken'), (msg: WsMessage) => {
    switch (msg.event) {
      case 'question.created':
        setQuestionCount((prev) => prev + 1)
        api.get<Question[]>(`/sessions/${sessionId}/questions`)
          .then((qs) => { if (Array.isArray(qs)) setQuestions(qs) })
          .catch(() => {})
        break
      case 'cluster.top_changed':
        if (msg.data && Array.isArray((msg.data as { items?: unknown[] }).items)) {
          setTopClusters((msg.data as { items: TopCluster[] }).items)
        } else {
          api.get<{ items: TopCluster[] }>(`/sessions/${sessionId}/clusters/top?limit=5`)
            .then((r) => setTopClusters(r.items ?? []))
            .catch(() => {})
        }
        break
      case 'cluster.updated':
        api.get<{ items: TopCluster[] }>(`/sessions/${sessionId}/clusters/top?limit=5`)
          .then((r) => setTopClusters(r.items ?? []))
          .catch(() => {})
        break
      case 'question.upvoted':
        api.get<Question[]>(`/sessions/${sessionId}/questions`)
          .then((qs) => { if (Array.isArray(qs)) setQuestions(qs) })
          .catch(() => {})
        break
      case 'session.ended':
        setSession((prev) => prev ? { ...prev, status: 'ENDED' } : prev)
        break
    }
  })

  const handleAnswer = async (questionId: string) => {
    if (!answerContent.trim()) return
    setAnswerSending(true)
    try {
      await api.post(`/questions/${questionId}/answer`, { content: answerContent.trim() })
      setQuestions((prev) =>
        prev.map((q) => q.id === questionId ? { ...q, answerContent: answerContent.trim(), status: 'ANSWERED' as const } : q)
      )
      setAnsweringId(null)
      setAnswerContent('')
    } catch {
      alert('답변 전송에 실패했습니다.')
    } finally {
      setAnswerSending(false)
    }
  }

  const handleEnd = async () => {
    if (!sessionId) return
    if (!window.confirm('수업을 종료하시겠습니까? 종료 후에는 학생 질문을 더 이상 받을 수 없습니다.')) return
    try {
      await api.patch(`/sessions/${sessionId}/end`)
      setSession((prev) => prev ? { ...prev, status: 'ENDED' } : prev)
    } catch {
      // already ended
    }
  }

  const closeQrModal = useCallback(() => {
    setShowQrModal(false)
    requestAnimationFrame(() => qrTriggerRef.current?.focus())
  }, [])

  const getScoreClass = (score: number) => {
    if (score >= 70) return styles.scoreHigh
    if (score >= 40) return styles.scoreMedium
    return styles.scoreLow
  }

  const getRankClass = (rank: number) => {
    if (rank === 1) return styles.rank1
    if (rank === 2) return styles.rank2
    return styles.rank3
  }

  if (loading) {
    return (
      <div className={styles.emptyState}>
        <Loader2 size={32} className={styles.spinner} color="var(--color-primary)" />
      </div>
    )
  }

  if (!session) {
    return (
      <div className={styles.emptyState}>
        <p>수업 세션을 찾을 수 없습니다.</p>
      </div>
    )
  }

  if (session.status === 'ENDED') {
    return (
      <div className={styles.page}>
        <div className={styles.topBar}>
          <div className={styles.topLeft}>
            <h1 className={styles.sessionTitle}>{session.title}</h1>
            <span className={`${styles.badge} ${styles.badgeEnded}`}>종료됨</span>
          </div>
        </div>
        <div className={styles.endedSummary}>
          <div className={styles.endedSummaryTitle}>수업이 종료되었습니다</div>
          <div className={styles.endedStats}>
            <div className={styles.endedStat}>
              <span className={styles.endedStatValue}>{session.participantCount ?? 0}</span>
              <span className={styles.endedStatLabel}>참여 학생</span>
            </div>
            <div className={styles.endedStat}>
              <span className={styles.endedStatValue}>{questionCount}</span>
              <span className={styles.endedStatLabel}>접수된 질문</span>
            </div>
            <div className={styles.endedStat}>
              <span className={styles.endedStatValue}>{topClusters.length}</span>
              <span className={styles.endedStatLabel}>AI 질문 묶음</span>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 'var(--space-3)' }}>
            <button className={styles.backBtn} onClick={() => navigate(`/professor/session/${sessionId}/report`)}>
              <FileText size={16} />
              리포트 보기
            </button>
            <button className={styles.backBtn} onClick={() => navigate('/professor/dashboard')} style={{ background: 'var(--color-surface)', color: 'var(--color-text-secondary)', border: '1px solid var(--color-border)' }}>
              <ArrowLeft size={16} />
              대시보드로
            </button>
          </div>
        </div>
      </div>
    )
  }

  const filteredClusters = topClusters
    .filter((c) => !containsProfanity(c.title) && !isGreetingOrNoise(c.title))
    .slice()
    .sort((a, b) => a.rank - b.rank)

  const topEmpathyQuestions = questions
    .filter((q) => q.upvoteCount > 0 && !containsProfanity(q.content) && !isGreetingOrNoise(q.content))
    .slice()
    .sort((a, b) => b.upvoteCount - a.upvoteCount)
    .slice(0, 10)

  const joinUrl = `${window.location.origin}/j/${session.joinCode}`

  const qrPortal = showQrModal && createPortal(
    <>
      <div
        className={styles.qrOverlay}
        onClick={closeQrModal}
        aria-hidden="true"
      />
      <div
        ref={qrModalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="qr-dialog-title"
        className={styles.qrDialog}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            closeQrModal()
            return
          }
          if (e.key === 'Tab') {
            const focusable = qrModalRef.current?.querySelectorAll<HTMLElement>(
              'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])',
            )
            if (!focusable || focusable.length === 0) return
            const first = focusable[0]
            const last = focusable[focusable.length - 1]
            if (e.shiftKey) {
              if (document.activeElement === first) {
                e.preventDefault()
                last.focus()
              }
            } else {
              if (document.activeElement === last) {
                e.preventDefault()
                first.focus()
              }
            }
          }
        }}
      >
        <h2 id="qr-dialog-title" className={styles.qrModalTitle}>학생 입장 QR</h2>
        <QRCodeSVG
          value={joinUrl}
          size={200}
          role="img"
          aria-label={`학생 입장 QR 코드 — 입장 코드 ${session.joinCode}`}
        />
        <div className={styles.qrModalCode} aria-label={`입장 코드: ${(session.joinCode ?? '').split('').join(' ')}`}>
          {session.joinCode}
        </div>
        <div className={styles.qrModalInfo}>
          <div className={styles.qrModalInfoRow}>
            입장 링크:{' '}
            <a href={joinUrl} target="_blank" rel="noopener noreferrer" className={styles.qrModalLink}>
              {joinUrl}
            </a>
          </div>
          <div className={styles.qrModalInfoRow}>
            학생은 이름·학번 없이 익명으로 참여합니다.
          </div>
        </div>
        <button className={styles.qrModalClose} onClick={closeQrModal} autoFocus>
          <X size={14} aria-hidden="true" />
          닫기
        </button>
      </div>
    </>,
    document.body,
  )

  return (
    <>
    {qrPortal}
    <div className={styles.page}>
      <BackButton label="대시보드로" fallbackPath="/professor/dashboard" />
      <div className={styles.topBar}>
        <div className={styles.topLeft}>
          <span className={styles.liveBadge}>
            <span className={styles.liveDot} />
            LIVE · 질문 받는 중
          </span>
          <h1 className={styles.sessionTitle}>{session.title}</h1>
        </div>
        <div className={styles.topRight}>
          <button
            ref={qrTriggerRef}
            className={styles.qrToggleBtn}
            onClick={() => setShowQrModal(true)}
            aria-haspopup="dialog"
          >
            <QrCode size={14} />
            QR 보기
          </button>
          <button className={styles.endBtn} onClick={handleEnd}>
            <Square size={14} />
            수업 종료
          </button>
        </div>
      </div>

      <div className={styles.statsRow}>
        <span className={styles.statItem}><strong>{session.participantCount ?? 0}</strong>명 참여</span>
        <span className={styles.statItem}><strong>{questionCount}</strong>개 질문 접수</span>
        <span className={styles.statItem}><strong>{filteredClusters.length}</strong>개 AI 질문 묶음</span>
      </div>

      <div className={styles.body}>
        <div className={styles.clusterPanel}>
          <div className={styles.panelHeader}>
            <Brain size={18} />
            헷갈리는 주제 요약
            <div className={styles.sortToggle}>
              <button
                className={`${styles.sortBtn} ${sortBy === 'rank' ? styles.sortBtnActive : ''}`}
                onClick={() => setSortBy('rank')}
                type="button"
              >
                이해도순
              </button>
              <button
                className={`${styles.sortBtn} ${sortBy === 'empathy' ? styles.sortBtnActive : ''}`}
                onClick={() => setSortBy('empathy')}
                type="button"
              >
                공감순
              </button>
            </div>
          </div>
          <div className={styles.topList}>
            {sortBy === 'rank' ? (
              filteredClusters.length === 0 ? (
                <div className={styles.emptyState}>
                  <Brain size={32} />
                  <p>아직 질문이 분석되지 않았습니다.<br />학생 질문이 모이면 자동으로 표시됩니다.</p>
                </div>
              ) : (
                filteredClusters.map((cluster) => (
                  <div
                    key={cluster.clusterId}
                    className={styles.topCard}
                    onClick={() => navigate(`/professor/session/${sessionId}/cluster/${cluster.clusterId}`)}
                  >
                    <div className={`${styles.topRank} ${getRankClass(cluster.rank)}`}>
                      {cluster.rank}
                    </div>
                    <div className={styles.topInfo}>
                      <div className={styles.topTitle}>{cluster.title}</div>
                      <div className={styles.topMeta}>
                        <span>질문 {cluster.questionCount}개</span>
                        <span>{cluster.uniqueStudentCount}명 관련</span>
                        <span>이해도 {(cluster.confusionScore ?? 0).toFixed(0)}점</span>
                      </div>
                      <div className={styles.scoreMeter}>
                        <div
                          className={`${styles.scoreFill} ${getScoreClass(cluster.confusionScore ?? 0)}`}
                          style={{ width: `${Math.min(cluster.confusionScore ?? 0, 100)}%` }}
                        />
                      </div>
                    </div>
                    <div className={styles.detailLink}>
                      상세 보기 <ChevronRight size={12} />
                    </div>
                  </div>
                ))
              )
            ) : (
              topEmpathyQuestions.length === 0 ? (
                <div className={styles.emptyState}>
                  <Heart size={32} />
                  <p>아직 공감을 받은 질문이 없습니다.</p>
                </div>
              ) : (
                topEmpathyQuestions.map((q, idx) => (
                  <div key={q.id} className={styles.topCard}>
                    <div className={`${styles.topRank} ${getRankClass(idx + 1)}`}>
                      {idx + 1}
                    </div>
                    <div className={styles.topInfo}>
                      <div className={styles.topTitle}>{q.content}</div>
                      <div className={styles.topMeta}>
                        <span className={styles.empathyCount}>
                          <Heart size={12} /> {q.upvoteCount}명 공감
                        </span>
                      </div>
                      {q.answerContent && (
                        <div className={styles.answerBox}>
                          <span className={styles.answerLabel}>답변</span>
                          <span>{q.answerContent}</span>
                        </div>
                      )}
                      {!q.answerContent && answeringId === q.id ? (
                        <div className={styles.answerForm}>
                          <textarea
                            className={styles.answerInput}
                            value={answerContent}
                            onChange={(e) => setAnswerContent(e.target.value)}
                            placeholder="답변을 입력하세요..."
                            rows={2}
                            autoFocus
                          />
                          <div className={styles.answerActions}>
                            <button className={styles.answerCancel} onClick={() => { setAnsweringId(null); setAnswerContent('') }} type="button">취소</button>
                            <button className={styles.answerSend} onClick={() => handleAnswer(q.id)} disabled={answerSending || !answerContent.trim()} type="button">
                              <Send size={12} /> {answerSending ? '전송 중...' : '답변'}
                            </button>
                          </div>
                        </div>
                      ) : !q.answerContent ? (
                        <button className={styles.answerBtn} onClick={() => { setAnsweringId(q.id); setAnswerContent('') }} type="button">
                          답변하기
                        </button>
                      ) : null}
                    </div>
                  </div>
                ))
              )
            )}
          </div>
        </div>
      </div>
    </div>
    </>
  )
}
