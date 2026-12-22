import type { Metadata } from "next";
import Link from "next/link";
import styles from "./decision-accelerator.module.css";

export const metadata: Metadata = {
  title: "Decision Accelerator | ctrl+love",
  description: "Move an important decision forward without sacrificing judgment.",
};
const moves = [
  ["Clarify", "Identify the decision and what a good outcome looks like."],
  ["Test", "Compare the options against evidence, alternatives and different perspectives."],
  ["Move", "Choose a useful next step and record why."],
] as const;
const tools = [
  ["Decision Collider", "Compare competing routes.", "/decision-collider/"],
  ["Decision Memory", "Record the evidence and reasoning.", "/decision-memory/"],
  ["Meeting Filter", "Check whether a meeting will help.", "/meeting-filter/"],
] as const;

export default function DecisionAcceleratorPage() {
  return <main className={styles.page} id="main-content">
    <nav className={styles.nav}><Link href="/" className={styles.brand}>ctrl+love</Link><Link href="/instruments/">Instrument cabinet ↗</Link></nav>
    <section className={styles.hero}>
      <div className={styles.heroCopy}><h1>Decision Accelerator</h1><p className={styles.lead}>Move an important decision forward without sacrificing judgment.</p><a href="#run" className={styles.primary}>Explore the process ↘</a></div>
      <div className={styles.machine} aria-hidden="true"><div className={styles.trackBack}/><div className={styles.track}/><div className={styles.ball}><span/></div><div className={styles.markerOne}>SIGNAL</div><div className={styles.markerTwo}>JUDGMENT</div><div className={styles.markerThree}>MOVE</div></div>
    </section>
    <section className={styles.run} id="run">
      <h2>From decision to action.</h2>
      <div className={styles.moves}>{moves.map(([name,copy]) => <article key={name}><h3>{name}</h3><p>{copy}</p></article>)}</div>
      <p className={styles.example}><strong>For example:</strong> Compare two routes for a launch, record the reasons behind the preferred option, and agree on the smallest test before committing.</p>
    </section>
    <section className={styles.toolkit}>
      <h2>Try the instruments.</h2>
      <div className={styles.grid}>{tools.map(([name,copy,href]) => <Link href={href} className={styles.tool} key={name}><h3>{name}</h3><p>{copy}</p><strong>Open instrument ↗</strong></Link>)}</div>
    </section>
    <section className={styles.close}><h2>Bring a decision.</h2><a href="mailto:poppevanpelt@gmail.com?subject=Run%20the%20Decision%20Accelerator">Explore a real decision together ↗</a></section>
    <footer className={styles.footer}><span>ctrl+love · shortcut to reality</span><Link href="/">Back home ↖</Link></footer>
  </main>;
}
