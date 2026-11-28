import { useState, useEffect } from 'react'
import { Outlet, Link, useNavigate, useLocation } from 'react-router-dom'
import { Map, LogOut, Menu, Users, BookOpen, BarChart2 } from 'lucide-react'
import { useAuthStore } from '@/stores/authStore'
import styles from './ProfessorLayout.module.css'

const NAV_ITEMS = [
  { label: '수업 회차', icon: Users, href: '/professor/dashboard' },
  { label: '단원 관리', icon: BookOpen, href: '/professor/units' },
  { label: '학습 분석', icon: BarChart2, href: '/professor/analytics' },
]

export default function ProfessorLayout() {
  const navigate = useNavigate()
  const location = useLocation()
  const { isAuthenticated, professor, logout } = useAuthStore()
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 769)

  useEffect(() => {
    if (window.innerWidth < 769) setSidebarOpen(false)
  }, [location.pathname])

  useEffect(() => {
    if (!isAuthenticated) navigate('/login', { replace: true })
  }, [isAuthenticated, navigate])

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  if (!isAuthenticated) return null

  const isActive = (href: string) => {
    if (href === '/professor/dashboard') {
      return location.pathname === '/professor/dashboard'
        || location.pathname === '/professor'
        || location.pathname.startsWith('/professor/session/')
    }
    return location.pathname.startsWith(href)
  }

  return (
    <div className={styles.layout}>
      <header className={styles.topBar}>
        <div className={styles.topLeft}>
          <button
            className={styles.menuBtn}
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label={sidebarOpen ? '사이드바 닫기' : '사이드바 열기'}
          >
            <Menu size={20} />
          </button>
          <Link to="/professor/dashboard" className={styles.logoArea}>
            <div className={styles.logoIcon}><Map size={18} /></div>
            <span className={styles.logoText}>무물보</span>
          </Link>
        </div>
        <div className={styles.rightArea}>
          {professor && <span className={styles.profName}>{professor.name} 교수</span>}
          <button className={styles.logoutBtn} onClick={handleLogout}>
            <LogOut size={14} />
            로그아웃
          </button>
        </div>
      </header>
      <div className={styles.body}>
        {sidebarOpen && <div className={styles.sidebarOverlay} onClick={() => setSidebarOpen(false)} />}
        <aside className={`${styles.sidebar} ${sidebarOpen ? styles.sidebarOpen : styles.sidebarClosed}`}>
          {professor && (
            <div className={styles.profCard}>
              <div className={styles.avatar}>{professor.name[0]}</div>
              <div className={styles.profCardName}>{professor.name}</div>
              <div className={styles.profCardEmail}>{professor.email}</div>
            </div>
          )}
          <nav className={styles.nav}>
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.href}
                to={item.href}
                className={`${styles.navBtn} ${isActive(item.href) ? styles.navBtnActive : ''}`}
              >
                <item.icon size={16} />
                {item.label}
              </Link>
            ))}
          </nav>
        </aside>
        <main className={styles.content}>
          <Outlet />
        </main>
      </div>
    </div>
  )
}
