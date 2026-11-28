import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Heart, TrendingUp } from 'lucide-react'
import { api } from '@/lib/api'
import { containsProfanity, isGreetingOrNoise } from '@/lib/profanityFilter'
import { useStudentStore } from '@/stores/studentStore'
import { Spinner } from '@/components/ui'
import type { TopCluster } from '@/types/api'
import styles from './SessionEndedPage.module.css'

export default function SessionEndedPage() {
  const { sessionId } = useParams<{ sessionId: string }>()
  const navigate = useNavigate()
  const leave = useStudentStore((s) => s.leave)
  const sessionTitle = useStudentStore((s) => s.sessionTitle)

  const [topClusters, setTopClusters] = useState<TopCluster[]>([])
  const [questionCount, setQuestionCount] = useState(0)
  const [loading, setLoading] = useState(true)

  const fetchSummary = useCallback(async () => {
    if (!sessionId) return
    try {
      const [topData, questions] = await Promise.all([
        api.get<{ items: TopCluster[] }>(`/sessions/${sessionId}/clusters/top?limit=3`),
        api.get<unknown[]>(`/sessions/${sessionId}/questions`),
      ])
      setTopClusters(topData.items ?? [])
      setQuestionCount(Array.isArray(questions) ? questions.length : 0)
    } catch {
      // ignore
    } finally {
      setLoading(false)
    }
  }, [sessionId])

  useEffect(() => {
    fetchSummary()
  }, [fetchSummary])

  const handleExit = () => {
    leave()
    navigate('/', { replace: true })
  }

  if (loading) {
    return (
      <div className={styles.container}>
        <Spinner />
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <div className={styles.iconWrap}>
        <Heart size={32} color="var(--color-primary)" />
      </div>
      <h1 className={styles.title}>오늘의 질문, 잘 전달됐어요.</h1>
      <p className={styles.subtitle}>
        {sessionTitle ? `${sessionTitle}이(가) 종료되었어요.` : '수업이 종료되었어요.'} 지금은 질문과 공감을 남길 수 없어요.
      </p>
      <p className={styles.encouragement}>
        질문해 줘서 고마워요. 작은 궁금증 하나가 모두의 배움을 바꿀 수 있어요.
      </p>

      <div className={styles.stats}>
        <div className={styles.statItem}>
          <span className={styles.statValue}>{questionCount}</span>
          <span className={styles.statLabel}>전체 질문</span>
        </div>
        <div className={styles.statItem}>
          <span className={styles.statValue}>{topClusters.length}</span>
          <span className={styles.statLabel}>헷갈린 주제</span>
        </div>
      </div>

      {topClusters.filter((c) => !containsProfanity(c.title) && !isGreetingOrNoise(c.title)).length > 0 && (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)', fontSize: 13, fontWeight: 500, color: 'var(--color-primary)' }}>
            <TrendingUp size={14} />
            가장 헷갈렸던 주제
          </div>
          <div className={styles.topList}>
            {topClusters.filter((c) => !containsProfanity(c.title) && !isGreetingOrNoise(c.title)).map((c) => (
              <div key={c.clusterId} className={styles.topItem}>
                <span className={styles.topRank}>{c.rank}</span>
                <span className={styles.topTitle}>{c.title}</span>
              </div>
            ))}
          </div>
        </>
      )}

      <button className={styles.exitBtn} onClick={handleExit} type="button">
        나가기
      </button>
    </div>
  )
}
