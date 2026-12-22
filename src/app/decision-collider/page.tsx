import styles from "../origin-specimen.module.css";
import { DecisionColliderInstrument } from "./decision-collider-instrument";

export default function DecisionCollider() {
  return (
    <>
      <DecisionColliderInstrument />
      <aside className={styles.shell} aria-labelledby="collider-research-title">
        <section className={styles.evidence}>
          <h2 className={styles.evidenceHeading} id="collider-research-title">Research behind the instrument.</h2>
          <div className={styles.sources}>
            <article>
              <a href="https://pubmed.ncbi.nlm.nih.gov/17144766/" target="_blank" rel="noreferrer">
                Schulz-Hardt et al. (2006), Group decision making in hidden profile situations: Dissent as a facilitator for decision quality, Journal of Personality and Social Psychology 91(6), 1080–1093.
              </a>
              <p>In hidden-profile group decisions, prediscussion dissent improved solution rates, largely through more intensive and less biased discussion. Useful support for structured collision, not validation of this instrument.</p>
            </article>
          </div>
        </section>
      </aside>
    </>
  );
}
