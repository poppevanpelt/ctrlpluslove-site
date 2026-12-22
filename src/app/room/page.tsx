import Link from "next/link";
import { allRoomPersonas, homepageRoomPersonas, getRoomPersonaPortraitSrc } from "../room-personas-data";
import { routeMetadata } from "../seo";
import styles from "../home-2026.module.css";

export const metadata = routeMetadata("/room/");
const featured = homepageRoomPersonas.filter(person => !!getRoomPersonaPortraitSrc(person));
const featuredIds = new Set(featured.map(person => person.id));
const rest = allRoomPersonas.filter(person => !featuredIds.has(person.id));

export default function RoomPage() {
  return <main className={`${styles.page} ${styles.reduction}`} id="main-content">
    <nav className={styles.nav}><Link href="/" className={styles.logo}>ctrl+love</Link><div className={styles.navlinks}><Link href="/instruments/">Instruments</Link><Link href="/decision-collider/">Run a decision ↗</Link></div></nav>
    <header className={styles.subpageHeader}>
      <h1>Meet the Room.</h1>
      <p>These synthetic perspectives are shaped by Poppe van Pelt’s 30 years in advertising: characters, instincts and ways of seeing he met in real rooms. Small teams are selected for each decision. Human judgment stays in charge.</p>
    </header>
    <section className={styles.section} aria-label="Persona faculty">
      <div className={styles.peoplePortraits}>{featured.map(person => <Link className={styles.peoplePortrait} key={person.id} href={`/room/${person.id}/`}><img src={getRoomPersonaPortraitSrc(person)} alt={person.name} loading="lazy" /><div><strong>{person.name}</strong><span>{person.role}</span></div></Link>)}</div>
      <details>
        <summary>Explore all {rest.length} other perspectives</summary>
        <ul className={styles.directory}>{rest.map(person => <li key={person.id}><Link href={`/room/${person.id}/`}><strong>{person.name}</strong><small>{person.role}</small></Link></li>)}</ul>
      </details>
      <Link className={styles.cabinetLink} href="/decision-collider/">See how perspectives work together ↗</Link>
    </section>
    <footer className={styles.footer}><Link href="/">Back home ↖</Link><span>ctrl+love · shortcut to reality</span></footer>
  </main>;
}
