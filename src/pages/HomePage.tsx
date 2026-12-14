import { Link } from 'react-router-dom'
import { GraduationCap, Users, Brain, ArrowRight } from 'lucide-react'
import styles from './HomePage.module.css'

export default function HomePage() {
  return (
    <div className={styles.root}>
      <header className={styles.topNav}>
        <div className={styles.topNavInner}>
          <Link to="/" className={styles.navBrand}>
            <span className={styles.navBrandIcon}>
              <Brain size={18} strokeWidth={2} />
            </span>
            <span className={styles.navBrandText}>무물보</span>
          </Link>
          <nav className={styles.navActions} aria-label="빠른 이동">
            <Link to="/join" className={styles.navLinkSecondary}>
              학생 참여
            </Link>
            <Link to="/login" className={styles.navLinkPrimary}>
              교수 로그인
            </Link>
          </nav>
        </div>
      </header>

      <main className={styles.main}>
        <section className={styles.heroBand}>
          <div className={styles.heroInner}>
            <div className={styles.logoMark}>
              <Brain size={32} strokeWidth={1.75} />
            </div>
            <h1 className={styles.title}>무물보</h1>
            <p className={styles.subtitle}>
              수업 중 익명 질문을 AI가 묶어<br />
              학생들이 가장 헷갈리는 주제를 보여줍니다
            </p>
            <div className={styles.ctas}>
              <Link to="/login" className={styles.ctaPrimary}>
                <GraduationCap size={18} />
                <span>교수로 로그인</span>
                <ArrowRight size={16} />
              </Link>
              <Link to="/join" className={styles.ctaSecondary}>
                <Users size={18} />
                <span>학생으로 참여하기</span>
                <ArrowRight size={16} />
              </Link>
            </div>
          </div>
        </section>

        <section className={styles.featuresSection} aria-label="주요 기능">
          <div className={styles.features}>
            <article className={styles.feature}>
              <div className={styles.featureIcon}>
                <Users size={22} strokeWidth={1.9} />
              </div>
              <h3>익명 질문</h3>
              <p>이름, 학번 없이 QR로 입장하여 편하게 질문합니다</p>
            </article>
            <article className={styles.feature}>
              <div className={styles.featureIcon}>
                <Brain size={22} strokeWidth={1.9} />
              </div>
              <h3>AI 질문 묶기</h3>
              <p>비슷한 질문을 AI가 자동으로 묶어 Top 3를 보여줍니다</p>
            </article>
            <article className={styles.feature}>
              <div className={styles.featureIcon}>
                <GraduationCap size={22} strokeWidth={1.9} />
              </div>
              <h3>재설명 초안</h3>
              <p>AI가 헷갈리는 주제에 대한 재설명 초안을 생성합니다</p>
            </article>
          </div>
        </section>
      </main>

      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <span>무물보 · 수업 질문 관리 플랫폼</span>
        </div>
      </footer>
    </div>
  )
}
