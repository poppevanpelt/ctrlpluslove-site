import styles from "./mechanics-of-judgment.module.css";

const films = [
  { title: "Decision Collider™", principle: "Opposing forces", file: "decision-collider", href: "/decision-collider/" },
  { title: "Friction Machine™", principle: "Resistance", file: "friction-machine", href: "/friction-machine.html" },
  { title: "ctrl+click", principle: "Synchronisation", file: "ctrl-click", href: "/click-o-meter.html" },
] as const;

export default function MechanicsOfJudgment() {
  return (
    <section className={styles.gallery} id="mechanics-of-judgment" aria-labelledby="mechanics-title">
      <header className={styles.heading}>
        <h3 id="mechanics-title">The mechanics of judgment.</h3>
        <p>Three cinematic interpretations of the principles behind our instruments.</p>
      </header>
      <div className={styles.films}>
        {films.map(({ title, principle, file, href }) => (
          <figure className={styles.film} key={file}>
            <video
              className={styles.video}
              controls
              playsInline
              preload="none"
              poster={`/films/${file}.webp`}
              aria-label={`${title} — ${principle}`}
            >
              <source src={`/films/${file}.mp4`} type="video/mp4" />
              <a href={`/films/${file}.mp4`}>Watch {title}</a>
            </video>
            <figcaption className={styles.caption}>
              <strong>{title}</strong>
              <span>{principle}</span>
              <a className={styles.filmLink} href={href}>Try the instrument ↗</a>
            </figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}
