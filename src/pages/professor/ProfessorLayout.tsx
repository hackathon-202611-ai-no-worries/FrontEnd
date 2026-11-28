import { useEffect } from 'react'
import { Outlet, Link, useNavigate } from 'react-router-dom'
import { Map, LogOut } from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import styles from './ProfessorLayout.module.css'

export default function ProfessorLayout() {
  const navigate = useNavigate()
  const { isAuthenticated, professor, logout } = useAuthStore()

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login', { replace: true })
    }
  }, [isAuthenticated, navigate])

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  if (!isAuthenticated) return null

  return (
    <div className={styles.layout}>
      <header className={styles.topBar}>
        <Link to="/professor/dashboard" className={styles.logoArea}>
          <div className={styles.logoIcon}>
            <Map size={18} />
          </div>
          <span className={styles.logoText}>헷갈림 지도</span>
        </Link>
        <div className={styles.rightArea}>
          {professor && (
            <span className={styles.profName}>{professor.name} 교수</span>
          )}
          <button className={styles.logoutBtn} onClick={handleLogout}>
            <LogOut size={14} />
            로그아웃
          </button>
        </div>
      </header>
      <main className={styles.content}>
        <Outlet />
      </main>
    </div>
  )
}
