import { useState } from "react";
import { useNavigate } from "react-router-dom";
import "./GreenActions.css";

type Action = {
  id: number;
  title: string;
  description: string;
  points: number;
  icon: string;
  tone: "blue" | "orange" | "green";
  completed: boolean;
};

type Suggestion = {
  id: number;
  title: string;
  reason: string;
  status: "Pending review" | "Approved" | "Declined";
};

const initialActions: Action[] = [
  {
    id: 1,
    title: "Bring a reusable bottle",
    description: "Refill before you leave and skip one single-use bottle.",
    points: 30,
    icon: "♧",
    tone: "blue",
    completed: false,
  },
  {
    id: 2,
    title: "Pack a reusable bag",
    description: "Keep a tote by the door for your next shopping trip.",
    points: 20,
    icon: "▱",
    tone: "orange",
    completed: false,
  },
  {
    id: 3,
    title: "Recycle with care",
    description: "Empty, rinse, and sort your household recyclables.",
    points: 25,
    icon: "♻",
    tone: "green",
    completed: false,
  },
  {
    id: 4,
    title: "Take public transport",
    description: "Swap one car journey for a bus, tram, or train ride.",
    points: 40,
    icon: "▤",
    tone: "blue",
    completed: false,
  },
  {
    id: 5,
    title: "Reduce food waste",
    description: "Use what’s in your fridge and save leftovers for later.",
    points: 35,
    icon: "♧",
    tone: "orange",
    completed: false,
  },
];

const initialSuggestions: Suggestion[] = [];

