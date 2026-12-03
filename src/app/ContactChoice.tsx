"use client";

import styles from "./xray-follow-through.module.css";

export default function ContactChoice() {
  return (
    <div className={styles.grid} aria-label="Choose who to talk to">
      <article>
        <img src="/savannah-avatar.jpg" alt="Savannah, AI colleague" className={styles.contactPortrait} loading="lazy" /><h3>Talk to Savannah</h3>
        <p className={styles.note}>Our AI colleague. Explore the work or talk through your question here.</p>
        <button className={styles.action} type="button" onClick={() => window.dispatchEvent(new Event("savannah-open"))}>Talk to Savannah ↗</button>
      </article>
      <article>
        <img src="/home/poppe-panda-portrait.jpeg" alt="Poppe, founder" className={styles.contactPortrait} loading="lazy" /><h3>Talk to Poppe</h3>
        <p className={styles.note}>A human conversation. Email Poppe directly; your mail app opens with the address ready.</p>
        <a className={styles.action} href="mailto:poppevanpelt@gmail.com?subject=A%20question%20for%20ctrl%2Blove">Email Poppe ↗</a>
        <a className={styles.action} href="mailto:poppevanpelt@gmail.com?subject=Video%20call%20request%20%2F%20ctrl%2Blove">Request a video call ↗</a>
      </article>
    </div>
  );
}
