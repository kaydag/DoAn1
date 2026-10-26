
import "./Dashboard.css";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";


const dashboard = {
  name: "Jamie",
  level: 4,
  points: 1240,
  streak: 5,
  completedLessons: 12,
  totalLessons: 24,
  currentLesson: {
    topic: "Recycling",
    title: "Sort it right.",
    description:
      "Learn what belongs in each bin — and why a quick rinse matters.",
    lessonNumber: 3,
    totalInTopic: 4,
    duration: "6 min",
  },
};

const activities = [
  {
    icon: "🌱",
    title: 'Completed "Switch to smarter lighting"',
    detail: "Today · Energy lesson",
    points: "+40",
  },
  {
    icon: "♻️",
    title: "Used a reusable shopping bag",
    detail: "Yesterday · Green action",
    points: "+20",
  },
  {
    icon: "💧",
    title: 'Passed the "Save every drop" quiz',
    detail: "Monday · 3 of 3 correct",
    points: "+60",
  },
];

export default function Dashboard() {
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const navigate = useNavigate();

  async function handleLogout() {
    setLoggingOut(true);

    const { error } = await supabase.auth.signOut();

    setLoggingOut(false);

    if (error) {
      alert("Couldn't log out. Please try again.");
      console.error(error.message);
      return;
    }

    setShowLogoutConfirm(false);
    navigate("/login", { replace: true });
  }
  const progress =
    (dashboard.completedLessons / dashboard.totalLessons) * 100;

  return (
    <div className="dashboard">
      <aside className="dashboard-sidebar">
        <a className="dashboard-brand" href="/">
          <span className="brand-icon">🌱</span>
          <span>Green Habit</span>
        </a>

        <nav className="sidebar-nav" aria-label="Main navigation">
          <a className="nav-item active" href="/dashboard">
            <span>⌂</span> Home
          </a>
          <a className="nav-item" href="/learn">
            <span>▤</span> Learn
          </a>
          <a className="nav-item" href="/green-actions">
            <span>♧</span> Green Actions
          </a>
          <a className="nav-item" href="/quiz">
            <span>◎</span> Quiz
          </a>
          <a className="nav-item" href="/news">
            <span>▧</span> News
          </a>
          <a className="nav-item" href="/leaderboard">
            <span>♜</span> Leaderboard
          </a>
          <a className="nav-item" href="/profile">
            <span>♙</span> Profile
          </a>
        </nav>

        <div className="sidebar-note">
          <span className="note-sun">☀</span>
          <strong>A little every day.</strong>
          <p>Small steps today. A greener tomorrow.</p>
          <span className="note-decoration">✿</span>
        </div>

        <div className="sidebar-bottom">
          <a className="nav-item" href="/settings">
            <span>⚙</span> Settings
          </a>
          <button
            type="button"
            className="nav-item"
            onClick={() => setShowLogoutConfirm(true)}
          >
            <span>↪</span> Log out
          </button>

          <div className="sidebar-user">
            <span className="avatar">JL</span>
            <div>
              <strong>Jamie Lee</strong>
              <span>Level 4 · Habit builder</span>
            </div>
          </div>
        </div>
      </aside>

      <div className="dashboard-main">
        <header className="dashboard-topbar">
          <div className="breadcrumb">
            <span>My little corner</span>
            <span>›</span>
            <strong>Home</strong>
          </div>

          <div className="topbar-stats">
            <span className="level-pill">Level {dashboard.level}</span>
            <span className="points-pill">✧ {dashboard.points.toLocaleString()} pts</span>
            <span className="avatar top-avatar">JL</span>
          </div>
        </header>

        <main className="dashboard-content">
          <section className="welcome-row">
            <div>
              <p className="handwritten-label">YOUR LITTLE GREEN JOURNEY</p>
              <h1>Hey, {dashboard.name}! <span>☀</span></h1>
              <p className="welcome-subtitle">
                Ready to grow a little more today?
              </p>
            </div>

            <div className="streak-sticker">
              <span>🔥</span>
              <div>
                <strong>{dashboard.streak} days</strong>
                <small>on a little roll!</small>
              </div>
            </div>
          </section>

          <section className="stats-grid" aria-label="Your progress">
            <article className="stat-card stat-level">
              <span className="stat-doodle">✿</span>
              <p>Your level</p>
              <h2>Level {dashboard.level}</h2>
              <div className="mini-progress">
                <span />
              </div>
              <small>240 pts to Level 5</small>
            </article>

            <article className="stat-card stat-points">
              <span className="stat-doodle">✧</span>
              <p>Good things earned</p>
              <h2>{dashboard.points.toLocaleString()}</h2>
              <small>+120 points this week</small>
            </article>

            <article className="stat-card stat-lessons">
              <span className="stat-doodle">📚</span>
              <p>Knowledge growing</p>
              <h2>{Math.round(progress)}%</h2>
              <small>
                {dashboard.completedLessons} of {dashboard.totalLessons} lessons
              </small>
            </article>
          </section>

          <section className="dashboard-feature-grid">
            <article className="lesson-card">
              <div className="lesson-copy">
                <span className="section-kicker">YOUR NEXT LITTLE ADVENTURE</span>
                <h2>{dashboard.currentLesson.title}</h2>
                <p>{dashboard.currentLesson.description}</p>

                <div className="lesson-meta">
                  <span>{dashboard.currentLesson.topic}</span>
                  <span>·</span>
                  <span>
                    Lesson {dashboard.currentLesson.lessonNumber} of{" "}
                    {dashboard.currentLesson.totalInTopic}
                  </span>
                  <span>·</span>
                  <span>{dashboard.currentLesson.duration}</span>
                </div>

                <a className="primary-action" href="/learn">
                  Let's learn <span>→</span>
                </a>
              </div>

              <div className="lesson-art">
                <img
                  src="/green-habit-hero.png"
                  alt="A green neighborhood and sustainable living"
                />
                <span className="art-sparkle sparkle-one">✳</span>
                <span className="art-sparkle sparkle-two">✦</span>
              </div>

              <span className="card-leaf">✿</span>
            </article>

            <article className="daily-action-card">
              <span className="action-illustration">♧</span>
              <p className="section-kicker">A TINY CHALLENGE</p>
              <h2>Bring your own bottle!</h2>
              <p>
                Take a reusable bottle on your next outing. One less
                single-use bottle is a little win.
              </p>
              <span className="action-reward">✧ +30 points</span>
              <a className="secondary-action" href="/green-actions">
                See today's action →
              </a>
              <span className="action-decoration">✿</span>
            </article>
          </section>

          <section className="bottom-grid">
            <article className="rhythm-card">
              <div className="section-heading">
                <h2>Your week, so far</h2>
                <span>☀</span>
              </div>
              <p className="muted-text">
                3 of 5 learning days. You're doing great.
              </p>

              <div className="week-days">
                {[
                  { day: "M", done: true },
                  { day: "T", done: true },
                  { day: "W", done: true },
                  { day: "T", done: false },
                  { day: "F", done: false },
                ].map((item, index) => (
                  <div className="week-day" key={`${item.day}-${index}`}>
                    <span className={item.done ? "day-circle done" : "day-circle"}>
                      {item.done ? "✓" : item.day}
                    </span>
                    <small>{["Mon", "Tue", "Wed", "Thu", "Fri"][index]}</small>
                  </div>
                ))}
              </div>

              <div className="week-progress">
                <span />
              </div>
              <p className="encouragement">
                Three little steps already taken. Keep going! 🌿
              </p>
            </article>

            <article className="activity-card">
              <div className="section-heading">
                <h2>Little wins</h2>
                <a href="/profile">See all →</a>
              </div>

              <div className="activity-list">
                {activities.map((activity) => (
                  <div className="activity-item" key={activity.title}>
                    <span className="activity-icon">{activity.icon}</span>
                    <div className="activity-copy">
                      <strong>{activity.title}</strong>
                      <small>{activity.detail}</small>
                    </div>
                    <span className="activity-points">{activity.points}</span>
                  </div>
                ))}
              </div>
            </article>
          </section>

          <footer className="dashboard-footer">
            Made for little steps and a lighter footprint <span>♥</span>
          </footer>
        </main>
      </div>

      {showLogoutConfirm && (
        <div className="logout-overlay">
          <div
            className="logout-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
          >
            <div className="logout-icon">🌱</div>

            <h2 id="logout-title">Leaving so soon?</h2>

            <p>
              Are you sure you want to log out of Green Habit?
              Your little green journey will be here when you return.
            </p>

            <div className="logout-actions">
              <button
                type="button"
                className="logout-cancel"
                onClick={() => setShowLogoutConfirm(false)}
                disabled={loggingOut}
              >
                Stay here
              </button>

              <button
                type="button"
                className="logout-confirm"
                onClick={handleLogout}
                disabled={loggingOut}
              >
                {loggingOut ? "Logging out..." : "Yes, log out"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
