import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../lib/supabase";
import SignupVerification from "../components/SignupVerification";
import "./Login.css";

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
  },

  logoIcon: {
    background: GREEN,
    color: "#FFFFFF",
    borderRadius: "9px",
    padding: "7px",
    fontSize: "23px",
  },

  tagline: {
    fontSize: "13px",
    color: "#788579",
  },

  main: {
    padding: "36px 6.25% 64px",
    display: "grid",
    gridTemplateColumns: "1fr 1fr",
    alignItems: "center",
    gap: "7%",
  },

  visual: {
    width: "100%",
    aspectRatio: "1.43",
    borderRadius: "17px",
    background: "#F4EDD9",
    overflow: "hidden",
  },

  image: {
    width: "100%",
    height: "100%",
    objectFit: "cover" as const,
    display: "block",
  },

  heading: {
    color: GREEN,
    fontSize: "clamp(28px, 3vw, 36px)",
    lineHeight: "1.15",
    margin: "24px 0 10px",
  },

  description: {
    fontSize: "15px",
    lineHeight: "1.65",
    color: "#788579",
    margin: "0 0 24px",
  },

  badge: {
    display: "inline-block",
    background: "#E9F0E4",
    color: GREEN,
    padding: "7px 12px",
    borderRadius: "20px",
    fontSize: "12px",
    fontWeight: "600",
  },

  card: {
    width: "100%",
    maxWidth: "480px",
    justifySelf: "center",
    boxSizing: "border-box" as const,
    background: "#FFFFFF",
    border: "1px solid #DDE4D9",
    borderRadius: "24px",
    padding: "40px",
  },

  backLink: {
    display: "inline-block",
    textDecoration: "none",
    color: GREEN,
    fontSize: "13px",
  },

  label: {
    display: "block",
    color: "#263E30",
    fontSize: "13px",
    fontWeight: "600",
    marginBottom: "9px",
  },

  input: {
    width: "100%",
    boxSizing: "border-box" as const,
    padding: "14px 15px",
    border: "1px solid #DDE4D9",
    borderRadius: "9px",
    fontSize: "14px",
    color: "#263E30",
    background: "#FFFFFF",
    outlineColor: GREEN,
  },

  passwordRow: {
    display: "flex",
    alignItems: "center",
    border: "1px solid #DDE4D9",
    borderRadius: "9px",
    paddingRight: "12px",
  },

  passwordInput: {
    flex: 1,
    minWidth: 0,
    border: "none",
    outline: "none",
    padding: "14px 15px",
    fontSize: "14px",
    background: "transparent",
    color: "#263E30",
  },

  textButton: {
    border: "none",
    background: "transparent",
    color: GREEN,
    cursor: "pointer",
    fontSize: "13px",
  },

  primaryButton: {
    width: "100%",
    border: "none",
    borderRadius: "9px",
    padding: "15px",
    background: GREEN,
    color: "#FFFFFF",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
  },

  footer: {
    textAlign: "center" as const,
    fontSize: "14px",
    color: GREEN,
    marginTop: "24px",
  },
} as const;

