import { Outlet } from 'react-router-dom'
import { MessageSquare } from 'lucide-react'
import styles from './StudentLayout.module.css'

export default function StudentLayout() {
  return (
    <div className={styles.layout}>
      <header className={styles.header}>
        <span className={styles.logoIcon}>
          <MessageSquare size={15} strokeWidth={2.2} />
        </span>
        <span className={styles.logo}>무물보</span>
      </header>
      <main className={styles.content}>
        <Outlet />
      </main>
    </div>
  )
}
