import { Link, useNavigate, useParams } from "react-router-dom";
import "./GreenActionDetail.css";

type GreenActionInfo = {
  id: number;
  title: string;
  description: string;
  points: number;
  icon: string;
  category: string;
  whyItMatters: string;
  instructions: string[];
  tips?: string[];
  relatedLessons?: {
    id: number;
    title: string;
    description: string;
  }[];
};

const actionDetails: GreenActionInfo[] = [
  {
    id: 1,
    title: "Bring a reusable bottle",
    description: "Refill before you leave and skip one single-use bottle.",
    points: 30,
    icon: "♧",
    category: "Waste reduction",
    whyItMatters:
      "Single-use plastic bottles create unnecessary waste. Bringing your own bottle helps reduce the amount of disposable plastic you use throughout the day.",
    instructions: [
      "Choose a reusable bottle that is easy to carry.",
      "Fill it with water before leaving home.",
      "Bring it with you when going to school, work, or travelling.",
      "Refill it whenever you need more water.",
    ],
    tips: [
      "Keep your bottle somewhere visible so you remember to bring it.",
      "Choose a bottle that is easy to clean and reuse.",
    ],
    relatedLessons: [
      {
        id: 1,
        title: "Understanding Plastic Waste",
        description: "Learn how single-use plastics affect the environment.",
      },
    ],
  },
  {
    id: 2,
    title: "Pack a reusable bag",
    description: "Keep a tote by the door for your next shopping trip.",
    points: 20,
    icon: "▱",
    category: "Waste reduction",
    whyItMatters:
      "Disposable shopping bags are often used only briefly before being thrown away. Reusable bags help reduce the need for single-use alternatives.",
    instructions: [
      "Choose a reusable bag that is comfortable to carry.",
      "Fold it and keep it in your backpack or handbag.",
      "Bring it when going shopping.",
      "Reuse it for future shopping trips.",
    ],
    tips: [
      "Keep an extra bag near your front door.",
      "Wash your reusable bag when it gets dirty.",
    ],
  },
  {
    id: 3,
    title: "Recycle with care",
    description: "Empty, rinse, and sort your household recyclables.",
    points: 25,
    icon: "♻",
    category: "Recycling",
    whyItMatters:
      "Recycling helps materials stay in use instead of becoming waste. However, contaminated or incorrectly sorted items can make recycling more difficult.",
    instructions: [
      "Check which materials your local recycling service accepts.",
      "Separate recyclable materials from general waste.",
      "Empty containers and rinse away leftover food or liquids.",
      "Place each item in the correct recycling bin.",
    ],
    tips: [
      "Keep recyclables dry when required by your local collection service.",
      "Check local recycling guidelines instead of assuming every material is accepted.",
    ],
  },
  {
    id: 4,
    title: "Take public transport",
    description: "Swap one car journey for a bus, tram, or train ride.",
    points: 40,
    icon: "▤",
    category: "Sustainable transport",
    whyItMatters:
      "Public transport can reduce the number of individual vehicles on the road. Choosing it for suitable journeys can help lower transport-related emissions.",
    instructions: [
      "Choose a journey where public transport is practical.",
      "Check the available routes and departure times.",
      "Plan enough time to reach your destination.",
      "Take the bus, train, or another available public transport option.",
    ],
    tips: [
      "Use a transport app to check routes before leaving.",
      "Combine public transport with walking when convenient.",
    ],
  },
  {
    id: 5,
    title: "Reduce food waste",
    description: "Use what’s in your fridge and save leftovers for later.",
    points: 35,
    icon: "♧",
    category: "Food and consumption",
    whyItMatters:
      "Food waste also wastes the resources used to grow, process, package, and transport food. Planning meals and using leftovers can help reduce unnecessary waste.",
    instructions: [
      "Check what food you already have before shopping.",
      "Plan meals around ingredients that need to be used soon.",
      "Store food properly to help it last longer.",
      "Save suitable leftovers for another meal.",
    ],
    tips: [
      "Label leftovers with the date.",
      "Freeze food that you cannot use in time, when suitable.",
    ],
  },
];

