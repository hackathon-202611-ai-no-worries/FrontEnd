import clsx from 'clsx'
import { Spinner as AstryxSpinner } from '@astryxdesign/core/Spinner'
import styles from './Spinner.module.css'

interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const SIZE_MAP = {
  sm: 'sm',
  md: 'lg',
  lg: 'xl',
} as const

export function Spinner({ size = 'md', className }: SpinnerProps) {
  return (
    <span className={clsx(styles.wrap, className)}>
      <AstryxSpinner size={SIZE_MAP[size]} label="로딩 중" />
    </span>
  )
}
