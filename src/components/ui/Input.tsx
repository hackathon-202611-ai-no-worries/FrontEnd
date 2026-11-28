import type { InputHTMLAttributes, TextareaHTMLAttributes } from 'react'
import clsx from 'clsx'
import styles from './Input.module.css'

type BaseProps = {
  label?: string
  error?: string
  className?: string
}

type TextInputProps = BaseProps & { multiline?: false } & InputHTMLAttributes<HTMLInputElement>
type TextAreaProps = BaseProps & { multiline: true } & TextareaHTMLAttributes<HTMLTextAreaElement>

type InputProps = TextInputProps | TextAreaProps

export function Input(props: InputProps) {
  const { label, error, className, multiline, ...rest } = props
  const id = rest.id || rest.name

  return (
    <div className={clsx(styles.wrapper, error && styles.hasError, className)}>
      {label && (
        <label className={styles.label} htmlFor={id}>
          {label}
        </label>
      )}
      {multiline ? (
        <textarea
          id={id}
          className={styles.textarea}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          {...(rest as TextareaHTMLAttributes<HTMLTextAreaElement>)}
        />
      ) : (
        <input
          id={id}
          className={styles.input}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          {...(rest as InputHTMLAttributes<HTMLInputElement>)}
        />
      )}
      {error && (
        <p id={`${id}-error`} className={styles.errorText} role="alert">
          {error}
        </p>
      )}
    </div>
  )
}
