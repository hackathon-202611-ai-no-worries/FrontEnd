import clsx from 'clsx'
import styles from './Badge.module.css'

interface BadgeProps {
  variant?: 'info' | 'success' | 'warning' | 'danger' | 'neutral'
  children: string
  className?: string
}

export function Badge({ variant = 'neutral', children, className }: BadgeProps) {
  return (
    <span className={clsx(styles.badge, styles[variant], className)}>
      {children}
    </span>
  )
}
