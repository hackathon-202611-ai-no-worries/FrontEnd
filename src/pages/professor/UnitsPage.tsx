import { useState, useEffect, useCallback } from 'react'
import {
  Plus, Loader2, BookOpen, Trash2, Sparkles,
  FileText, Users, MessageSquare, AlertTriangle, BarChart2,
} from 'lucide-react'
import { api } from '@/lib/api'
import type { Session, Unit, ConceptScore } from '@/types/api'
import styles from './UnitsPage.module.css'

export default function UnitsPage() {
  const [units, setUnits] = useState<Unit[]>([])
  const [sessions, setSessions] = useState<Session[]>([])
  const [conceptScores, setConceptScores] = useState<ConceptScore[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreate, setShowCreate] = useState(false)
  const [newTitle, setNewTitle] = useState('')
  const [newDesc, setNewDesc] = useState('')
  const [supplementLoading, setSupplementLoading] = useState<string | null>(null)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [uRaw, sRaw, csRaw] = await Promise.all([
        api.get<Unit[] | { items: Unit[] }>('/units'),
        api.get<Session[] | { items: Session[] }>('/sessions').catch(() => []),
        api.get<ConceptScore[] | { items: ConceptScore[] }>('/professors/me/concept-scores').catch(() => []),
      ])
      setUnits(Array.isArray(uRaw) ? uRaw : (uRaw as { items: Unit[] }).items ?? [])
      setSessions(Array.isArray(sRaw) ? sRaw : (sRaw as { items: Session[] }).items ?? [])
      setConceptScores(Array.isArray(csRaw) ? csRaw : (csRaw as { items: ConceptScore[] }).items ?? [])
    } catch {
      setUnits([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newTitle.trim()) return
    try {
      await api.post('/units', {
        title: newTitle.trim(),
        description: newDesc.trim() || undefined,
      })
      setShowCreate(false)
      setNewTitle('')
      setNewDesc('')
      load()
    } catch {
      // silent
    }
  }

  const handleDelete = async (unitId: string) => {
    if (!window.confirm('단원을 삭제하시겠습니까?')) return
    try {
      await api.delete(`/units/${unitId}`)
      load()
    } catch {
      // silent
    }
  }

  const handleSupplement = async (unitId: string) => {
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

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h2 className={styles.title}>단원 관리</h2>
        <button className={styles.createBtn} onClick={() => setShowCreate(true)}>
          <Plus size={16} />
          새 단원 추가
        </button>
      </div>

      {showCreate && (
        <form className={styles.createForm} onSubmit={handleCreate}>
          <h3>새 단원</h3>
          <div className={styles.formRow}>
            <div style={{ flex: 2 }}>
              <label>단원 제목</label>
              <input
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="예: 프로세스 스케줄링"
                required
              />
            </div>
            <div style={{ flex: 2 }}>
              <label>설명 (선택)</label>
              <input
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
                placeholder="단원에 대한 간단한 설명"
              />
            </div>
          </div>
          <div className={styles.formActions}>
            <button type="button" className={styles.cancelBtn} onClick={() => setShowCreate(false)}>
              취소
            </button>
            <button type="submit" className={styles.saveBtn}>
              생성
            </button>
          </div>
        </form>
      )}

      {loading ? (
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
            const linked = sessions.filter((s) => s.unitIds?.includes(u.id))
            const totalParticipants = linked.reduce((sum, s) => sum + (s.participantCount ?? 0), 0)
            return (
              <div key={u.id} className={styles.unitCard}>
                <div className={styles.unitInfo}>
                  <div className={styles.unitTitle}>{u.title}</div>
                  {u.description && <div className={styles.unitDesc}>{u.description}</div>}
                  <div className={styles.unitStats}>
                    <span className={styles.unitStat}><FileText size={12} /> 수업 {linked.length}회</span>
                    <span className={styles.unitStat}><Users size={12} /> 참여 {totalParticipants}명</span>
                    {cs?.questionCount != null && (
                      <span className={styles.unitStat}><MessageSquare size={12} /> 질문 {cs.questionCount}개</span>
                    )}
                    {cs?.unresolvedRatio != null && (
                      <span className={styles.unitStat}><AlertTriangle size={12} /> 미해결 {(cs.unresolvedRatio * 100).toFixed(0)}%</span>
                    )}
                    <span className={styles.unitStat}><BarChart2 size={12} /> 이해도 {cs?.score ?? 0}점</span>
                  </div>
                </div>
                <div className={styles.unitActions}>
                  <button
                    className={styles.supplementBtn}
                    onClick={() => handleSupplement(u.id)}
                    disabled={supplementLoading === u.id}
                    title="AI 보충자료 생성"
                  >
                    {supplementLoading === u.id ? <Loader2 size={16} className={styles.spinner} /> : <Sparkles size={16} />}
                  </button>
                  <button
                    className={styles.deleteBtn}
                    onClick={() => handleDelete(u.id)}
                    title="단원 삭제"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
