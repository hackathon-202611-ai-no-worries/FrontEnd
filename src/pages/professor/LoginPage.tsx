import { useState } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { Map, Loader2, AlertTriangle } from 'lucide-react'
import { api, ApiRequestError } from '@/lib/api'
import { useAuthStore } from '@/stores/authStore'
import { BackButton } from '@/components/ui'

import styles from './LoginPage.module.css'

export default function LoginPage() {
  const navigate = useNavigate()
  const { login } = useAuthStore()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      const res = await api.post<{ access_token: string; token_type: string }>('/auth/login', { email, password })
      login(res.access_token)
      navigate('/professor/dashboard', { replace: true })
    } catch (err) {
      if (err instanceof ApiRequestError) {
        if (err.status === 401) {
          setError('이메일 또는 비밀번호가 올바르지 않습니다.')
        } else {
          setError(err.message || '로그인에 실패했습니다.')
        }
      } else {
        setError('서버에 연결할 수 없습니다.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.card}>
        <BackButton label="홈으로" fallbackPath="/" />
        <div className={styles.brand}>
          <div className={styles.logo}>
            <Map size={28} strokeWidth={1.5} />
          </div>
          <h1 className={styles.title}>무물보</h1>
          <p className={styles.subtitle}>교수용 로그인</p>
          <p className={styles.tagline}>질문이 모이면, 이해가 보여요.</p>
        </div>

        <div className={styles.steps}>
          <div className={styles.step}>
            <span className={styles.stepNum}>01</span>
            <span className={styles.stepText}>익명으로 묻고</span>
          </div>
          <div className={styles.step}>
            <span className={styles.stepNum}>02</span>
            <span className={styles.stepText}>비슷한 질문을 AI로 묶고</span>
          </div>
          <div className={styles.step}>
            <span className={styles.stepNum}>03</span>
            <span className={styles.stepText}>필요한 설명을 바로 준비해요</span>
          </div>
        </div>

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.field}>
            <label htmlFor="email">이메일</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="professor@university.ac.kr"
              required
              autoComplete="email"
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="password">비밀번호</label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="비밀번호를 입력하세요"
              required
              autoComplete="current-password"
            />
          </div>

          {error && (
            <div className={styles.error}>
              <AlertTriangle size={16} />
              {error}
            </div>
          )}

          <button type="submit" className={styles.submitBtn} disabled={loading}>
            {loading ? <Loader2 size={18} className="spin" /> : null}
            {loading ? '로그인 중...' : '로그인'}
          </button>
        </form>

        <div className={styles.studentLink}>
          학생인가요? <Link to="/join">QR로 가입 없이 참여하세요.</Link>
        </div>

        <div className={styles.footer}>
          수업 질문 관리 플랫폼 · 무물보
        </div>
      </div>
    </div>
  )
}
