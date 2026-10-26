import "./HomePage.css";
import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

export default function HomePage() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    async function checkSession() {
      const { data: { session } } = await supabase.auth.getSession();

      setIsLoggedIn(!!session);
      setIsChecking(false);
    }

    checkSession();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        setIsLoggedIn(!!session);
        setIsChecking(false);
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  return (
    <div style={styles.page}>
      {/* Header */}
      <header style={styles.header} className="animate-in">
        <h1 style={styles.logo}>
          <span style={styles.logoIcon}>🌱</span>
          Green Habit
        </h1>

        <nav style={styles.nav}>
          <span style={styles.tagline}>
            Small steps. Real change.
          </span>
            {!isChecking && (
            isLoggedIn ? (
              <a href="/dashboard" style={styles.login} className="secondary-button">
                Go to Dashboard
              </a>
            ) : (
              <a href="/login" style={styles.login} className="secondary-button">
                Log in
              </a>
            )
          )}
        </nav>
      </header>

      <main>
        {/* Hero section */}
        <section style={styles.hero}>
          <div style={styles.heroContent} className="animate-in delay-1">
            <p style={styles.eyebrow}>
              A greener life starts with a little learning
            </p>

            <h2 style={styles.title}>
              Small habits.
              <br />
              A better planet.
            </h2>

            <p style={styles.description}>
              Learn sustainable living, one simple step at a time.
              Build your knowledge, try everyday actions, and see
              your progress grow.
            </p>

            <div style={styles.buttons} className="animate-in delay-1">
              {!isChecking && (
                isLoggedIn ? (
                  <a href="/dashboard" style={styles.register} className="register">
                    Go to Dashboard →
                  </a>
                ) : (
                  <>
                    <a href="/register" style={styles.register} className="register">
                      Create account&nbsp; →
                    </a>
                    <a href="/login" style={styles.secondaryButton} className="secondary-button">
                      Log in
                    </a>
                  </>
                )
              )}
            </div>

            <p style={styles.note}>
              Free to learn. Just 5–10 minutes a day.
            </p>
          </div>

          {/* Hero illustration */}
          <div style={styles.visual} className="animate-in delay-1">
            <img
              src="/public/green-habit-hero.png"
              alt="Sustainable living in a green neighborhood"
              style={styles.heroImage}
            />
          </div>
        </section>

        {/* Feature cards */}
        <section style={styles.features2} className="animate-in delay-2">
          <div style={styles.feature} className="animate-in delay-1">
            <img
            src="/public/green-habit-hero.png"
            alt="Sustainable living in a green neighborhood"
            style={styles.icon}
            />
            <div>
              <h3 style={styles.featureTitle}>
                Learn a little
              </h3>
              <p style={styles.featureText}>
                Friendly lessons on six everyday topics.
              </p>
            </div>
          </div>

          <div style={styles.feature} className="animate-in delay-2">
            <img
            src="/public/green-habit-hero.png"
            alt="Sustainable living in a green neighborhood"
            style={styles.icon}
            />
            <div>
              <h3 style={styles.featureTitle}>
                Make it a habit
              </h3>
              <p style={styles.featureText}>
                Put your learning into real-world action.
              </p>
            </div>
          </div>

          <div style={styles.feature} className="animate-in delay-3">
            <img
            src="/public/green-habit-hero.png"
            alt="Sustainable living in a green neighborhood"
            style={styles.icon}
            />
            <div>
              <h3 style={styles.featureTitle}>
                See yourself grow
              </h3>
              <p style={styles.featureText}>
                Earn points and celebrate your progress.
              </p>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer style={styles.footer}>
        <span>© 2026 Green Habit</span>
        <nav style={styles.footerLinks}>
          <a href="/privacy" style={styles.footerLink}>Privacy</a>
          <span>·</span>
          <a href="/terms" style={styles.footerLink}>Terms</a>
          <span>·</span>
          <span>Learning for a lighter footprint</span>
        </nav>
      </footer>
    </div>
  );
}

const GREEN = "#3B7D4F";

