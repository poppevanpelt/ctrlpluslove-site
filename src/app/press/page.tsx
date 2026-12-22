import type { Metadata } from "next";
import styles from "../home-2026.module.css";
import { pressCoverage } from "../press-coverage";

export const metadata: Metadata = {
  title: "Press — ctrl+love",
  description: "Published coverage and press enquiries for ctrl+love.",
};
export default function PressPage() {
  return <main className={`${styles.page} ${styles.reduction}`} id="main-content">
    <nav className={styles.nav}><a href="/" className={styles.logo}>ctrl+love</a><div className={styles.navlinks}><a href="/">Home</a><a href="/instruments/">Instruments</a><a href="/dispatches/">Notes</a></div></nav>
    <header className={styles.subpageHeader}><h1>Press.</h1><p>Published coverage of ctrl+love and its founder, Poppe van Pelt.</p></header>
    <section className={styles.section} aria-label="Published articles">
      <div className={styles.coverageList}>
        {pressCoverage.map(item => <a key={item.url} href={item.url} target="_blank" rel="noopener noreferrer"><span>{item.publication} · {item.date}</span><strong>{item.title} ↗</strong></a>)}
      </div>
    </section>
    <section className={styles.section} id="enquiries">
      <h2>Press enquiries.</h2>
      <div className={styles.pressBio}>
        <img src="/home/poppe-panda-portrait.jpeg" alt="Poppe van Pelt" loading="lazy" />
        <div><p><strong>Poppe van Pelt</strong> · Founder, ctrl+love</p><p>Three decades in advertising, including eight years at Apple. Now building applied-AI instruments for human judgment.</p>
        <div className={styles.linkLine}><a href="mailto:poppevanpelt@gmail.com?subject=PRESS%20%2F%20ctrl%2Blove">Interviews and press materials ↗</a><a href="/home/poppe-panda-portrait.jpeg" target="_blank" rel="noopener noreferrer">Founder portrait ↗</a></div></div>
      </div>
    </section>
    <footer className={styles.footer}><a href="/">Back home ↖</a><span>ctrl+love · shortcut to reality</span></footer>
  </main>;
}