export default function GreenActionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();

  const action = actionDetails.find((item) => item.id === Number(id));

  if (!action) {
    return (
      <div className="ga-page">
        <main className="ga-detail-not-found">
          <span>🌱</span>
          <h1>Action not found</h1>
          <p>This green action may no longer be available.</p>
          <button onClick={() => navigate("/green-actions")}>
            Back to Green Actions
          </button>
        </main>
      </div>
    );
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
            <div>
              <strong>Jamie Lee</strong>
              <small>Level 4 · Habit builder</small>
            </div>
          </div>
        </div>
      </aside>

      <main className="ga-main">
        <header className="ga-topbar">
          <div className="ga-breadcrumb">
            <Link to="/" className="ga-breadcrumb-home">Home</Link>
            <span>›</span>
            <Link to="/green-actions" className="ga-breadcrumb-home">
              Green Actions
            </Link>
            <span>›</span>
            <strong>Action details</strong>
          </div>

          <div className="ga-user-stats">
            <span className="ga-level">Level 4</span>
            <span className="ga-points">✧ &nbsp;1,240 pts</span>
            <span className="ga-avatar">JL</span>
          </div>
        </header>

        <section className="ga-detail-content">
          <button
            className="ga-detail-back"
            onClick={() => navigate("/green-actions")}
          >
            ← Back to Green Actions
          </button>

          <section className="ga-detail-hero">
            <div className="ga-detail-hero-icon">{action.icon}</div>

            <div className="ga-detail-hero-copy">
              <span className="ga-detail-category">{action.category}</span>
              <h1>{action.title}</h1>
              <p>{action.description}</p>
              <span className="ga-detail-points">
                ✧ &nbsp;+{action.points} points
              </span>
            </div>

            <span className="ga-detail-decoration">✿</span>
          </section>

          <div className="ga-detail-layout">
            <div className="ga-detail-main-column">
              <section className="ga-detail-section">
                <span className="ga-detail-kicker">WHY IT MATTERS</span>
                <h2>A small change can make a difference.</h2>
                <p>{action.whyItMatters}</p>
              </section>

              <section className="ga-detail-section">
                <span className="ga-detail-kicker">HOW TO DO IT</span>
                <h2>Give it a try</h2>

                <div className="ga-detail-steps">
                  {action.instructions.map((instruction, index) => (
                    <div className="ga-detail-step" key={index}>
                      <span className="ga-step-number">{index + 1}</span>
                      <p>{instruction}</p>
                    </div>
                  ))}
                </div>
              </section>

              {action.tips && action.tips.length > 0 && (
                <section className="ga-detail-tips">
                  <span className="ga-detail-kicker">LITTLE TIPS</span>
                  <h2>Make it easier for yourself</h2>

                  {action.tips.map((tip, index) => (
                    <p key={index}>
                      <span>✳</span>
                      {tip}
                    </p>
                  ))}
                </section>
              )}
            </div>

            <aside className="ga-detail-side-column">
              <section className="ga-detail-encouragement">
                <span>☼</span>
                <h2>Progress, not perfection.</h2>
                <p>
                  You don't have to change everything at once. Every practical
                  step is a good place to start.
                </p>
              </section>

              {action.relatedLessons &&
                action.relatedLessons.length > 0 && (
                  <section className="ga-detail-related">
                    <span className="ga-detail-kicker">KEEP LEARNING</span>
                    <h2>Related lessons</h2>

                    {action.relatedLessons.map((lesson) => (
                      <Link
                        to={`/learn`}
                        className="ga-related-lesson"
                        key={lesson.id}
                      >
                        <span className="ga-related-icon">📚</span>
                        <span>
                          <strong>{lesson.title}</strong>
                          <small>{lesson.description}</small>
                          <b>Explore lesson →</b>
                        </span>
                      </Link>
                    ))}
                  </section>
                )}
            </aside>
          </div>

          <div className="ga-detail-bottom">
            <div>
              <strong>Ready to take this little step?</strong>
              <p>Try it in your daily life, then mark it complete.</p>
            </div>

            <button
              onClick={() => navigate("/green-actions")}
              className="ga-detail-done-button"
            >
              Got it! <span>→</span>
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}