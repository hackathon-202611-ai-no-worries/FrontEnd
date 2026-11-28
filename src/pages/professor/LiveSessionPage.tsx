import { useState, useEffect, useCallback, useRef } from 'react'
import { createPortal } from 'react-dom'
import { useParams, useNavigate } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import {
  Square, MessageCircle, Brain,
  ChevronRight, Loader2, Heart, QrCode, ArrowLeft, X, FileText,
} from 'lucide-react'
import { api } from '@/lib/api'
import { containsProfanity } from '@/lib/profanityFilter'
import { BackButton } from '@/components/ui'
import { useSessionWs } from '@/hooks/useSessionWs'
import type { Session, Question, TopCluster, WsMessage } from '@/types/api'
import styles from './LiveSessionPage.module.css'

export default function LiveSessionPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()

  const [session, setSession] = useState<Session | null>(null)
  const [topClusters, setTopClusters] = useState<TopCluster[]>([])
  const [questions, setQuestions] = useState<Question[]>([])
  const [loading, setLoading] = useState(true)
  const [showQrModal, setShowQrModal] = useState(false)
  const [answeringId, setAnsweringId] = useState<string | null>(null)
  const [answerContent, setAnswerContent] = useState('')
  const [answerSubmitting, setAnswerSubmitting] = useState(false)
  const qrTriggerRef = useRef<HTMLButtonElement>(null)
  const qrModalRef = useRef<HTMLDivElement>(null)

  const loadData = useCallback(async () => {
    if (!sessionId) return
    try {
      const [sess, top, qs] = await Promise.all([
        api.get<Session>(`/sessions/${sessionId}`),
        api.get<{ items: TopCluster[] }>(`/sessions/${sessionId}/clusters/top?limit=3`).catch(() => ({ items: [] })),
        api.get<Question[]>(`/sessions/${sessionId}/questions`).catch(() => []),
      ])
      setSession(sess)
      setTopClusters(top.items ?? [])
      setQuestions(Array.isArray(qs) ? qs : [])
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
        setQuestions((prev) => [msg.data as unknown as Question, ...prev])
        break
      case 'question.upvoted': {
        const { questionId, upvoteCount } = msg.data as { questionId: string; upvoteCount: number }
        setQuestions((prev) =>
          prev.map((q) => q.id === questionId ? { ...q, upvoteCount } : q),
        )
        break
      }
      case 'cluster.top_changed':
        if (msg.data && Array.isArray((msg.data as { items?: unknown[] }).items)) {
          setTopClusters((msg.data as { items: TopCluster[] }).items)
        } else {
          api.get<{ items: TopCluster[] }>(`/sessions/${sessionId}/clusters/top?limit=3`)
            .then((r) => setTopClusters(r.items ?? []))
            .catch(() => {})
        }
        break
      case 'cluster.updated':
        api.get<{ items: TopCluster[] }>(`/sessions/${sessionId}/clusters/top?limit=3`)
          .then((r) => setTopClusters(r.items ?? []))
          .catch(() => {})
        break
      case 'session.ended':
        setSession((prev) => prev ? { ...prev, status: 'ENDED' } : prev)
        break
    }
  })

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

  const handleHideQuestion = async (questionId: string) => {
    try {
      await api.patch(`/sessions/${sessionId}/questions/${questionId}/status`, { status: 'HIDDEN' })
      setQuestions((prev) => prev.filter((q) => q.id !== questionId))
    } catch {
      // ignore
    }
  }

  const handleAnswer = async (questionId: string) => {
    if (!answerContent.trim() || answerSubmitting) return
    setAnswerSubmitting(true)
    try {
      await api.patch(`/sessions/${sessionId}/questions/${questionId}/answer`, {
        answerContent: answerContent.trim(),
      })
      setQuestions((prev) =>
        prev.map((q) => q.id === questionId ? { ...q, status: 'ANSWERED' as const, answerContent: answerContent.trim() } : q),
      )
      setAnsweringId(null)
      setAnswerContent('')
    } catch (err) {
      alert('답변 전송에 실패했습니다.')
      console.error('Answer error:', err)
    } finally {
      setAnswerSubmitting(false)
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
              <span className={styles.endedStatValue}>{questions.length}</span>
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

  const pendingCount = questions.filter((q) => q.aiStatus === 'PENDING').length
  const filteredClusters = topClusters.filter((c) => !containsProfanity(c.title))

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
        <span className={styles.statItem}><strong>{questions.length}</strong>개 질문 접수</span>
        <span className={styles.statItem}><strong>{topClusters.length}</strong>개 AI 질문 묶음</span>
        {pendingCount > 0 && (
          <span className={styles.statItem}><strong>{pendingCount}</strong>개 분류 대기</span>
        )}
      </div>

      <div className={styles.body}>
        <div className={styles.leftPanel}>
          <div className={styles.panelHeader}>
            <Brain size={18} />
            헷갈리는 주제 Top 3
          </div>
          <div className={styles.topList}>
            {filteredClusters.length === 0 ? (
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
                  <div className={styles.topTitle}>{cluster.title}</div>
                  <div className={styles.topMeta}>
                    <span>질문 {cluster.questionCount}개</span>
                    <span>{cluster.uniqueStudentCount}명 관련</span>
                    <span>혼란도 {(cluster.confusionScore ?? 0).toFixed(0)}점</span>
                  </div>
                  <div className={styles.scoreMeter}>
                    <div
                      className={`${styles.scoreFill} ${getScoreClass(cluster.confusionScore ?? 0)}`}
                      style={{ width: `${Math.min(cluster.confusionScore ?? 0, 100)}%` }}
                    />
                  </div>
                  <div className={styles.detailLink}>
                    상세 보기 <ChevronRight size={12} />
                  </div>
                </div>
              ))
            )}
          </div>

          <div className={styles.qrSection}>
            <div className={styles.qrTitle}>학생 입장 QR</div>
            <div className={styles.qrCode}>
              <QRCodeSVG value={joinUrl} size={140} />
            </div>
            <div className={styles.joinCode}>{session.joinCode}</div>
          </div>
        </div>

        <div className={styles.rightPanel}>
          <div className={styles.panelHeader}>
            <MessageCircle size={18} />
            질문 목록
            <span style={{ marginLeft: 'auto', fontSize: 13, fontWeight: 400, color: 'var(--color-text-muted)' }}>
              {questions.length}개
            </span>
          </div>
          <div className={styles.questionList}>
            {questions.length === 0 ? (
              <div className={styles.emptyState}>
                <MessageCircle size={32} />
                <p>아직 질문이 없습니다.<br />학생이 QR로 입장하면 질문이 여기에 표시됩니다.</p>
              </div>
            ) : (
              questions.map((q) => (
                <div key={q.id} className={styles.questionCard}>
                  <div className={styles.questionContent}>
                    <div className={styles.questionText}>{q.content}</div>
                    <div className={styles.questionMeta}>
                      <span className={styles.upvoteCount}>
                        <Heart size={12} />
                        {q.upvoteCount}
                      </span>
                      <span
                        className={`${styles.aiStatusBadge} ${
                          q.aiStatus === 'PENDING' ? styles.aiPending
                            : q.aiStatus === 'DONE' ? styles.aiDone
                              : styles.aiFailed
                        }`}
                      >
                        {q.aiStatus === 'PENDING' ? 'AI 분석 중'
                          : q.aiStatus === 'DONE' ? '분류 완료'
                            : 'AI 실패'}
                      </span>
                      <span>{new Date(q.createdAt).toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </div>
                  {session.status === 'ACTIVE' && q.status !== 'ANSWERED' && (
                    <div className={styles.questionActions}>
                      {answeringId === q.id ? (
                        <div className={styles.answerForm}>
                          <textarea
                            className={styles.answerTextarea}
                            value={answerContent}
                            onChange={(e) => setAnswerContent(e.target.value)}
                            placeholder="답변을 입력하세요"
                            rows={2}
                            autoFocus
                          />
                          <div style={{ display: 'flex', gap: 'var(--space-2)' }}>
                            <button
                              className={styles.qActionBtn}
                              onClick={() => handleAnswer(q.id)}
                              disabled={!answerContent.trim() || answerSubmitting}
                            >
                              {answerSubmitting ? '전송 중...' : '답변'}
                            </button>
                            <button
                              className={styles.qActionBtn}
                              onClick={() => { setAnsweringId(null); setAnswerContent('') }}
                            >
                              취소
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <button
                            className={styles.qActionBtn}
                            onClick={() => { setAnsweringId(q.id); setAnswerContent('') }}
                          >
                            답변하기
                          </button>
                          <button
                            className={styles.qActionBtn}
                            onClick={() => handleHideQuestion(q.id)}
                          >
                            숨김
                          </button>
                        </>
                      )}
                    </div>
                  )}
                  {q.status === 'ANSWERED' && q.answerContent && (
                    <div className={styles.answeredSection}>
                      <div className={styles.answeredBadge}>답변 완료</div>
                      <div className={styles.answeredContent}>{q.answerContent}</div>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {pendingCount > 0 && (
        <div className={styles.aiNote}>
          AI가 유사 질문을 묶는 중입니다. 처리가 늦어져도 질문은 계속 접수됩니다.
        </div>
      )}
    </div>
    </>
  )
}