export default function Login() {
  const { session, role, loading: authLoading } = useAuth();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [pending, setPending] = useState<{ email: string; sent: boolean } | null>(null);

  const [mode, setMode] = useState<"login" | "signup">(
    location.pathname === "/register" ? "signup" : "login"
  );

  if (session && !authLoading) {
  return <Navigate to={role === "admin" ? "/admin" : "/dashboard"} replace />;
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setLoading(true);

    try {
      const credentials = { email: email.trim(), password };
      const { data, error } =
        mode === "login"
          ? await supabase.auth.signInWithPassword(credentials)
          : await supabase.auth.signUp(credentials);

      if (mode === "signup") {
        const duplicate = error?.code === "email_exists" || error?.code === "user_already_exists";
        // A masked signup response may contain no identities. It is not proof of an existing account.
        const masked = !error && !data.session && data.user?.identities?.length === 0;
        if (duplicate || masked) {
          setPassword("");
          setShowPassword(false);
          setError(duplicate
            ? "This email is already registered. Log in or reset your password."
            : "This email may already be registered. Try logging in or resetting your password.");
          return;
        }
      }

      if (mode === "login" && error?.code === "email_not_confirmed") {
        setPending({ email: credentials.email, sent: false });
      } else if (error) {
        setError(error.message);
        return;
      } else if (mode === "signup" && !data.session) {
        setPending({ email: credentials.email, sent: true });
      }
      setPassword("");
      setShowPassword(false);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    setError(null);

    if (!email.trim()) {
      setError("Enter your email first.");
      return;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });

    if (error) setError(error.message);
    else
      setError(
        "If an account exists for this email, a reset link will be sent."
      );
  }

  return (
    <div style={styles.page}>
      <header style={styles.header} className="animate-in">
        <Link to="/" className="login-logo">
          <h1 style={styles.logo}>
            <span style={styles.logoIcon}>🌱</span>
            Green Habit
          </h1>
        </Link>

        <span style={styles.tagline}>Small steps. Real change.</span>
      </header>

      <main style={styles.main} className="login-layout">
        <section className="login-intro animate-in delay-1">
          <div style={styles.visual}>
            <img
              src="/green-habit-hero.png"
              alt="Sustainable living in a green neighborhood"
              style={styles.image}
            />
          </div>

          <h2 style={styles.heading}>Good habits take practice.</h2>

          <p style={styles.description}>
            Pick up where you left off. A few minutes of learning can make a
            lasting difference.
          </p>

          <span style={styles.badge}>
            Your next small step is waiting
          </span>
        </section>

        <section style={styles.card} className="animate-in delay-2">
          <Link to="/" style={styles.backLink}>
            ← &nbsp;Back to Home
          </Link>

          {pending ? (
            <SignupVerification
              email={pending.email}
              sent={pending.sent}
              onBack={() => setPending(null)}
            />
          ) : (
            <>
              <h2 style={{ ...styles.heading, marginTop: "26px" }}>
                {mode === "login" ? "Welcome back." : "Join Green Habit."}
              </h2>

              <p style={{ ...styles.description, marginBottom: "24px" }}>
                {mode === "login"
                  ? "Log in to keep your knowledge growing."
                  : "Create an account and start growing your knowledge."}
              </p>

              <form onSubmit={handleSubmit} className="login-form">
                <div>
                  <label htmlFor="email" style={styles.label}>
                    Email
                  </label>

                  <input
                    id="email"
                    type="email"
                    autoComplete="email"
                    placeholder="jamie.lee@email.com"
                    value={email}
                    onChange={(e) => { setEmail(e.target.value); setError(null); }}
                    style={styles.input}
                    disabled={loading}
                    required
                  />
                </div>

                <div>
                  <label htmlFor="password" style={styles.label}>
                    Password
                  </label>

                  <div style={styles.passwordRow}>
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={
                        mode === "login" ? "current-password" : "new-password"
                      }
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      style={styles.passwordInput}
                      disabled={loading}
                      required
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      style={styles.textButton}
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>

                {mode === "login" && (
                  <div className="forgot-password">
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      style={styles.textButton}
                    >
                      Forgot password?
                    </button>
                  </div>
                )}

                {error && (
                  <p role="alert" className="login-error">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  className="register"
                  disabled={loading}
                  style={{
                    ...styles.primaryButton,
                    opacity: loading ? 0.7 : 1,
                  }}
                >
                  {loading
                    ? "Please wait..."
                    : mode === "login"
                      ? "Log in  →"
                      : "Create account  →"}
                </button>
              </form>

              <p style={styles.footer}>
                {mode === "login"
                  ? "New to Green Habit? "
                  : "Already have an account? "}

                <button
                  type="button"
                  style={styles.textButton}
                  disabled={loading}
                  onClick={() => {
                    setMode(mode === "login" ? "signup" : "login");
                    setError(null);
                  }}
                >
                  {mode === "login" ? "Register" : "Log in"}
                </button>
              </p>
            </>
          )}
        </section>
      </main>
    </div>
  );
}