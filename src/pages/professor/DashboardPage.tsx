import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Play, ChevronRight, Loader2, Users, FileText } from 'lucide-react'
import { api } from '@/lib/api'
import type { Session, Unit } from '@/types/api'
import styles from './DashboardPage.module.css'

export default function DashboardPage() {
  const navigate = useNavigate()
  const [sessions, setSessions] = useState<Session[]>([])
  const [units, setUnits] = useState<Unit[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newScheduledAt, setNewScheduledAt] = useState('')
  const [selectedUnitIds, setSelectedUnitIds] = useState<string[]>([])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [sessRaw, unitRaw] = await Promise.all([
        api.get<Session[] | { items: Session[] }>('/sessions'),
        api.get<Unit[] | { items: Unit[] }>('/units').catch(() => []),
      ])
      const sList = Array.isArray(sessRaw) ? sessRaw : (sessRaw as { items: Session[] }).items ?? []
      const uList = Array.isArray(unitRaw) ? unitRaw : (unitRaw as { items: Unit[] }).items ?? []
      setSessions(sList)
      setUnits(uList)
    } catch {
      setSessions([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTitle.trim()) return
    try {
      await api.post('/sessions', {
        title: newTitle.trim(),
        unitIds: selectedUnitIds,
        scheduledAt: newScheduledAt
          ? new Date(newScheduledAt).toISOString()
          : new Date().toISOString(),
      })
      setShowCreate(false)
      setNewTitle('')
      setNewScheduledAt('')
      setSelectedUnitIds([])
      load()
    } catch {
      // silent
    }
  }

  const handleStart = async (sessionId: string) => {
    try {
      await api.patch(`/sessions/${sessionId}/start`)
      navigate(`/professor/session/${sessionId}`)
    } catch {
      navigate(`/professor/session/${sessionId}`)
    }
  }

  const statusBadge = (status: Session['status']) => {
    const cls = status === 'READY' ? styles.badgeReady
      : status === 'ACTIVE' ? styles.badgeActive
        : styles.badgeEnded
    const label = status === 'READY' ? '준비' : status === 'ACTIVE' ? '진행 중' : '종료'
    return <span className={`${styles.badge} ${cls}`}>{label}</span>
  }

  return (
    <div className={styles.page}>
      <div className={styles.mainHeader}>
        <h2 className={styles.mainTitle}>수업 회차</h2>
        <button className={styles.createBtn} onClick={() => setShowCreate(true)}>
          <Plus size={16} />
          새 수업 회차 만들기
        </button>
      </div>

      {showCreate && (
        <form className={styles.createForm} onSubmit={handleCreate}>
          <h3>새 수업 회차</h3>
          <div className={styles.formRow}>
            <div style={{ flex: 2 }}>
              <label>수업 제목</label>
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="예: 7주차 — 힙과 우선순위 큐"
                required
              />
            </div>
            <div style={{ flex: 1 }}>
              <label>예정 시각</label>
              <input
                type="datetime-local"
                value={newScheduledAt}
                onChange={(e) => setNewScheduledAt(e.target.value)}
              />
            </div>
          </div>
          {units.length > 0 && (
            <div>
              <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--color-text-secondary)', marginBottom: 6 }}>
                연결할 단원 (선택)
              </label>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                {units.map((u) => (
                  <label key={u.id} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, cursor: 'pointer' }}>
                    <input
                      type="checkbox"
                      checked={selectedUnitIds.includes(u.id)}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedUnitIds((prev) => [...prev, u.id])
                        } else {
                          setSelectedUnitIds((prev) => prev.filter((id) => id !== u.id))
                        }
                      }}
                    />
                    {u.title}
                  </label>
                ))}
              </div>
            </div>
          )}
          <div className={styles.formActions}>
            <button type="button" className={styles.formCancel} onClick={() => setShowCreate(false)}>
              취소
            </button>
            <button type="submit" className={styles.formSave}>
              생성
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <div className={styles.loadingCenter}>
          <Loader2 size={24} className={styles.spinner} color="var(--color-primary)" />
        </div>
      ) : sessions.length === 0 ? (
        <div className={styles.emptyState}>
          <Users size={40} />
          <p>아직 수업 회차가 없습니다.<br />위의 버튼으로 새 회차를 만들어 보세요.</p>
        </div>
      ) : (
        <>
          {sessions.filter((s) => s.status === 'READY').map((s) => (
            <div key={s.id} className={styles.readyBanner}>
              <div className={styles.readyBannerTitle}>{s.title}</div>
              <div className={styles.readyBannerDesc}>
                새 회차가 준비됐어요. 학생 질문을 받으려면 아래 버튼을 눌러 주세요.
              </div>
              <div className={styles.readyBannerMeta}>
                <span className={styles.readyTag}>
                  {new Date(s.scheduledAt).toLocaleString('ko-KR')}
                </span>
              </div>
              <button className={styles.readyStartBtn} onClick={() => handleStart(s.id)}>
                <Play size={16} />
                질문 받기 시작
              </button>
            </div>
          ))}

          {sessions.some((s) => s.status === 'ACTIVE') && (
            <>
              <div className={styles.sectionHeader}>진행 중인 수업</div>
              <div className={styles.sessionGrid}>
                {sessions.filter((s) => s.status === 'ACTIVE').map((s) => (
                  <div key={s.id} className={styles.sessionCard}>
                    <div className={styles.sessionCardHeader}>
                      <div>
                        <div className={styles.sessionTitle}>{s.title}</div>
                        <div className={styles.sessionTime}>
                          {new Date(s.scheduledAt).toLocaleString('ko-KR')}
                        </div>
                      </div>
                      {statusBadge(s.status)}
                    </div>
                    {(s.participantCount ?? 0) > 0 && (
                      <div className={styles.sessionStats}>
                        <Users size={12} /> {s.participantCount}명 참여
                      </div>
                    )}
                    <div className={styles.sessionActions}>
                      <button
                        className={`${styles.actionBtn} ${styles.enterBtn}`}
                        onClick={() => navigate(`/professor/session/${s.id}`)}
                      >
                        <ChevronRight size={14} />
                        수업 화면 열기
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {sessions.some((s) => s.status === 'ENDED') && (
            <>
              <div className={styles.sectionHeader}>지난 회차</div>
              <div className={styles.sessionGrid}>
                {sessions.filter((s) => s.status === 'ENDED').map((s) => (
                  <div key={s.id} className={styles.sessionCard}>
                    <div className={styles.sessionCardHeader}>
                      <div>
                        <div className={styles.sessionTitle}>{s.title}</div>
                        <div className={styles.sessionTime}>
                          {new Date(s.scheduledAt).toLocaleString('ko-KR')}
                        </div>
                      </div>
                      {statusBadge(s.status)}
                    </div>
                    {(s.participantCount ?? 0) > 0 && (
                      <div className={styles.sessionStats}>
                        <Users size={12} /> {s.participantCount}명 참여
                      </div>
                    )}
                    <div className={styles.sessionActions}>
                      <button
                        className={`${styles.actionBtn} ${styles.enterBtn}`}
                        onClick={() => navigate(`/professor/session/${s.id}/report`)}
                      >
                        <FileText size={14} />
                        리포트 보기
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}

      <div className={styles.pageFooter}>
        무물보 · 수업 질문 관리 플랫폼
      </div>
    </div>
  )
}