const styles = {
  page: {
    minHeight: "100vh",
    background: "#F7F7F0",
    color: GREEN,
    fontFamily: "Arial, sans-serif",
    boxSizing: "border-box" as const,
  },

  header: {
    minHeight: "96px",
    padding: "0 5%",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    gap: "20px",
  },

  logo: {
    margin: 0,
    display: "flex",
    alignItems: "center",
    gap: "10px",
    fontSize: "22px",
    color: GREEN,
  },

  logoIcon: {
    background: GREEN,
    color: "#FFFFFF",
    borderRadius: "9px",
    padding: "7px",
    fontSize: "23px",
  },

  nav: {
    display: "flex",
    alignItems: "center",
    gap: "24px",
  },

  tagline: {
    fontSize: "13px",
    color: "#788579",
  },

  login: {
    textDecoration: "none",
    color: GREEN,
    background: "#FFFFFF",
    border: "1px solid #DDE4D9",
    padding: "14px 20px",
    borderRadius: "9px",
    fontWeight: "600",
  },

  hero: {
    padding: "72px 6.25% 64px",
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    alignItems: "center",
    gap: "7%",
  },

  heroContent: {
    maxWidth: "510px",
  },

  eyebrow: {
    display: "inline-block",
    background: "#E9F0E4",
    color: GREEN,
    padding: "7px 12px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "600",
    margin: "0 0 24px",
  },

  title: {
    fontSize: "clamp(36px, 4.5vw, 58px)",
    lineHeight: "1.04",
    letterSpacing: "-1.5px",
    color: GREEN,
    margin: "0 0 26px",
  },

  description: {
    fontSize: "18px",
    lineHeight: "1.65",
    color: "#788579",
    margin: "0 0 24px",
  },

  buttons: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap" as const,
    gap: "12px",
  },

  register: {
    display: "inline-block",
    textDecoration: "none",
    background: GREEN,
    color: "#FFFFFF",
    padding: "15px 20px",
    borderRadius: "9px",
    fontWeight: "600",
    fontSize: "14px",
  },

  secondaryButton: {
    display: "inline-block",
    textDecoration: "none",
    color: GREEN,
    background: "#FFFFFF",
    border: "1px solid #DDE4D9",
    padding: "14px 20px",
    borderRadius: "9px",
    fontWeight: "600",
    fontSize: "14px",
  },

  note: {
    fontSize: "13px",
    color: "#788579",
    marginTop: "24px",
  },

  visual: {
    minWidth: 0,
    width: "100%",
    aspectRatio: "1.43",
    borderRadius: "17px",
    background: "#F4EDD9",
    padding: "5%",
    boxSizing: "border-box" as const,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },

  heroImage: {
    width: "100%",
    height: "100%",
    objectFit: "cover" as const,
    display: "block",
  },


  features: {
    padding: "16px 6.25% 40px",
    display: "grid",
    gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
    gap: "24px",
  },

  features2: {
    padding: "16px 6.25% 40px",
    display: "grid",
    gridTemplateColumns: "1fr",
    gap: "24px",
  },

  feature: {
    display: "flex",
    alignItems: "center",
    gap: "16px",
    padding: "24px",
    borderRadius: "17px",
    background: "#FFFFFF",
    border: "1px solid #DDE4D9",
    minWidth: 0,
  },

  icon: {
    flexShrink: 0,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    width: "44px",
    height: "44px",
    borderRadius: "13px",
    background: "#E6EFEB",
    fontSize: "23px",
  },

  featureTitle: {
    color: GREEN,
    fontSize: "16px",
    margin: "0 0 8px",
  },

  featureText: {
    color: "#788579",
    fontSize: "13px",
    lineHeight: "1.5",
    margin: 0,
  },

  footer: {
    padding: "20px 6.25% 32px",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    flexWrap: "wrap" as const,
    gap: "16px",
    color: "#788579",
    fontSize: "12px",
  },

  footerLinks: {
    display: "flex",
    alignItems: "center",
    flexWrap: "wrap" as const,
    gap: "14px",
  },

  footerLink: {
    textDecoration: "none",
    color: "#788579",
  },
} as const;
