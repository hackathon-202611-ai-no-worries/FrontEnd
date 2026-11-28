import { useState, useEffect, useCallback, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Heart, Shield, TrendingUp, MessageSquare, Info, ChevronLeft, Plus, Send, User, Clock, Loader2, LogOut } from 'lucide-react'
import { api, ApiRequestError } from '@/lib/api'
import { containsProfanity, isGreetingOrNoise } from '@/lib/profanityFilter'
import { useSessionWs } from '@/hooks/useSessionWs'
import { useToast } from '@/hooks/useToast'
import { useStudentStore } from '@/stores/studentStore'
import { AnimalAvatar, Spinner } from '@/components/ui'
import type { Question, TopCluster, WsMessage, Supplement } from '@/types/api'
import styles from './StudentSessionPage.module.css'

type Tab = 'questions' | 'top3' | 'info'

function formatTime(iso: string) {
  const d = new Date(iso)
  return d.toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
}

export default function StudentSessionPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()
  const { nickname, anonToken, isJoined, sessionTitle } = useStudentStore()

  const [questions, setQuestions] = useState<Question[]>([])
  const [topClusters, setTopClusters] = useState<TopCluster[]>([])
  const [loading, setLoading] = useState(true)
  const [ended, setEnded] = useState(false)
  const [toast, showToast] = useToast(2500)
  const [successToast, showSuccessToast] = useToast(3000)
  const listRef = useRef<HTMLDivElement>(null)

  const [activeTab, setActiveTab] = useState<Tab>('questions')
  const [supplement, setSupplement] = useState<Supplement | null>(null)
  const [showSupplement, setShowSupplement] = useState(false)
  const [composing, setComposing] = useState(false)
  const [composeContent, setComposeContent] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [myQuestionIds, setMyQuestionIds] = useState<Set<string>>(new Set())
  const composeTriggerRef = useRef<HTMLButtonElement>(null)
  const composeFirstRef = useRef<HTMLButtonElement>(null)
  const composeDialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isJoined || !sessionId) {
      navigate('/join', { replace: true })
    }
  }, [isJoined, sessionId, navigate])

  const fetchQuestions = useCallback(async () => {
    if (!sessionId) return
    try {
      const data = await api.get<Question[]>(`/sessions/${sessionId}/questions`)
      setQuestions(Array.isArray(data) ? data : [])
    } catch {
      // ignore
    }
  }, [sessionId])

  const fetchTop = useCallback(async () => {
    if (!sessionId) return
    try {
      const data = await api.get<{ items: TopCluster[] }>(`/sessions/${sessionId}/clusters/top?limit=3`)
      setTopClusters(data.items ?? [])
    } catch {
      // ignore
    }
  }, [sessionId])

  useEffect(() => {
    async function init() {
      setLoading(true)
      await Promise.all([fetchQuestions(), fetchTop()])
      setLoading(false)
    }
    init()
  }, [fetchQuestions, fetchTop])

  useSessionWs(sessionId, anonToken, (msg: WsMessage) => {
    switch (msg.event) {
      case 'question.created': {
        const q = msg.data as unknown as Question
        setQuestions((prev) => [q, ...prev])
        break
      }
      case 'question.upvoted': {
        const { questionId, upvoteCount } = msg.data as { questionId: string; upvoteCount: number }
        setQuestions((prev) =>
          prev.map((q) => (q.id === questionId ? { ...q, upvoteCount } : q)),
        )
        break
      }
      case 'cluster.top_changed': {
        const items = (msg.data as { items?: TopCluster[] }).items
        if (items) setTopClusters(items)
        break
      }
      case 'session.ended': {
        setEnded(true)
        navigate(`/student/session/${sessionId}/ended`, { replace: true })
        break
      }
      case 'question.answered': {
        const { questionId, answerContent: answer } = msg.data as { questionId: string; answerContent: string }
        setQuestions((prev) =>
          prev.map((q) => (q.id === questionId ? { ...q, status: 'ANSWERED' as const, answerContent: answer } : q)),
        )
        break
      }
      case 'question.blocked': {
        const { questionId } = msg.data as { questionId: string }
        setQuestions((prev) =>
          prev.map((q) => (q.id === questionId ? { ...q, status: 'HIDDEN' } : q)),
        )
        break
      }
      case 'supplement.distributed': {
        const s = msg.data as unknown as Supplement
        setSupplement(s)
        setShowSupplement(true)
        break
      }
    }
  })

  const handleSubmit = async () => {
    if (!composeContent.trim() || !sessionId || submitting || ended) return
    const active = document.activeElement as HTMLElement | null
    if (active?.tagName === 'TEXTAREA' || (active?.tagName === 'BUTTON' && active !== composeFirstRef.current)) {
      composeFirstRef.current?.focus()
    }
    setSubmitting(true)
    try {
      const created = await api.postAsStudent<Question>(`/sessions/${sessionId}/questions`, { content: composeContent.trim() })
      if (created?.id) {
        setMyQuestionIds((prev) => new Set(prev).add(created.id))
        setQuestions((prev) =>
          prev.some((q) => q.id === created.id) ? prev : [created, ...prev],
        )
      }
      setComposeContent('')
      setComposing(false)
      requestAnimationFrame(() => composeTriggerRef.current?.focus())
      showSuccessToast('질문이 접수됐어요! AI가 비슷한 질문과 묶고 있어요.')
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 429) {
          showToast('질문은 1분에 5개까지 가능합니다')
        } else if (err.status === 409) {
          showToast('수업이 종료되어 질문할 수 없습니다')
          setEnded(true)
        } else {
          showToast(err.message || '질문 제출에 실패했습니다')
        }
      } else {
        showToast('네트워크 오류가 발생했습니다')
      }
    } finally {
      setSubmitting(false)
    }
  }

  const handleUpvote = async (q: Question) => {
    if (ended) return
    const wasUpvoted = q.isUpvoted
    setQuestions((prev) =>
      prev.map((item) =>
        item.id === q.id
          ? {
              ...item,
              isUpvoted: !wasUpvoted,
              upvoteCount: wasUpvoted ? item.upvoteCount - 1 : item.upvoteCount + 1,
            }
          : item,
      ),
    )
    try {
      if (wasUpvoted) {
        await api.deleteAsStudent(`/sessions/${sessionId}/questions/${q.id}/upvote`)
      } else {
        await api.postAsStudent(`/sessions/${sessionId}/questions/${q.id}/upvote`)
      }
    } catch (err) {
      setQuestions((prev) =>
        prev.map((item) =>
          item.id === q.id
            ? { ...item, isUpvoted: wasUpvoted, upvoteCount: q.upvoteCount }
            : item,
        ),
      )
      if (err instanceof ApiRequestError && err.status === 409) {
        showToast('이미 공감한 질문입니다')
      }
    }
  }

  const visibleQuestions = questions.filter((q) => q.status !== 'HIDDEN')
  const filteredClusters = topClusters.filter((c) => !containsProfanity(c.title) && !isGreetingOrNoise(c.title))

  if (loading) {
    return (
      <div className={styles.centered}>
        <Spinner />
      </div>
    )
  }

  return (
    <div className={styles.page}>
      <div className={styles.sessionBar}>
        <div className={styles.sessionInfo}>
          <span className={styles.sessionTitle}>
            {sessionTitle ?? '수업'}
          </span>
          <span className={styles.anonBadge}>
            <AnimalAvatar nickname={nickname ?? '익명'} size="sm" />
            {nickname ?? '익명'} · 익명 참여 중
          </span>
        </div>
      </div>

      {ended && (
        <div className={styles.endedBanner}>
          <Info size={16} />
          수업이 종료되었습니다
        </div>
      )}

      {activeTab === 'questions' && (
        <>
          <div className={styles.topSection}>
            <div className={styles.topHeader}>
              <TrendingUp size={14} />
              헷갈리는 주제 TOP 3
            </div>
            {filteredClusters.length > 0 ? (
              <div className={styles.topList}>
                {filteredClusters.map((c) => (
                  <div key={c.clusterId} className={styles.topItem}>
                    <span className={styles.topRank}>{c.rank}</span>
                    <span className={styles.topTitle}>{c.title}</span>
                    <span className={styles.topCount}>{c.questionCount}개</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className={styles.topEmpty}>아직 분석된 주제가 없습니다</div>
            )}
          </div>

          <div className={styles.questionList} ref={listRef}>
            {visibleQuestions.length === 0 ? (
              <div className={styles.emptyQuestions}>
                <MessageSquare size={32} color="var(--color-text-muted)" />
                <span>아직 질문이 없어요</span>
                <span>첫 번째 질문을 남겨보세요!</span>
              </div>
            ) : (
              visibleQuestions.map((q) => (
                <div key={q.id} className={styles.questionCard}>
                  {myQuestionIds.has(q.id) && (
                    <div className={styles.questionMeta}>
                      <AnimalAvatar nickname={nickname ?? '익명'} size="sm" />
                      <span className={styles.mineBadge}>
                        내 질문
                      </span>
                      {q.aiStatus === 'PENDING' && (
                        <span className={styles.aiStatusBadge}>
                          <Clock size={9} />
                          AI 분류 중
                        </span>
                      )}
                    </div>
                  )}
                  <p className={styles.questionContent}>{q.content}</p>
                  {q.status === 'ANSWERED' && q.answerContent && (
                    <div className={styles.answerBox}>
                      <div className={styles.answerLabel}>교수님 답변</div>
                      <p className={styles.answerText}>{q.answerContent}</p>
                    </div>
                  )}
                  <div className={styles.questionFooter}>
                    <span className={styles.questionTime}>{formatTime(q.createdAt)}</span>
                    <button
                      className={`${styles.upvoteBtn} ${q.isUpvoted ? styles.upvoteBtnActive : ''}`}
                      onClick={() => handleUpvote(q)}
                      disabled={ended}
                      type="button"
                    >
                      <Heart size={14} fill={q.isUpvoted ? 'currentColor' : 'none'} />
                      <span>나도 궁금해요</span>
                      {q.upvoteCount > 0 && (
                        <span className={styles.upvoteCount}>{q.upvoteCount}</span>
                      )}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {!ended && (
            <button
              ref={composeTriggerRef}
              className={styles.composeFab}
              onClick={() => setComposing(true)}
              type="button"
              aria-haspopup="dialog"
            >
              <Plus size={18} />
              익명 질문하기
            </button>
          )}
        </>
      )}

      {activeTab === 'top3' && (
        <div className={styles.topFullView}>
          <div className={styles.topFullHeader}>
            <TrendingUp size={20} color="var(--color-primary)" />
            헷갈림 Top 3
          </div>
          {filteredClusters.length > 0 ? (
            filteredClusters.map((c) => (
              <div key={c.clusterId} className={styles.topFullCard}>
                <div className={styles.topFullCardHeader}>
                  <span className={styles.topFullRank}>{c.rank}</span>
                  <span className={styles.topFullTitle}>{c.title}</span>
                  <span className={styles.topFullScore}>{c.confusionScore}점</span>
                </div>
                {c.summary && (
                  <p className={styles.topFullSummary}>{c.summary}</p>
                )}
                {c.sampleQuestions && c.sampleQuestions.length > 0 && (
                  <div className={styles.topFullSamples}>
                    <span className={styles.topFullSampleLabel}>대표 질문</span>
                    {c.sampleQuestions.slice(0, 3).map((sq, i) => (
                      <div key={i} className={styles.topFullSampleItem}>
                        &ldquo;{sq}&rdquo;
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))
          ) : (
            <div className={styles.topFullEmpty}>
              <TrendingUp size={32} color="var(--color-text-muted)" />
              <span>아직 분석된 주제가 없습니다</span>
              <span>질문이 쌓이면 AI가 자동으로 분류해요</span>
            </div>
          )}
        </div>
      )}

      {activeTab === 'info' && (
        <div className={styles.infoTab}>
          <div className={styles.infoCard}>
            <div className={styles.infoCardTitle}>
              <Shield size={16} color="var(--color-primary)" />
              익명 참여 정보
            </div>
            <div className={styles.infoRow}>
              <span className={styles.infoLabel}>수업</span>
              <span className={styles.infoValue}>{sessionTitle ?? '수업'}</span>
            </div>
            <div className={styles.infoRow}>
              <span className={styles.infoLabel}>닉네임</span>
              <span className={styles.infoValue}>
                <AnimalAvatar nickname={nickname ?? '익명'} size="sm" />
                {nickname ?? '익명'}
              </span>
            </div>
            <div className={styles.infoRow}>
              <span className={styles.infoLabel}>상태</span>
              <span className={styles.infoValue}>{ended ? '종료됨' : '참여 중'}</span>
            </div>
          </div>
          <div className={styles.infoCard}>
            <div className={styles.infoCardTitle}>
              <Shield size={16} color="var(--color-success)" />
              익명성 보장
            </div>
            <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
              이름, 학번 등 개인정보를 수집하지 않습니다. 임시 닉네임은 수업 종료 후 삭제됩니다.
              교수님은 질문 내용만 확인할 수 있으며, 누가 질문했는지 알 수 없습니다.
            </p>
          </div>
          <button
            className={styles.leaveBtn}
            onClick={() => {
              if (window.confirm('수업에서 나가시겠습니까?')) {
                useStudentStore.getState().leave()
                navigate('/', { replace: true })
              }
            }}
            type="button"
          >
            <LogOut size={16} />
            수업 나가기
          </button>
        </div>
      )}

      <nav className={styles.bottomNav}>
        <button
          className={`${styles.tabBtn} ${activeTab === 'questions' ? styles.tabBtnActive : ''}`}
          onClick={() => setActiveTab('questions')}
          type="button"
        >
          <MessageSquare size={18} />
          질문 목록
        </button>
        <button
          className={`${styles.tabBtn} ${activeTab === 'top3' ? styles.tabBtnActive : ''}`}
          onClick={() => setActiveTab('top3')}
          type="button"
        >
          <TrendingUp size={18} />
          헷갈림 Top 3
        </button>
        <button
          className={`${styles.tabBtn} ${activeTab === 'info' ? styles.tabBtnActive : ''}`}
          onClick={() => setActiveTab('info')}
          type="button"
        >
          <Shield size={18} />
          익명 참여
        </button>
      </nav>

      {showSupplement && supplement && (
        <div className={styles.supplementOverlay}>
          <div className={styles.supplementCard}>
            <h2 className={styles.supplementTitle}>보충자료가 도착했어요</h2>
            <div className={styles.supplementExplanation}>{supplement.explanation}</div>
            {supplement.examples && supplement.examples.length > 0 && (
              <div className={styles.supplementExamples}>
                <div className={styles.supplementLabel}>예시</div>
                <ul>
                  {supplement.examples.map((ex, i) => (
                    <li key={i}>{ex}</li>
                  ))}
                </ul>
              </div>
            )}
            {supplement.checkQuestion && (
              <div className={styles.supplementCheck}>
                <div className={styles.supplementLabel}>확인 질문</div>
                <p>{supplement.checkQuestion}</p>
              </div>
            )}
            <button
              className={styles.supplementCloseBtn}
              onClick={() => setShowSupplement(false)}
            >
              닫기
            </button>
          </div>
        </div>
      )}

      {composing && (
        <div
          ref={composeDialogRef}
          className={styles.composeOverlay}
          role="dialog"
          aria-modal="true"
          aria-labelledby="compose-dialog-title"
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setComposing(false)
              requestAnimationFrame(() => composeTriggerRef.current?.focus())
              return
            }
            if (e.key === 'Tab') {
              const container = composeDialogRef.current
              if (!container) return
              const focusable = Array.from(
                container.querySelectorAll<HTMLElement>(
                  'button:not(:disabled), [href]:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"]):not(:disabled)',
                ),
              )
              if (focusable.length === 0) return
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
          <div className={styles.composeHeader}>
            <button
              ref={composeFirstRef}
              className={styles.composeBack}
              onClick={() => {
                setComposing(false)
                requestAnimationFrame(() => composeTriggerRef.current?.focus())
              }}
              type="button"
              autoFocus
            >
              <ChevronLeft size={18} />
              질문 목록
            </button>
          </div>
          <div className={styles.composeBody}>
            <h2 id="compose-dialog-title" className={styles.composeTitle}>어디가 헷갈리나요?</h2>
            <p className={styles.composeSubtitle}>질문은 익명으로 수업에 공유돼요.</p>
            <label htmlFor="compose-textarea" className={styles.composeLabel}>질문 내용</label>
            <textarea
              id="compose-textarea"
              className={styles.composeTextarea}
              value={composeContent}
              onChange={(e) => setComposeContent(e.target.value)}
              placeholder="수업 내용에 대한 질문을 작성해 주세요"
              disabled={submitting}
              aria-describedby="compose-helper"
            />
            <p id="compose-helper" className={styles.composeHelper}>
              수업 내용에 대한 질문을 남겨 주세요. 1분에 최대 5개까지 작성할 수 있어요.
            </p>
            <button
              className={styles.composeSubmitBtn}
              onClick={handleSubmit}
              disabled={!composeContent.trim() || submitting}
              type="button"
              aria-busy={submitting}
            >
              {submitting ? <Loader2 size={18} className="spin" /> : <Send size={16} />}
              {submitting ? '보내는 중...' : '익명으로 질문 보내기'}
            </button>
          </div>
          <p className={styles.composeFootnote}>
            AI 분류가 늦어져도 질문은 먼저 접수돼요.
          </p>
        </div>
      )}

      {toast && <div className={styles.rateLimitToast}>{toast}</div>}
      {successToast && <div className={styles.successToast}>{successToast}</div>}
    </div>
  )
}
