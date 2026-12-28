
import { useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { supabase } from "../lib/supabase";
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
};

export default function Login({ recovery }: { recovery?: "reset" }) {
  const { session, role, recoveryActive, loading: authLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [verificationStep, setVerificationStep] = useState(false);

  const [confirmPassword, setConfirmPassword] = useState("");
  const [updated, setUpdated] = useState(false);

  const [mode, setMode] = useState<"login" | "signup" | "forgot" | "reset">(
    recovery || location.pathname === "/reset-password" ? "reset" :
      location.pathname === "/register" ? "signup" : "login"
  );

  if (session && !authLoading && mode !== "forgot" && mode !== "reset") {
    if (recoveryActive) return <Navigate to="/reset-password" replace />;
    return (
      <Navigate
        to={role === "admin" ? "/admin" : "/dashboard"}
        replace
      />
    );
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (loading) return;
    setError(null);
    setSuccess(null);

    const cleanEmail = email.trim();
    const cleanName = displayName.trim();

    if (mode === "signup") {
      if (cleanName.length < 2 || cleanName.length > 40) {
        setError("Display name must be between 2 and 40 characters.");
        return;
      }

      if (password.length < 6) {
        setError("Password must contain at least 6 characters.");
        return;
      }
    }

    setLoading(true);

    try {
      if (mode === "signup") {
        const { data, error } = await supabase.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            data: {
              display_name: cleanName,
            },
          },
        });

        if (error) {
          setError(error.message);
        } else if (data.user) {
          setVerificationStep(true);
          setOtp("");
          setSuccess(
            "We've sent a six-digit verification code to your email. Enter it below to activate your account."
          );
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        });

        if (error) setError(error.message);
      }
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerify(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!/^\d{6}$/.test(otp)) {
      setError("Please enter the six-digit code from your email.");
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: otp,
        type: "signup",
      });

      if (error) {
        setError(error.message);
      } else {
        navigate("/dashboard", { replace: true });
      }
    } catch {
      setError("Verification failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleResendCode() {
    setError(null);
    setSuccess(null);
    setLoading(true);

    try {
      const { error } = await supabase.auth.resend({
        type: "signup",
        email: email.trim(),
      });

      if (error) {
        setError(error.message);
      } else {
        setSuccess("A new verification code has been sent to your email.");
      }
    } catch {
      setError("Could not resend the code. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  function handleForgotPassword() {
    setPassword("");
    setShowPassword(false);
    setError(null);
    setSuccess(null);
    setMode("forgot");
  }

  async function updatePassword(event: FormEvent) {
    event.preventDefault();
    if (loading || !session || !recoveryActive || updated) return;
    if (passwordRequirements(password).some(rule => !rule.met)) {
      setError("Please meet all password requirements.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setError(null);
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setError(error.message);
        return;
      }
      setPassword("");
      setConfirmPassword("");
      setUpdated(true);
    } catch {
      setError("Could not update your password. Please try again.");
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
              onBack={() => setMode("login")}
              onRecovered={() => setMode("reset")}
            />
          ) : mode === "reset" ? (
            <div className="recovery-panel">
              {updated ? (
                <>
                  <h2 role="status">Password updated</h2>
                  <Link className="register" to="/login" replace>Continue</Link>
                </>
              ) : authLoading || loading ? (
                <p role="status">{loading ? "Updating password…" : "Checking your session…"}</p>
              ) : !session || !recoveryActive ? (
                <>
                  <p role="alert">This reset link is invalid or expired.</p>
                  <button type="button" onClick={handleForgotPassword}>Request a new code</button>
                </>
              ) : (
                <>
                  <h2>Choose a new password</h2>
                  <form className="login-form" onSubmit={updatePassword}>
                    <label>
                      New password
                      <input type="password" autoComplete="new-password" required
                        value={password} onChange={e => { setPassword(e.target.value); setError(null); }} />
                    </label>
                    <ul className="password-rules">
                      {passwordRequirements(password).map(rule => (
                        <li key={rule.label} className={rule.met ? "met" : ""}>
                          <span className="password-check">{rule.met ? "✓" : "○"}</span>
                          {rule.label}
                        </li>
                      ))}
                    </ul>
                    <label>
                      Confirm password
                      <input type="password" autoComplete="new-password" required
                        value={confirmPassword} onChange={e => { setConfirmPassword(e.target.value); setError(null); }} />
                    </label>
                    {error && <p role="alert" className="login-error">{error}</p>}
                    <button type="submit" className="register">Update password</button>
                  </form>
                </>
              )}
            </div>
          ) : verificationStep ? (
            <>
              <h2 style={{ ...styles.heading, marginTop: "26px" }}>
                Check your email.
              </h2>

              <p style={styles.description}>
                We've sent a six-digit verification code to:
                <br />
                <strong style={{ color: "#263E30" }}>{email}</strong>
              </p>

              <form onSubmit={handleVerify} className="login-form">
                <div>
                  <label htmlFor="otp" style={styles.label}>
                    Verification code
                  </label>

                  <input
                    id="otp"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    placeholder="Enter 6-digit code"
                    value={otp}
                    onChange={(e) =>
                      setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                    }
                    maxLength={6}
                    style={{
                      ...styles.input,
                      textAlign: "center",
                      letterSpacing: "8px",
                      fontSize: "22px",
                    }}
                    required
                  />
                </div>

                {error && (
                  <p role="alert" className="login-error">
                    {error}
                  </p>
                )}

                {success && (
                  <p role="status" style={{ color: GREEN, fontSize: "13px" }}>
                    {success}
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
                  {loading ? "Verifying..." : "Verify email →"}
                </button>
              </form>

              <p style={styles.footer}>
                Didn't receive the code?{" "}
                <button
                  type="button"
                  style={styles.textButton}
                  onClick={handleResendCode}
                  disabled={loading}
                >
                  Resend code
                </button>
              </p>

              <p style={{ textAlign: "center", marginTop: "14px" }}>
                <button
                  type="button"
                  style={styles.textButton}
                  onClick={() => {
                    setVerificationStep(false);
                    setOtp("");
                    setError(null);
                    setSuccess(null);
                  }}
                >
                  Back to registration
                </button>
              </p>
            </>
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
                {mode === "signup" && (
                  <div>
                    <label htmlFor="displayName" style={styles.label}>
                      Display name
                    </label>

                    <input
                      id="displayName"
                      type="text"
                      autoComplete="nickname"
                      placeholder="How should we call you?"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      style={styles.input}
                      minLength={2}
                      maxLength={40}
                      required
                    />
                  </div>
                )}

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
                    onChange={(e) => setEmail(e.target.value)}
                    style={styles.input}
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

                {success && (
                  <p role="status" style={{ color: GREEN, fontSize: "13px" }}>
                    {success}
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
                      ? "Log in →"
                      : "Create account →"}
                </button>
              </form>

              <p style={styles.footer}>
                {mode === "login"
                  ? "New to Green Habit? "
                  : "Already have an account? "}

                <button
                  type="button"
                  style={styles.textButton}
                  onClick={() => {
                    setMode(mode === "login" ? "signup" : "login");
                    setError(null);
                    setSuccess(null);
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
