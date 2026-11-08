import "./Learn.css";

const user = {
  level: 4,
  points: 1240,
  completedLessons: 12,
  totalLessons: 24,
  name: "Jamie Lee",
};

const topics = [
  { id: "recycling", title: "Recycling", completed: 2, description: "Less waste. More second chances.", next: "Sort it right", tone: "sage", icon: "♻", featured: true, image: "public/green-habit-hero.png" },
  { id: "energy", title: "Energy", completed: 3, description: "A smarter, lighter-powered home.", next: "Make clean energy count", tone: "yellow", icon: "ϟ", image: "public/green-habit-hero.png" },
  { id: "water", title: "Water", completed: 2, description: "Make every drop go further.", next: "Water-wise everyday routines", tone: "blue", icon: "♧", image: "public/green-habit-hero.png" },
  { id: "transportation", title: "Transportation", completed: 1, description: "Find a greener way to get there.", next: "Choose public transport", tone: "blue", icon: "♧", image: "public/green-habit-hero.png" },
  { id: "food", title: "Food", completed: 3, description: "Eat well. Waste a little less.", next: "Love your leftovers", tone: "peach", icon: "♧", image: "public/green-habit-hero.png" },
  { id: "shopping", title: "Shopping", completed: 1, description: "Buy less. Choose thoughtfully.", next: "Second-hand first", tone: "peach", icon: "▢" , image: "public/green-habit-hero.png"},
];

export default function Learn() {
  const progress = Math.round((user.completedLessons / user.totalLessons) * 100);

  return (
    <div className="learn-page">
      <aside className="learn-sidebar">
        <a className="learn-brand" href="/dashboard">
          <span className="learn-brand-icon">🌱</span><span>Green Habit</span>
        </a>

        <nav className="learn-nav" aria-label="Main navigation">
          <a className="learn-nav-item" href="/dashboard"><span>⌂</span>Home</a>
          <a className="learn-nav-item active" href="/learn"><span>▤</span>Learn</a>
          <a className="learn-nav-item" href="/green-actions"><span>♧</span>Green Actions</a>
          <a className="learn-nav-item" href="/quiz"><span>◎</span>Quiz</a>
          <a className="learn-nav-item" href="/news"><span>▧</span>News</a>
          <a className="learn-nav-item" href="/leaderboard"><span>♜</span>Leaderboard</a>
          <a className="learn-nav-item" href="/profile"><span>♙</span>Profile</a>
        </nav>

        <div className="learn-sidebar-note">
          <span className="learn-note-sun">☼</span>
          <strong>A little, every day.</strong>
          <p>Small steps today. A greener tomorrow.</p>
        </div>

        <div className="learn-sidebar-bottom">
          <a className="learn-nav-item" href="/settings"><span>⚙</span>Settings</a>
          <a className="learn-nav-item" href="/login"><span>⇥</span>Log out</a>
          <div className="learn-sidebar-user">
            <span className="learn-avatar">JL</span>
            <div><strong>{user.name}</strong><span>Level {user.level} · Habit builder</span></div>
          </div>
        </div>
      </aside>

      <div className="learn-main">
        <header className="learn-topbar">
          <div className="learn-breadcrumb">
            <a href="/dashboard">Home</a><span>›</span><strong>Learn</strong>
          </div>
          <div className="learn-topbar-stats">
            <span className="learn-level-pill">Level {user.level}</span>
            <span className="learn-points-pill">✧ {user.points.toLocaleString()} pts</span>
            <span className="learn-avatar learn-top-avatar">JL</span>
          </div>
        </header>

        <main className="learn-content">
          <section className="learn-heading">
            <h1>Your knowledge is growing.</h1>
            <p>Six everyday topics. Small lessons that make a real difference.</p>
          </section>

          <div className="learn-progress-row">
            <span className="learn-progress-pill">
              {user.completedLessons} of {user.totalLessons} lessons completed · {progress}%
            </span>
            <span className="learn-progress-hint">Learn at your own pace. Every topic is open to you.</span>
          </div>

          <section className="learn-topic-grid" aria-label="Learning topics">
            {topics.map((topic) => {
              const topicProgress = (topic.completed / 4) * 100;
              return (
                <article className={`learn-topic-card ${topic.featured ? "featured" : ""}`} key={topic.id}>
                  <div className={`learn-topic-art ${topic.tone}`}>
                    <img
                    className="learn-topic-icon"
                    src={topic.image}
                    alt={topic.title}
                    />
                  </div>
                  <div className="learn-topic-title-row">
                    <h2>{topic.title}</h2><span>{topic.completed} / 4</span>
                  </div>
                  <p className="learn-topic-description">{topic.description}</p>
                  <div className="learn-topic-progress" role="progressbar" aria-label={`${topic.title} progress`} aria-valuenow={topicProgress} aria-valuemin={0} aria-valuemax={100}>
                    <span style={{ width: `${topicProgress}%` }} />
                  </div>
                  <p className="learn-topic-next">Up next: {topic.next}</p>
                  <a className={`learn-topic-button ${topic.featured ? "primary" : ""}`} href={`/learn/${topic.id}`}>
                    {topic.featured ? "Continue lesson" : "View lessons"} <span aria-hidden="true">→</span>
                  </a>
                </article>
              );
            })}
          </section>

          <a className="learn-exercise-banner" href="/quiz">
            <span>Want to put your recycling knowledge into practice?</span>
            <strong>Try the sorting exercise <span aria-hidden="true">→</span></strong>
          </a>
        </main>
      </div>
    </div>
  );
}
