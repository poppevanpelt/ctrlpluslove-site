"use client";

import styles from "./xray-follow-through.module.css";

export default function ContactChoice() {
  return (
    <div className={styles.grid} aria-label="Choose who to talk to">
      <article>
        <div className={styles.contactPortraitFrame}><img src="/savannah-avatar.jpg?v=20261002-4" alt="Savannah, AI colleague" className={styles.contactPortrait} loading="lazy" /></div>
        <h3>Talk to Savannah</h3>
        <p className={styles.note}>Our AI colleague. Explore the work or talk through your question here.</p>
        <button className={styles.action} type="button" onClick={() => window.dispatchEvent(new Event("savannah-open"))}>Talk to Savannah ↗</button>
      </article>
      <article>
        <div className={styles.contactPortraitFrame}><img src="/home/poppe-panda-portrait.jpeg" alt="Poppe, founder" className={styles.contactPortrait} loading="lazy" /></div>
        <h3>Talk to Poppe</h3>
        <p className={styles.note}>A human conversation. Choose how to start the conversation.</p>
        <div className={styles.contactActions}>
        <a className={styles.action} href="mailto:poppevanpelt@gmail.com?subject=A%20question%20for%20ctrl%2Blove">Email Poppe ↗</a>
        <a className={styles.action} href="mailto:poppevanpelt@gmail.com?subject=Video%20call%20request%20%2F%20ctrl%2Blove">Request a video call ↗</a>
        {process.env.NEXT_PUBLIC_CONTACT_BUSINESS_NUMBER && /^\d{8,15}$/.test(process.env.NEXT_PUBLIC_CONTACT_BUSINESS_NUMBER) && (
          <>
            <a className={styles.action} href={`https://wa.me/${process.env.NEXT_PUBLIC_CONTACT_BUSINESS_NUMBER}`}>WhatsApp ↗</a>
            <a className={styles.action} href={`sms:+${process.env.NEXT_PUBLIC_CONTACT_BUSINESS_NUMBER}`}>Text message ↗</a>
          </>
        )}
        </div>
      </article>
    </div>
  );
}
