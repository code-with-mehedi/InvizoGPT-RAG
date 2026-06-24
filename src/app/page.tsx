import Link from "next/link";
import "./home.css";
import ChatWidget from "@/components/ui/ChatWidget";

const CHANNELS = [
  {
    name: "WhatsApp",
    detail: "Customer conversations, order status, and support.",
  },
  {
    name: "Twilio Voice",
    detail: "Inbound IVR calls answered by a voice bot.",
  },
  {
    name: "Microsoft Copilot",
    detail: "Internal knowledge assistant for your teams.",
  },
];

const FEATURES = [
  {
    title: "Conversation intelligence",
    detail: "Track intent accuracy and NLP performance across every channel in one place.",
  },
  {
    title: "RAG pipeline visibility",
    detail: "See which knowledge sources are indexed, syncing, or need attention.",
  },
  {
    title: "Cross-channel debugging",
    detail: "Trace a single conversation across WhatsApp, voice, and Copilot from one log.",
  },
];

export default function Home() {
  return (
    <main>
      <header className="home-nav">
        <div className="container home-nav__row">
          <div className="home-nav__brand">
            <span className="home-nav__mark">IGPT</span>
            <span>InvioGPT</span>
          </div>
          <Link href="/login" className="btn btn-secondary btn-sm">
            Sign in
          </Link>
        </div>
      </header>

      <section className="section hero">
        <div className="container hero__row">
          <div className="hero__copy">
            <p className="eyebrow">Conversational AI platform</p>
            <h1 className="hero__title">
              One place to run your chatbots across WhatsApp, voice, and Copilot.
            </h1>
            <p className="hero__subtitle">
              Monitor conversations, debug NLP flows, and keep your RAG knowledge
              base up to date — without juggling three different dashboards.
            </p>
            <div className="hero__actions">
              <Link href="/admin" className="btn btn-primary">
                Open dashboard
              </Link>
              <Link href="/login" className="btn btn-secondary">
                Sign in
              </Link>
            </div>
          </div>

          <div className="hero__visual" aria-hidden="true">
            <div className="chat-mock">
              <div className="chat-mock__row chat-mock__row--in">
                <span>Where is my order #88213?</span>
              </div>
              <div className="chat-mock__row chat-mock__row--out">
                <span>Your order shipped today and arrives Thursday.</span>
              </div>
              <div className="chat-mock__row chat-mock__row--in">
                <span>Can I change the delivery address?</span>
              </div>
              <div className="chat-mock__row chat-mock__row--out chat-mock__row--typing">
                <span>Routing to support…</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section section--bordered section--tight">
        <div className="container">
          <p className="eyebrow">Connected channels</p>
          <div className="channel-strip">
            {CHANNELS.map((c) => (
              <div className="channel-strip__item" key={c.name}>
                <p className="channel-strip__name">{c.name}</p>
                <p className="channel-strip__detail">{c.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--bordered">
        <div className="container">
          <p className="eyebrow">What you get</p>
          <h2 className="section-title">Built for the team supporting the bots, not just building them</h2>

          <div className="feature-grid">
            {FEATURES.map((f) => (
              <div className="feature-card" key={f.title}>
                <p className="feature-card__title">{f.title}</p>
                <p className="feature-card__detail">{f.detail}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--bordered cta">
        <div className="container cta__row">
          <div>
            <h2 className="section-title" style={{ marginBottom: 8 }}>
              Ready to see it in action?
            </h2>
            <p style={{ color: "var(--color-text-muted)" }}>
              Sign in to view live channel status and conversation logs.
            </p>
          </div>
          <Link href="/login" className="btn btn-primary">
            Sign in to InvizoGPT
          </Link>
        </div>
      </section>

      <footer className="home-footer">
        <div className="container">
          <p>InvizoGPT — internal conversational AI ops platform.</p>
        </div>
      </footer>
      <ChatWidget />
    </main>
  );
}
