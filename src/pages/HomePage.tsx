import { Link } from 'react-router-dom'
import { GraduationCap, Users, Brain, ArrowRight } from 'lucide-react'
import styles from './HomePage.module.css'

export default function HomePage() {
  return (
    <div className={styles.root}>
      <div className={styles.hero}>
        <div className={styles.logoMark}>
          <Brain size={40} strokeWidth={1.5} />
        </div>
        <h1 className={styles.title}>헷갈림 지도</h1>
        <p className={styles.subtitle}>
          수업 중 익명 질문을 AI가 묶어<br />
          학생들이 가장 헷갈리는 주제를 보여줍니다
        </p>
        <div className={styles.ctas}>
          <Link to="/login" className={styles.ctaPrimary}>
            <GraduationCap size={20} />
            교수로 로그인
            <ArrowRight size={16} />
          </Link>
          <Link to="/join" className={styles.ctaSecondary}>
            <Users size={20} />
            학생으로 참여하기
            <ArrowRight size={16} />
          </Link>
        </div>
      </div>

      <div className={styles.features}>
        <div className={styles.feature}>
          <div className={styles.featureIcon} style={{ background: 'var(--color-primary-light)' }}>
            <Users size={24} color="var(--color-primary)" />
          </div>
          <h3>익명 질문</h3>
          <p>이름, 학번 없이 QR로 입장하여 편하게 질문합니다</p>
        </div>
        <div className={styles.feature}>
          <div className={styles.featureIcon} style={{ background: 'var(--color-success-light)' }}>
            <Brain size={24} color="var(--color-success)" />
          </div>
          <h3>AI 질문 묶기</h3>
          <p>비슷한 질문을 AI가 자동으로 묶어 Top 3를 보여줍니다</p>
        </div>
        <div className={styles.feature}>
          <div className={styles.featureIcon} style={{ background: 'var(--color-warning-light)' }}>
            <GraduationCap size={24} color="var(--color-warning)" />
          </div>
          <h3>재설명 초안</h3>
          <p>AI가 헷갈리는 주제에 대한 재설명 초안을 생성합니다</p>
        </div>
      </div>
    </div>
  )
}
