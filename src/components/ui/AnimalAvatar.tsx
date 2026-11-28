import { getAnimalAvatar } from '@/lib/animalAvatar'
import styles from './AnimalAvatar.module.css'

interface AnimalAvatarProps {
  nickname: string
  size?: 'sm' | 'md' | 'lg'
}

export function AnimalAvatar({ nickname, size = 'md' }: AnimalAvatarProps) {
  const { emoji, color } = getAnimalAvatar(nickname)

  return (
    <span
      className={`${styles.avatar} ${styles[size]}`}
      style={{ background: `${color}18` }}
      role="img"
      aria-label={nickname}
    >
      {emoji}
    </span>
  )
}
