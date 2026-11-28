import { Outlet } from 'react-router-dom'
import { MessageSquare } from 'lucide-react'
import styles from './StudentLayout.module.css'

export default function StudentLayout() {
  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <MessageSquare size={18} color="var(--color-primary)" />
        <span className={styles.logo}>헷갈림 지도</span>
      </header>
      <main className={styles.content}>
        <Outlet />
      </main>
    </div>
  )
}
