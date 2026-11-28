import { useState, useCallback } from 'react'

export function useToast(duration = 2500): [string, (msg: string) => void] {
  const [message, setMessage] = useState('')

  const show = useCallback((msg: string) => {
    setMessage(msg)
    setTimeout(() => setMessage(''), duration)
  }, [duration])

  return [message, show]
}
