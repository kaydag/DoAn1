export default function HomePage() {
  return (
    <div style={styles.page}>
      {/* Header / Navbar */}
      <header style={styles.header}>
        <h1 style={styles.logo}>🌱 Green Habit</h1>

        <nav style={styles.nav}>
          <a href="/login" style={styles.login}>
            Log in
          </a>

          <a href="/register" style={styles.register}>
            Create account
          </a>
        </nav>
      </header>

      {/* Hero */}
      <main>
        <section style={styles.hero}>
          <div style={styles.heroContent}>
            <p style={styles.eyebrow}>LEARN • ACT • GROW</p>

            <h2 style={styles.title}>
              Learn. Act.
              <br />
              Live greener.
            </h2>

            <p style={styles.description}>
              Discover sustainable living through interactive lessons,
              quizzes, and activities designed to help you make greener
              choices every day.
            </p>

            <a href="/register" style={styles.button}>
              Start learning →
            </a>
          </div>

          <div style={styles.visual}>
            <div style={styles.circle}>🌱</div>
            <div style={styles.leaf}>🌿</div>
            <div style={styles.tree}>🌳</div>
          </div>
        </section>

        {/* Features */}
        <section style={styles.features}>
          <div style={styles.feature}>
            <div style={styles.icon}>🌱</div>
            <h3>Learn</h3>
            <p>
              Explore lessons about sustainability and green consumption.
            </p>
          </div>

          <div style={styles.feature}>
            <div style={styles.icon}>🧠</div>
            <h3>Test your knowledge</h3>
            <p>
              Learn through quizzes and interactive activities.
            </p>
          </div>

          <div style={styles.feature}>
            <div style={styles.icon}>🌍</div>
            <h3>Make an impact</h3>
            <p>
              Track your progress and your everyday green actions.
            </p>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer style={styles.footer}>
        <p>© 2026 Green Habit</p>
      </footer>
    </div>
  )
}

const styles = {
  page: {
    minHeight: '100vh',
    background: '#f4f8f1',
    color: '#243024',
    fontFamily: 'Arial, sans-serif',
  },

  header: {
    height: '72px',
    padding: '0 8%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    background: '#ffffff',
    borderBottom: '1px solid #e1e8dd',
  },

  logo: {
    margin: 0,
    fontSize: '24px',
  },

  nav: {
    display: 'flex',
    alignItems: 'center',
    gap: '24px',
  },

  login: {
    textDecoration: 'none',
    color: '#315c3b',
    fontWeight: '600',
  },

  register: {
    textDecoration: 'none',
    color: '#ffffff',
    background: '#3B7D4F',
    padding: '11px 20px',
    borderRadius: '10px',
    fontWeight: '600',
  },

  hero: {
    minHeight: '520px',
    padding: '60px 8%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '50px',
  },

  heroContent: {
    maxWidth: '600px',
  },

  eyebrow: {
    color: '#4f8a5b',
    fontWeight: '700',
    letterSpacing: '2px',
    fontSize: '13px',
  },

  title: {
    fontSize: '64px',
    lineHeight: '1.05',
    margin: '15px 0 25px',
  },

  description: {
    fontSize: '18px',
    lineHeight: '1.7',
    color: '#5c665c',
    marginBottom: '32px',
  },

  button: {
    display: 'inline-block',
    textDecoration: 'none',
    background: '#3B7D4F',
    color: '#ffffff',
    padding: '15px 26px',
    borderRadius: '12px',
    fontWeight: '700',
    fontSize: '16px',
  },

  visual: {
    width: '360px',
    height: '360px',
    borderRadius: '50%',
    background: '#dcebd5',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    fontSize: '120px',
  },

  circle: {
    position: 'absolute',
  },

  leaf: {
    position: 'absolute',
    top: '35px',
    right: '45px',
    fontSize: '55px',
  },

  tree: {
    position: 'absolute',
    bottom: '30px',
    left: '45px',
    fontSize: '65px',
  },

  features: {
    padding: '60px 8%',
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '25px',
    background: '#ffffff',
  },

  feature: {
    padding: '30px',
    borderRadius: '16px',
    background: '#f4f8f1',
  },

  icon: {
    fontSize: '32px',
  },

  featureTitle: {
    fontSize: '20px',
  },

  featureText: {
    color: '#667066',
    lineHeight: '1.6',
  },

  footer: {
    textAlign: 'center',
    padding: '25px',
    color: '#788078',
    background: '#ffffff',
  },
} as const