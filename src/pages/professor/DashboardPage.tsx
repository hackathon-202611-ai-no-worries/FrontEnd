import { useState, useEffect, useCallback, lazy, Suspense } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Play, ChevronRight, Loader2, Users, BookOpen, Trash2, BarChart2, FileText, Sparkles, MessageSquare, AlertTriangle } from 'lucide-react'
import { api } from '@/lib/api'
import { useAuthStore } from '@/stores/authStore'
import type { Session, Unit, ConceptScore } from '@/types/api'
import styles from './DashboardPage.module.css'

const AnalyticsDashboardEmbed = lazy(() => import('./AnalyticsDashboardPage'))

type TabType = 'sessions' | 'units' | 'analytics'

export default function DashboardPage() {
  const navigate = useNavigate()
  const professor = useAuthStore((s) => s.professor)
  const [activeTab, setActiveTab] = useState<TabType>('sessions')

  // Sessions
  const [sessions, setSessions] = useState<Session[]>([])
  const [sessionsLoading, setSessionsLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newScheduledAt, setNewScheduledAt] = useState('')
  const [selectedUnitIds, setSelectedUnitIds] = useState<string[]>([])

  // Units
  const [units, setUnits] = useState<Unit[]>([])
  const [unitsLoading, setUnitsLoading] = useState(false)
  const [showCreateUnit, setShowCreateUnit] = useState(false)
  const [newUnitTitle, setNewUnitTitle] = useState('')
  const [newUnitDesc, setNewUnitDesc] = useState('')
  const [conceptScores, setConceptScores] = useState<ConceptScore[]>([])
  const [supplementLoading, setSupplementLoading] = useState<string | null>(null)

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true)
    try {
      const data = await api.get<Session[] | { items: Session[] }>('/sessions')
      const list = Array.isArray(data) ? data : (data as { items: Session[] }).items ?? []
      setSessions(list)
    } catch {
      setSessions([])
    } finally {
      setSessionsLoading(false)
    }
  }, [])

  const loadUnits = useCallback(async () => {
    setUnitsLoading(true)
    try {
      const [data, csRaw] = await Promise.all([
        api.get<Unit[] | { items: Unit[] }>('/units'),
        api.get<ConceptScore[] | { items: ConceptScore[] }>('/professors/me/concept-scores').catch(() => []),
      ])
      const unitList = Array.isArray(data) ? data : (data as { items: Unit[] }).items ?? []
      const csList = Array.isArray(csRaw) ? csRaw : (csRaw as { items: ConceptScore[] }).items ?? []
      setUnits(unitList)
      setConceptScores(csList)
    } catch {
      setUnits([])
    } finally {
      setUnitsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadSessions()
    loadUnits()
  }, [loadSessions, loadUnits])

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
      loadSessions()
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

  const handleCreateUnit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newUnitTitle.trim()) return
    try {
      await api.post('/units', {
        title: newUnitTitle.trim(),
        description: newUnitDesc.trim() || undefined,
      })
      setShowCreateUnit(false)
      setNewUnitTitle('')
      setNewUnitDesc('')
      loadUnits()
    } catch {
      // silent
    }
  }

  const handleDeleteUnit = async (unitId: string) => {
    if (!window.confirm('단원을 삭제하시겠습니까?')) return
    try {
      await api.delete(`/units/${unitId}`)
      loadUnits()
    } catch {
      // silent
    }
  }

  const handleGenerateSupplement = async (unitId: string) => {
    setSupplementLoading(unitId)
    try {
      await api.post<{ jobId: string }>(`/units/${unitId}/supplement`)
      alert('보충자료 생성이 요청되었습니다. 완료까지 시간이 걸릴 수 있습니다.')
    } catch {
      alert('보충자료 생성 요청에 실패했습니다.')
    } finally {
      setSupplementLoading(null)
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
      <aside className={styles.sidebar}>
        {professor && (
          <div className={styles.profCard}>
            <div className={styles.avatar}>{professor.name[0]}</div>
            <div className={styles.profName}>{professor.name}</div>
            <div className={styles.profEmail}>{professor.email}</div>
          </div>
        )}
        <div className={styles.tabNav}>
          <button
            className={`${styles.tabNavBtn} ${activeTab === 'sessions' ? styles.tabNavBtnActive : ''}`}
            onClick={() => setActiveTab('sessions')}
          >
            <Users size={16} />
            수업 회차
          </button>
          <button
            className={`${styles.tabNavBtn} ${activeTab === 'units' ? styles.tabNavBtnActive : ''}`}
            onClick={() => setActiveTab('units')}
          >
            <BookOpen size={16} />
            단원 관리
          </button>
          <button
            className={`${styles.tabNavBtn} ${activeTab === 'analytics' ? styles.tabNavBtnActive : ''}`}
            onClick={() => setActiveTab('analytics')}
          >
            <BarChart2 size={16} />
            학습 분석
          </button>
        </div>
      </aside>

      <div className={styles.main}>
        {activeTab === 'sessions' && (
          <>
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

            {sessionsLoading ? (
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
          </>
        )}

        {activeTab === 'units' && (
          <>
            <div className={styles.mainHeader}>
              <h2 className={styles.mainTitle}>단원 관리</h2>
              <button className={styles.createBtn} onClick={() => setShowCreateUnit(true)}>
                <Plus size={16} />
                새 단원 추가
              </button>
            </div>

            {showCreateUnit && (
              <form className={styles.createForm} onSubmit={handleCreateUnit}>
                <h3>새 단원</h3>
                <div className={styles.formRow}>
                  <div style={{ flex: 2 }}>
                    <label>단원 제목</label>
                    <input
                      value={newUnitTitle}
                      onChange={(e) => setNewUnitTitle(e.target.value)}
                      placeholder="예: 프로세스 스케줄링"
                      required
                    />
                  </div>
                  <div style={{ flex: 2 }}>
                    <label>설명 (선택)</label>
                    <input
                      value={newUnitDesc}
                      onChange={(e) => setNewUnitDesc(e.target.value)}
                      placeholder="단원에 대한 간단한 설명"
                    />
                  </div>
                </div>
                <div className={styles.formActions}>
                  <button type="button" className={styles.formCancel} onClick={() => setShowCreateUnit(false)}>
                    취소
                  </button>
                  <button type="submit" className={styles.formSave}>
                    생성
                  </button>
                </div>
              </form>
            )}

            {unitsLoading ? (
              <div className={styles.loadingCenter}>
                <Loader2 size={24} className={styles.spinner} color="var(--color-primary)" />
              </div>
            ) : units.length === 0 ? (
              <div className={styles.emptyState}>
                <BookOpen size={40} />
                <p>아직 단원이 없습니다.<br />위의 버튼으로 새 단원을 추가하세요.</p>
              </div>
            ) : (
              <div className={styles.unitList}>
                {units.map((u) => {
                  const cs = conceptScores.find((c) => c.unitId === u.id)
                  const linkedSessions = sessions.filter((s) => s.unitIds?.includes(u.id))
                  const totalParticipants = linkedSessions.reduce((sum, s) => sum + (s.participantCount ?? 0), 0)
                  return (
                    <div key={u.id} className={styles.unitCard}>
                      <div className={styles.unitInfo}>
                        <div className={styles.unitTitle}>{u.title}</div>
                        {u.description && (
                          <div className={styles.unitDesc}>{u.description}</div>
                        )}
                        <div className={styles.unitStats}>
                          <span className={styles.unitStat}>
                            <FileText size={12} />
                            수업 {linkedSessions.length}회
                          </span>
                          <span className={styles.unitStat}>
                            <Users size={12} />
                            참여 {totalParticipants}명
                          </span>
                          {cs?.questionCount != null && (
                            <span className={styles.unitStat}>
                              <MessageSquare size={12} />
                              질문 {cs.questionCount}개
                            </span>
                          )}
                          {cs?.unresolvedRatio != null && (
                            <span className={styles.unitStat}>
                              <AlertTriangle size={12} />
                              미해결 {(cs.unresolvedRatio * 100).toFixed(0)}%
                            </span>
                          )}
                          <span className={styles.unitStat}>
                            <BarChart2 size={12} />
                            이해도 {cs?.score ?? 0}점
                          </span>
                        </div>
                      </div>
                      <button
                        className={styles.unitSupplementBtn}
                        onClick={() => handleGenerateSupplement(u.id)}
                        disabled={supplementLoading === u.id}
                        title="AI 보충자료 생성"
                      >
                        {supplementLoading === u.id ? <Loader2 size={16} className={styles.spinner} /> : <Sparkles size={16} />}
                      </button>
                      <button
                        className={styles.unitDeleteBtn}
                        onClick={() => handleDeleteUnit(u.id)}
                        title="단원 삭제"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
          </>
        )}

        {activeTab === 'analytics' && (
          <>
            <div className={styles.mainHeader}>
              <h2 className={styles.mainTitle}>학습 분석</h2>
            </div>
            <Suspense fallback={<div className={styles.loadingCenter}><Loader2 size={24} className={styles.spinner} color="var(--color-primary)" /></div>}>
              <AnalyticsDashboardEmbed />
            </Suspense>
          </>
        )}

        <div className={styles.pageFooter}>
          무물보 · 수업 질문 관리 플랫폼
        </div>
      </div>
    </div>
  )
}
