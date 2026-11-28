const ANIMAL_MAP: Record<string, { emoji: string; color: string }> = {
  고양이: { emoji: '🐱', color: '#F59E0B' },
  강아지: { emoji: '🐶', color: '#8B5CF6' },
  호랑이: { emoji: '🐯', color: '#EF4444' },
  사자: { emoji: '🦁', color: '#F97316' },
  토끼: { emoji: '🐰', color: '#EC4899' },
  곰: { emoji: '🐻', color: '#78716C' },
  판다: { emoji: '🐼', color: '#1F2937' },
  여우: { emoji: '🦊', color: '#EA580C' },
  늑대: { emoji: '🐺', color: '#6366F1' },
  코끼리: { emoji: '🐘', color: '#6B7280' },
  기린: { emoji: '🦒', color: '#D97706' },
  펭귄: { emoji: '🐧', color: '#0EA5E9' },
  부엉이: { emoji: '🦉', color: '#92400E' },
  독수리: { emoji: '🦅', color: '#7C3AED' },
  돌고래: { emoji: '🐬', color: '#0284C7' },
  고래: { emoji: '🐳', color: '#2563EB' },
  거북이: { emoji: '🐢', color: '#16A34A' },
  뱀: { emoji: '🐍', color: '#65A30D' },
  원숭이: { emoji: '🐵', color: '#A16207' },
  다람쥐: { emoji: '🐿️', color: '#B45309' },
  햄스터: { emoji: '🐹', color: '#F472B6' },
  코알라: { emoji: '🐨', color: '#9CA3AF' },
  악어: { emoji: '🐊', color: '#15803D' },
  하마: { emoji: '🦛', color: '#7C3AED' },
  낙타: { emoji: '🐫', color: '#CA8A04' },
  양: { emoji: '🐑', color: '#E5E7EB' },
  소: { emoji: '🐮', color: '#92400E' },
  돼지: { emoji: '🐷', color: '#FB7185' },
  닭: { emoji: '🐔', color: '#DC2626' },
  오리: { emoji: '🦆', color: '#0D9488' },
  나비: { emoji: '🦋', color: '#A855F7' },
  꿀벌: { emoji: '🐝', color: '#EAB308' },
  개구리: { emoji: '🐸', color: '#22C55E' },
  문어: { emoji: '🐙', color: '#E11D48' },
  상어: { emoji: '🦈', color: '#475569' },
  수달: { emoji: '🦦', color: '#78716C' },
  카멜레온: { emoji: '🦎', color: '#10B981' },
  유니콘: { emoji: '🦄', color: '#D946EF' },
  용: { emoji: '🐉', color: '#B91C1C' },
  말: { emoji: '🐴', color: '#78350F' },
}

const DEFAULT_AVATAR = { emoji: '🐾', color: '#6B7280' }

export function parseNickname(nickname: string): { animal: string; number: string } {
  const match = nickname.match(/^(.+?)(\d+)$/)
  if (match) return { animal: match[1], number: match[2] }
  return { animal: nickname, number: '' }
}

export function getAnimalAvatar(nickname: string): { emoji: string; color: string } {
  const { animal } = parseNickname(nickname)
  return ANIMAL_MAP[animal] ?? DEFAULT_AVATAR
}
