import type { ReactNode } from 'react'
import clsx from 'clsx'
import styles from './Card.module.css'

interface CardProps {
  title?: string
  children: ReactNode
  className?: string
}

export function Card({ title, children, className }: CardProps) {
  return (
    <div className={clsx(styles.card, className)}>
      {title && <h3 className={styles.title}>{title}</h3>}
      {children}
    </div>
  )
}