export default function GreenActions() {
  const navigate = useNavigate();
  const [actions, setActions] = useState(initialActions);
  const [suggestions, setSuggestions] = useState(initialSuggestions);
  const [isSuggestOpen, setIsSuggestOpen] = useState(false);
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState("");

  const completedCount = 18 + actions.filter((action) => action.completed).length;

  function markComplete(id: number) {
    setActions((current) =>
      current.map((action) =>
        action.id === id ? { ...action, completed: true } : action,
      ),
    );
  }

  function submitSuggestion(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!title.trim() || !reason.trim()) {
      setFormError("Please fill in both fields.");
      return;
    }

    setSuggestions((current) => [
      {
        id: Date.now(),
        title: title.trim(),
        reason: reason.trim(),
        status: "Pending review",
      },
      ...current,
    ]);
    setTitle("");
    setReason("");
    setFormError("");
    setIsSuggestOpen(false);
    setIsSuggestionsOpen(true);
  }

  return (
    <div className="ga-page">
      <aside className="ga-sidebar">
        <a className="ga-brand" href="/">
          <span className="ga-brand-mark">♧</span>
          <span>Green Habit</span>
        </a>

        <nav className="ga-nav" aria-label="Main navigation">
          <a href="/"><span>⌂</span>Home</a>
          <a href="/learn"><span>◫</span>Learn</a>
          <a className="active" href="/green-actions"><span>♧</span>Green Actions</a>
          <a href="/quiz"><span>ⓘ</span>Quiz</a>
          <a href="/news"><span>▤</span>News</a>
          <a href="/leaderboard"><span>♜</span>Leaderboard</a>
          <a href="/profile"><span>♙</span>Profile</a>
        </nav>

        <div className="ga-sidebar-note">
          <span className="ga-sun">☼</span>
          <strong>A little, every day.</strong>
          <p>Small steps today. A greener tomorrow.</p>
        </div>

        <div className="ga-sidebar-bottom">
          <a href="/settings"><span>⚙</span>Settings</a>
          <a href="/login"><span>⇥</span>Log out</a>
          <div className="ga-user">
            <span className="ga-avatar">JL</span>
            <div><strong>Jamie Lee</strong><small>Level 4 · Habit builder</small></div>
          </div>
        </div>
      </aside>

      <main className="ga-main">
        <header className="ga-topbar">
          <div className="ga-breadcrumb">
                <a href="/" className="ga-breadcrumb-home">Home</a>
                <span>›</span>
                <strong>Green Actions</strong>
          </div>
          <div className="ga-user-stats">
            <span className="ga-level">Level 4</span>
            <span className="ga-points">✧ &nbsp;1,240 pts</span>
            <span className="ga-avatar">JL</span>
          </div>
        </header>

        <section className="ga-content">
          <div className="ga-heading">
            <h1>Small actions. Real-world change.</h1>
            <p>Turn what you learn into something you do. Choose a little green step for today.</p>
          </div>

          <div className="ga-summary-row">
            <span className="ga-completed-pill">{completedCount} actions completed</span>
            <span className="ga-summary-hint">Done it in real life? Mark it complete to earn points.</span>
          </div>

          <div className="ga-actions-grid">
            {actions.map((action) => (
              <article className={`ga-action-card ${action.completed ? "is-completed" : ""}`} key={action.id}>
                <div className="ga-action-card-top">
                  <span className="ga-action-icon" aria-hidden="true">{action.icon}</span>
                  <span className={`ga-points-pill ${action.tone}`}>+{action.points} points</span>
                </div>
                <h2>{action.title}</h2>
                <p className="ga-action-description">{action.description}</p>
                <button
                  type="button"
                  className="ga-details-link"
                  onClick={() => navigate(`/green-actions/${action.id}`)}
                >
                  View action details <span aria-hidden="true">→</span>
                </button>
                <button
                  type="button"
                  className="ga-complete-button"
                  disabled={action.completed}
                  onClick={() => markComplete(action.id)}
                >
                  {action.completed ? "Completed ✓" : "Mark complete"}
                </button>
              </article>
            ))}

            <article className="ga-encouragement-card">
              <span className="ga-encouragement-icon">♧</span>
              <h2>Progress, not perfection.</h2>
              <p>Pick an action that works for your day. Repeating a small change is how a habit takes root.</p>
              <a href="/learn">Explore the lessons behind the actions →</a>
            </article>
          </div>

          <section className="ga-suggest-panel">
            <div className="ga-suggest-copy">
              <span className="ga-suggest-icon">✳</span>
              <div>
                <h2>Have a green idea of your own?</h2>
                <p>Suggest a practical action that other learners could try. Our team will review it before it appears in the action list.</p>
              </div>
            </div>
            <div className="ga-suggest-buttons">
              <button className="ga-secondary-button" type="button" onClick={() => setIsSuggestionsOpen((open) => !open)}>
                My suggestions ({suggestions.length})
              </button>
              <button className="ga-primary-button" type="button" onClick={() => setIsSuggestOpen(true)}>
                + Suggest an action
              </button>
            </div>
          </section>

          {isSuggestionsOpen && (
            <section className="ga-my-suggestions">
              <div className="ga-suggestions-heading">
                <h2>My suggestions</h2>
                <button type="button" onClick={() => setIsSuggestionsOpen(false)} aria-label="Close my suggestions">×</button>
              </div>
              {suggestions.length === 0 ? (
                <p className="ga-empty-state">You haven't suggested an action yet. Have an idea? Send it for review.</p>
              ) : (
                <div className="ga-suggestion-list">
                  {suggestions.map((suggestion) => (
                    <article className="ga-suggestion-item" key={suggestion.id}>
                      <div>
                        <h3>{suggestion.title}</h3>
                        <p>{suggestion.reason}</p>
                      </div>
                      <span className={`ga-status ${suggestion.status === "Approved" ? "approved" : suggestion.status === "Declined" ? "declined" : ""}`}>
                        {suggestion.status}
                      </span>
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}
        </section>
      </main>

      {isSuggestOpen && (
        <div className="ga-modal-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setIsSuggestOpen(false);
        }}>
          <section className="ga-modal" role="dialog" aria-modal="true" aria-labelledby="ga-modal-title">
            <div className="ga-modal-heading">
              <div>
                <span className="ga-modal-kicker">COMMUNITY IDEAS</span>
                <h2 id="ga-modal-title">Suggest a green action</h2>
                <p>Share a small, realistic action that could help people live more sustainably.</p>
              </div>
              <button type="button" className="ga-modal-close" onClick={() => setIsSuggestOpen(false)} aria-label="Close form">×</button>
            </div>
            <form onSubmit={submitSuggestion}>
              <label htmlFor="ga-suggestion-title">Action name</label>
              <input
                id="ga-suggestion-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. Unplug chargers when not in use"
                maxLength={90}
                required
              />
              <label htmlFor="ga-suggestion-reason">How does it help?</label>
              <textarea
                id="ga-suggestion-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Describe what someone would do and why it helps the environment..."
                rows={4}
                maxLength={500}
                required
              />
              {formError && <p className="ga-form-error">{formError}</p>}
              <p className="ga-review-note">Suggestions are reviewed by the Green Habit team. Submitting one does not automatically add it to the official action list or award points.</p>
              <div className="ga-modal-actions">
                <button type="button" className="ga-secondary-button" onClick={() => setIsSuggestOpen(false)}>Cancel</button>
                <button type="submit" className="ga-primary-button">Submit suggestion</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
