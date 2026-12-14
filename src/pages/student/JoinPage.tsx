import { useState, useEffect, useCallback, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Shield } from 'lucide-react'
import { api, ApiRequestError } from '@/lib/api'
import { useStudentStore } from '@/stores/studentStore'
import { AnimalAvatar, BackButton, Spinner } from '@/components/ui'
import type { JoinResponse } from '@/types/api'
import styles from './JoinPage.module.css'

export default function JoinPage() {
  const { joinCode: urlCode } = useParams<{ joinCode: string }>()
  const navigate = useNavigate()
  const join = useStudentStore((s) => s.join)
  const codeInputRef = useRef<HTMLInputElement>(null)

  const [code, setCode] = useState(urlCode ?? '')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState<{ nickname: string; sessionId: string; sessionTitle?: string } | null>(null)

  const handleJoin = useCallback(async (joinCode: string) => {
    const trimmed = joinCode.trim().toUpperCase()
    if (!trimmed) return

    setLoading(true)
    setError('')
    try {
      const res = await api.post<JoinResponse>('/sessions/join', { joinCode: trimmed })
      join(res.anonToken, res.sessionId, res.sessionTitle, res.nickname)
      setSuccess({ nickname: res.nickname, sessionId: res.sessionId, sessionTitle: res.sessionTitle })
      setTimeout(() => {
        navigate(`/student/session/${res.sessionId}`, { replace: true })
      }, 1200)
    } catch (err) {
      let msg: string
      if (err instanceof ApiRequestError) {
        msg = err.status === 404
          ? '올바르지 않은 입장 코드입니다'
          : (err.message || '입장에 실패했습니다')
      } else {
        msg = '네트워크 오류가 발생했습니다'
      }
      setError(msg)
      requestAnimationFrame(() => codeInputRef.current?.focus())
    } finally {
      setLoading(false)
    }
  }, [join, navigate])

  useEffect(() => {
    if (urlCode) {
      handleJoin(urlCode)
    }
  }, [urlCode, handleJoin])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    handleJoin(code)
  }

  if (success) {
    return (
      <div className={styles.successOverlay} role="status" aria-live="polite">
        <AnimalAvatar nickname={success.nickname} size="lg" />
        {success.sessionTitle && (
          <span className={styles.successSubtext}>{success.sessionTitle}</span>
        )}
        <span className={styles.nicknameLabel}>익명 닉네임:</span>
        <span className={styles.nickname}>{success.nickname}</span>
        <span className={styles.successSubtext}>으로 참여합니다</span>
        <Spinner size="sm" />
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.backWrap}>
          <BackButton label="홈으로" fallbackPath="/" />
        </div>
        <div className={styles.brandIcon}>
          <Shield size={26} strokeWidth={1.9} />
        </div>
        <h1 className={styles.title}>무물보</h1>
        <p className={styles.tagline}>작은 궁금증도 괜찮아요.</p>
        <p className={styles.subtitle}>익명으로 수업에 참여하기</p>
        <p className={styles.description}>이름을 밝히지 않고 질문하세요. 같은 궁금증에는 공감을 남겨요.</p>

        {urlCode && loading ? (
          <div role="status" aria-live="polite" className={styles.autoJoinWrap}>
            <p className={styles.autoJoinText}>입장 중...</p>
            <Spinner />
          </div>
        ) : (
          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <div className={styles.fieldGroup}>
              <label htmlFor="join-code" className={styles.fieldLabel}>
                입장 코드
              </label>
              <input
                ref={codeInputRef}
                id="join-code"
                className={`${styles.codeInput} ${error ? styles.codeInputError : ''}`}
                type="text"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="예: K7Q2MX"
                maxLength={8}
                autoFocus
                disabled={loading}
                aria-describedby={error ? 'join-error' : undefined}
                aria-invalid={error ? true : undefined}
                autoComplete="off"
                inputMode="text"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !code.trim()}
              className={styles.submitBtn}
              aria-busy={loading}
            >
              {loading ? '입장 중...' : '수업 참여하기'}
            </button>
            {error && (
              <div id="join-error" className={styles.error} role="alert">
                {error}
              </div>
            )}
          </form>
        )}

        <div className={styles.privacyNote}>
          <Shield size={13} />
          <span>이름, 학번 등 개인정보를 수집하지 않습니다</span>
        </div>
      </div>
    </div>
  )
}
