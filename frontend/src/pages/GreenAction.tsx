
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  getGreenActionsPageData,
  markGreenActionComplete,
  submitGreenActionSuggestion,
  type GreenAction,
  type GreenActionSuggestion,
} from "../services/greenActionService";
import "./GreenActions.css";

function getActionIcon(icon: string): string {
  const icons: Record<string, string> = {
    recycle: "♻️",
    zap: "⚡",
    bike: "🚲",
    "shopping-bag": "🛍️",
    leaf: "🌱",
  };

  return icons[icon] ?? "🌱";
}

export default function GreenActions() {
  const navigate = useNavigate();

  const [actions, setActions] = useState<GreenAction[]>([]);
  const [suggestions, setSuggestions] = useState<GreenActionSuggestion[]>([]);
  const [previouslyCompletedCount, setPreviouslyCompletedCount] = useState(0);

  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const [isSuggestOpen, setIsSuggestOpen] = useState(false);
  const [isSuggestionsOpen, setIsSuggestionsOpen] = useState(false);

  const [title, setTitle] = useState("");
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    async function loadData() {
      try {
        const data = await getGreenActionsPageData();

        setActions(data.actions);
        setSuggestions(data.suggestions);
        setPreviouslyCompletedCount(data.previouslyCompletedCount);
      } catch (error) {
        setPageError(
          error instanceof Error
            ? error.message
            : "Failed to load green actions.",
        );
      } finally {
        setIsLoading(false);
      }
    }

    loadData();
  }, []);

  async function markComplete(id: number) {
    try {
      setPageError("");

      const updatedActions = await markGreenActionComplete(id);

      setActions(updatedActions);
      setPreviouslyCompletedCount((count) => count + 1);
    } catch (error) {
      setPageError(
        error instanceof Error
          ? error.message
          : "Failed to complete action.",
      );
    }
  }

  async function submitSuggestion(
    event: React.FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    if (!title.trim() || !reason.trim()) {
      setFormError("Please fill in both fields.");
      return;
    }

    try {
      setFormError("");

      const newSuggestion = await submitGreenActionSuggestion(
        title,
        reason,
      );

      setSuggestions((current) => [newSuggestion, ...current]);

      setTitle("");
      setReason("");
      setIsSuggestOpen(false);
      setIsSuggestionsOpen(true);
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : "Failed to submit suggestion.",
      );
    }
  }

  if (isLoading) {
    return (
      <div className="ga-page">
        <main className="ga-main">
          <div className="ga-content">
            <p>Loading green actions...</p>
          </div>
        </main>
      </div>
    );
  }

  if (pageError && actions.length === 0) {
    return (
      <div className="ga-page">
        <main className="ga-main">
          <div className="ga-content">
            <p className="ga-form-error">{pageError}</p>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="ga-page">
      <main className="ga-main">
        <section className="ga-content">
          <div className="ga-heading">
            <span className="ga-heading-kicker">LIVE GREENER</span>
            <h1>Small actions. Real-world change.</h1>
            <p>
              Turn what you learn into something you do. Choose a little
              green step for today.
            </p>
          </div>

          {pageError && <p className="ga-form-error">{pageError}</p>}

          <div className="ga-summary-row">
            <span className="ga-completed-pill">
              {previouslyCompletedCount} completions
            </span>
            <span className="ga-summary-hint">
              Done it in real life? Mark it complete to earn points.
            </span>
          </div>

          {actions.length === 0 ? (
            <div className="ga-empty-actions">
              <span>🌱</span>
              <h2>No actions available right now</h2>
              <p>Check back later for new ways to make a difference.</p>
            </div>
          ) : (
            <div className="ga-actions-grid">
              {actions.map((action) => (
                <article
                  className={`ga-action-card ${
                    action.completed ? "is-completed" : ""
                  }`}
                  key={action.id}
                >
                  <div className="ga-action-card-top">
                    <span
                      className={`ga-action-icon ${action.tone}`}
                      aria-hidden="true"
                    >
                      {getActionIcon(action.icon)}
                    </span>

                    <span className={`ga-points-pill ${action.tone}`}>
                      +{action.points} points
                    </span>
                  </div>

                  <h2>{action.title}</h2>

                  <p className="ga-action-description">
                    {action.description}
                  </p>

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
            </div>
          )}

          <section className="ga-encouragement-banner">
            <span className="ga-encouragement-icon" aria-hidden="true">
              🌱
            </span>

            <div className="ga-encouragement-copy">
              <h2>Progress, not perfection.</h2>
              <p>
                Small steps today. A greener tomorrow.
              </p>
            </div>

            <button
              type="button"
              className="ga-encouragement-link"
              onClick={() => navigate("/learn")}
            >
              Explore related lessons <span>→</span>
            </button>
          </section>

          <section className="ga-suggest-panel">
            <div className="ga-suggest-copy">
              <span className="ga-suggest-icon">✳</span>
              <div>
                <h2>Have a green idea of your own?</h2>
                <p>
                  Suggest a practical action that other learners could try.
                  Our team will review it before it appears in the action list.
                </p>
              </div>
            </div>

            <div className="ga-suggest-buttons">
              <button
                className="ga-secondary-button"
                type="button"
                onClick={() => setIsSuggestionsOpen((open) => !open)}
              >
                My suggestions ({suggestions.length})
              </button>

              <button
                className="ga-primary-button"
                type="button"
                onClick={() => setIsSuggestOpen(true)}
              >
                + Suggest an action
              </button>
            </div>
          </section>

          {isSuggestionsOpen && (
            <section className="ga-my-suggestions">
              <div className="ga-suggestions-heading">
                <h2>My suggestions</h2>
                <button
                  type="button"
                  onClick={() => setIsSuggestionsOpen(false)}
                  aria-label="Close my suggestions"
                >
                  ×
                </button>
              </div>

              {suggestions.length === 0 ? (
                <p className="ga-empty-state">
                  You haven't suggested an action yet. Have an idea? Send it
                  for review.
                </p>
              ) : (
                <div className="ga-suggestion-list">
                  {suggestions.map((suggestion) => (
                    <article
                      className="ga-suggestion-item"
                      key={suggestion.id}
                    >
                      <div>
                        <h3>{suggestion.title}</h3>
                        <p>{suggestion.reason}</p>
                      </div>

                      <span
                        className={`ga-status ${
                          suggestion.status === "Approved"
                            ? "approved"
                            : suggestion.status === "Declined"
                              ? "declined"
                              : ""
                        }`}
                      >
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
        <div
          className="ga-modal-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setIsSuggestOpen(false);
            }
          }}
        >
          <section
            className="ga-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ga-modal-title"
          >
            <div className="ga-modal-heading">
              <div>
                <span className="ga-modal-kicker">COMMUNITY IDEAS</span>
                <h2 id="ga-modal-title">Suggest a green action</h2>
                <p>
                  Share a small, realistic action that could help people
                  live more sustainably.
                </p>
              </div>

              <button
                type="button"
                className="ga-modal-close"
                onClick={() => setIsSuggestOpen(false)}
                aria-label="Close form"
              >
                ×
              </button>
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

              <label htmlFor="ga-suggestion-reason">
                How does it help?
              </label>
              <textarea
                id="ga-suggestion-reason"
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="Describe what someone would do and why it helps the environment..."
                rows={4}
                maxLength={500}
                required
              />

              {formError && (
                <p className="ga-form-error">{formError}</p>
              )}

              <p className="ga-review-note">
                Suggestions are reviewed by the Green Habit team. Submitting
                one does not automatically add it to the official action list
                or award points.
              </p>

              <div className="ga-modal-actions">
                <button
                  type="button"
                  className="ga-secondary-button"
                  onClick={() => setIsSuggestOpen(false)}
                >
                  Cancel
                </button>

                <button type="submit" className="ga-primary-button">
                  Submit suggestion
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
