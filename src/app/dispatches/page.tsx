import Link from "next/link";
import styles from "./dispatches.module.css";

const dispatches = [
  {
    number: "05",
    label: "CTRL+PLUS LOVE LETTERS / 002 / 03.12.26",
    title: "Here’s to the doubtful ones.",
    dek: "(We think.)",
    body: "In 1997, Apple asked us to Think Different. Twenty-nine years later, we're still resisting the urge to add an ‘ly’. Anyway. Apple celebrated the courage to think differently. Perhaps it's time to celebrate the courage to reconsider. We are building machines that are exceptionally good at sounding certain. But what if the most valuable thing AI could give us isn't a better answer, but a better doubt? At ctrl+love, we're exploring two fundamentally different possibilities. AI can improve your decision. Or AI can improve your ability to make decisions. The difference becomes apparent when you switch off the machine. Think of a navigation system that gets you everywhere but gradually erodes your sense of direction. Could we be doing something similar to human judgment? We're exploring something we call Judgment Residue: what remains of the machine's contribution when the machine is no longer there? We don't know the answer yet. And that's rather the point. Here's to those who challenge their own conclusions. Who welcome inconvenient evidence. Who change their minds without losing their identity. Because in a world increasingly populated by artificial certainty, the ability to reconsider might become one of our most valuable human qualities.",
    note: "P.S. Next week: what if the most intelligent thing an AI could occasionally do was absolutely nothing?",
    className: "lead",
  },
  {
    number: "01",
    label: "THE COMMERCIAL PROPOSITION",
    title: "CULTURAL BRAND VAULT™",
    dek: "Archaeology while civilisation is still happening.",
    body: "Not another archive of campaigns and logos. A living collection of the strange customer comment, the meme, the misused product, the borrowed language and the small cultural signals that might matter before anyone in the boardroom notices.",
    note: "The proposition",
    className: "lead",
  },
  {
    number: "02",
    label: "THE ORIGIN STORY",
    title: "Just killed it for Nike",
    dek: "A provocation that opened a bigger question: what happens when a brand loses something that made it matter?",
    body: "The Nike experiment belongs here as the creative spark behind the Cultural Brand Vault. The connection is intentional: first the provocation, then the possibility of turning cultural memory into a living strategic asset.",
    note: "The question that led to the vault",
    className: "agency",
  },
  {
    number: "03",
    label: "THE SIGNAL",
    title: "The Accidental Enter Economy™",
    dek: "What happens when a tiny interface decision becomes a way of working, thinking and doing business?",
    body: "The tools we use do not merely carry our intentions. Sometimes they quietly shape them. A small observation with a much larger shadow.",
    note: "A field observation",
    className: "open",
  },
  {
    number: "04",
    label: "THE PROVOCATION",
    title: "THE LAST AD AGENCY™",
    dek: "An AI seller. An AI buyer. An independent auditor.",
    body: "What if the system's most valuable recommendation were not another advertisement, but a reason not to run one? A proposition worth testing, not just applauding.",
    note: "A decision experiment",
    className: "agency",
  },
];

export const metadata = {
  title: "Notes — ctrl+love",
  description:
    "Ideas tested in public. Notes from ctrl+love on cultural memory, AI, human judgment, creative work and the questions still worth asking.",
  alternates: { canonical: "https://ctrlpluslove.com/dispatches/" },
  openGraph: {
    title: "Notes — ctrl+love",
    description:
      "Ideas tested in public. Notes from ctrl+love on cultural memory, AI, human judgment, creative work and the questions still worth asking.",
    url: "https://ctrlpluslove.com/dispatches/",
    siteName: "ctrl+love",
    type: "website",
  },
};

export default function DispatchesPage() {
  return (
    <main className={styles.page} id="main-content">
      <header className={styles.topline}>
        <Link href="/" className={styles.wordmark}>ctrl+love</Link>
        <span>FIELD NOTES</span>
      </header>

      <section className={styles.intro}>
        <p className={styles.eyebrow}>Ideas tested in public</p>
        <h1>Notes<span>.</span></h1>
        <p className={styles.introCopy}>
          Ideas from ctrl+love, explored in public.
        </p>
        <div className={styles.rule} />
      </section>

      <section className={styles.list} aria-label="Notes">
        <article className={`${styles.entry} ${styles.lead}`}>
          <div className={styles.entryMeta}>
            <span>CTRL+PLUS LOVE LETTERS / 005 / 31.12.26</span>
            <span>CTRL+LOVE FIELD NOTES</span>
          </div>
          <div className={styles.entryBody}>
            <div>
              <h2>The algorithms have reached an agreement. You’re getting a Squishmeister.</h2>
              <p className={styles.dek}>The future of persuasion may not require a persuaded human.</p>
            </div>
            <div className={styles.entryAside}>
              <Link href="/dispatches/love-letters-005/" className={styles.readMore}>Read the illustrated love letter ↗</Link>
              <p><a href="mailto:poppevanpelt@gmail.com?subject=Subscribe%20to%20ctrl%2Bplus%20love%20letters&body=Hi%20Poppe%2C%0A%0AI%27d%20like%20to%20receive%20future%20ctrl%2Bplus%20love%20letters.">Receive future love letters ↗</a></p>
            </div>
          </div>
        </article>
        {dispatches.map((item) => (
          <article key={item.number} className={`${styles.entry} ${styles[item.className]}`}>
            <div className={styles.entryMeta}>
              <span>{item.number} / {item.label}</span>
              <span>CTRL+LOVE FIELD NOTES</span>
            </div>
            <div className={styles.entryBody}>
              <div>
                <h2>{item.title}</h2>
                <p className={styles.dek}>{item.dek}</p>
              </div>
              <div className={styles.entryAside}>
                <details className={styles.readMore}><summary>Read the note</summary><p>{item.body}</p><p className={styles.noteLabel}>{item.note}</p></details>
              </div>
            </div>
          </article>
        ))}
      </section>

      <footer className={styles.footer}>
        <p>Observation is not evidence. A claim is interesting. A test is more interesting.</p>
        <Link href="/">Back to ctrl+love <span aria-hidden="true">↗</span></Link>
      </footer>
    </main>
  );
}
