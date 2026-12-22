import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../lib/supabase";
import SignupVerification from "../components/SignupVerification";
import ForgotPassword from "./ForgotPassword";
import "./Login.css";

const GREEN = "#3B7D4F";

function passwordRequirements(value: string) {
  return [
    { label: "At least 8 characters", met: Array.from(value).length >= 8 },
    { label: "At least one lowercase letter", met: /\p{Ll}/u.test(value) },
    { label: "At least one uppercase letter", met: /\p{Lu}/u.test(value) },
    { label: "At least one special character", met: /[\p{P}\p{S}]/u.test(value) },
  ];
}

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

export default function Login({ recovery }: { recovery?: "reset" }) {
  const { session, role, loading: authLoading, recoveryActive } = useAuth();
  const location = useLocation();

  const [updated, setUpdated] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [pending, setPending] = useState<{ email: string; sent: boolean } | null>(null);

  const [mode, setMode] = useState<"login" | "signup" | "forgot" | "reset">(
    location.pathname === "/register" ? "signup" : "login"
  );

  const resetting = recovery === "reset" || mode === "reset";
  const passwordsMatch = password.length > 0 && password === confirmPassword;
  const newPassword = resetting || mode === "signup";
  const requirements = newPassword ? passwordRequirements(password) : [];

  if (!resetting && mode !== "forgot" && session && !authLoading) {
    if (role !== "admin" && (pending || mode === "signup")) {
      return <Navigate to="/profile" replace />;
    }
    return <Navigate to={role === "admin" ? "/admin" : "/dashboard"} replace />;
  }

  function clearPasswords() {
    setPassword("");
    setConfirmPassword("");
    setShowPassword(false);
    setShowConfirmation(false);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    if (newPassword) {
      if (!requirements.every(rule => rule.met)) {
        setError("Your password does not meet the requirements.");
        return;
      }
      if (!passwordsMatch) {
        setError("Passwords do not match.");
        return;
      }
    }
    setLoading(true);

    try {
      if (resetting) {
        if (!session || !recoveryActive) return;
        const { error } = await supabase.auth.updateUser({ password });
        if (error) {
          setError(error.message);
          return;
        }
        clearPasswords();
        setUpdated(true);
        return;
      }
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
          clearPasswords();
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
      clearPasswords();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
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
          <Link to="/" className="auth-text-action auth-back-home">
            ← &nbsp;Back to Home
          </Link>

          {mode === "forgot" ? (
            <ForgotPassword
              email={email}
              onEmailChange={setEmail}
              onBack={recovery ? undefined : () => setMode("login")}
              onRecovered={() => {
                clearPasswords();
                setError(null);
                setMode("reset");
              }}
            />
          ) : updated ? (
            <div className="recovery-panel">
              <h2>Password updated</h2>
              <p role="status">Your new password is ready to use.</p>
              <Link to={role === "admin" ? "/admin" : "/dashboard"}>Continue</Link>
            </div>
          ) : resetting && !recoveryActive ? (
            <div className="recovery-panel">
              {authLoading ? <p role="status">Checking your reset link…</p> : (
                <>
                  <h2>Password reset unavailable</h2>
                  <p role="alert">Your password reset session is invalid or has expired.</p>
                  <button type="button" onClick={() => setMode("forgot")}>Request a new code</button>
                </>
              )}
            </div>
          ) : pending ? (
            <SignupVerification
              email={pending.email}
              sent={pending.sent}
              onBack={() => setPending(null)}
            />
          ) : (
            <>
              <h2 style={{ ...styles.heading, marginTop: "26px" }}>
                {resetting ? "Reset password" : mode === "login" ? "Welcome back." : "Join Green Habit."}
              </h2>

              <p style={{ ...styles.description, marginBottom: "24px" }}>
                {resetting ? "Choose a new password for your account." : mode === "login"
                  ? "Log in to keep your knowledge growing."
                  : "Create an account and start growing your knowledge."}
              </p>

              <form onSubmit={handleSubmit} className="login-form">
                {!resetting && (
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
                )}

                <div>
                  <label htmlFor="password" style={styles.label}>
                    {resetting ? "New password" : "Password"}
                  </label>

                  <div style={styles.passwordRow}>
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={
                        newPassword ? "new-password" : "current-password"
                      }
                      placeholder="Enter your password"
                      value={password}
                      aria-describedby={newPassword ? "password-hint" : undefined}
                      onChange={(e) => { setPassword(e.target.value); setError(null); }}
                      style={styles.passwordInput}
                      disabled={loading}
                      required
                    />

                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="auth-text-action"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                  {newPassword && (
                    <ul id="password-hint" className="password-rules" aria-label="Password requirements" aria-live="polite">
                      {requirements.map(({ label, met }) => (
                        <li key={label} className={met ? "met" : undefined}>
                          <span className="password-check" aria-hidden="true">{met && "\u2713"}</span>
                          {label}
                          <span className="password-rule-status">{met ? "Met" : "Not met"}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {newPassword && (
                  <div>
                    <label htmlFor="confirm-password" style={styles.label}>Confirm password</label>
                    <div style={styles.passwordRow}>
                      <input
                        id="confirm-password"
                        aria-describedby="password-match-hint"
                        type={showConfirmation ? "text" : "password"}
                        autoComplete="new-password"
                        placeholder="Re-enter your password"
                        value={confirmPassword}
                        onChange={(e) => { setConfirmPassword(e.target.value); setError(null); }}
                        style={styles.passwordInput}
                        disabled={loading}
                        required
                      />
                      <button
                        type="button"
                        aria-label={showConfirmation ? "Hide confirmation password" : "Show confirmation password"}
                        onClick={() => setShowConfirmation(!showConfirmation)}
                        className="auth-text-action"
                      >
                        {showConfirmation ? "Hide" : "Show"}
                      </button>
                    </div>
                    <div id="password-match-hint" className="password-rules" role="status">
                      <div className={passwordsMatch ? "password-match met" : "password-match"}>
                        <span className="password-check" aria-hidden="true">{passwordsMatch && "\u2713"}</span>
                        {passwordsMatch ? "Passwords match" : confirmPassword ? "Passwords do not match yet" : "Passwords must match"}
                      </div>
                    </div>
                  </div>
                )}

                {!newPassword && (
                  <div className="forgot-password">
                    <button
                      type="button"
                      className="auth-text-action"
                      disabled={loading}
                      onClick={() => {
                        clearPasswords();
                        setError(null);
                        setMode("forgot");
                      }}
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
                    : resetting ? "Update password" : mode === "login"
                      ? "Log in  →"
                      : "Create account  →"}
                </button>
              </form>

              {!resetting && (
                <button
                  type="button"
                  className="login-switch"
                  style={styles.footer}
                  disabled={loading}
                  onClick={() => {
                    clearPasswords();
                    setMode(mode === "login" ? "signup" : "login");
                    setError(null);
                  }}
                >
                  <span>{mode === "login" ? "New to Green Habit?" : "Already have an account?"}</span>{" "}
                  <strong>{mode === "login" ? "Register" : "Log in"}</strong>
                </button>
              )}
            </>
          )}
        </section>
      </main>
    </div>
  );
}