import { useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import styles from './BackButton.module.css'

interface BackButtonProps {
  label: string
  fallbackPath: string
}

export function BackButton({ label, fallbackPath }: BackButtonProps) {
  const navigate = useNavigate()

  const handleClick = () => {
    if (window.history.length > 1) {
      navigate(-1)
    } else {
      navigate(fallbackPath, { replace: true })
    }
  }

  return (
    <button className={styles.backBtn} onClick={handleClick} type="button">
      <ChevronLeft size={16} />
      {label}
    </button>
  )
}
