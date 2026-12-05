"use client";

import { useEffect, useRef, useState } from "react";
import { SAVANNAH_CALM_PRESENCE, SAVANNAH_PRESENCE_POSTER, SAVANNAH_PRESENCE_VIDEO } from "./savannah-portrait";
import styles from "./xray-follow-through.module.css";

export default function ContactChoice({ standaloneSavannah = false }: { standaloneSavannah?: boolean }) {
  const portrait = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const player = portrait.current;
    if (!player) return;

    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    const updatePlayback = () => {
      if (!visible || motionPreference.matches) {
        player.pause();
      } else {
        void player.play().catch(() => {});
      }
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.intersectionRatio >= 0.25;
      updatePlayback();
    }, { threshold: 0.25 });

    observer.observe(player);
    motionPreference.addEventListener("change", updatePlayback);
    return () => {
      observer.disconnect();
      motionPreference.removeEventListener("change", updatePlayback);
      player.pause();
    };
  }, []);

  const businessNumber = process.env.NEXT_PUBLIC_CONTACT_BUSINESS_NUMBER?.trim().replace(/^\+/, "");
  const hasBusinessNumber = businessNumber && /^[1-9]\d{7,14}$/.test(businessNumber);

  return (
    <div className={styles.grid} aria-label="Choose who to talk to">
      <article>
        <div className={styles.contactPortraitFrame}>
          <img src={SAVANNAH_PRESENCE_POSTER} alt="Savannah, AI colleague" className={styles.contactPortrait} loading="lazy" />
          <video
            ref={portrait}
            className={styles.contactPortraitVideo}
            style={{ opacity: playing ? 1 : 0, transition: "opacity 220ms ease" }}
            onPlaying={() => setPlaying(true)}
            onEnded={() => setPlaying(false)}
            onError={() => setPlaying(false)}
            src={`${SAVANNAH_PRESENCE_VIDEO}#t=${SAVANNAH_CALM_PRESENCE.join(",")}`}
            poster={SAVANNAH_PRESENCE_POSTER}
            preload="none"
            muted
            playsInline
            aria-hidden="true"
          />
        </div>
        <h3>Talk to Savannah</h3>
        <p className={styles.note}>Our AI colleague. Explore the work or talk through your question here.</p>
        {standaloneSavannah ? (
          <a className={styles.action} href="/savannah/" data-savannah-contact>Talk to Savannah ↗</a>
        ) : (
          <button className={styles.action} type="button" onClick={() => window.dispatchEvent(new Event("savannah-open"))}>Talk to Savannah ↗</button>
        )}
      </article>
      <article>
        <div className={styles.contactPortraitFrame}><img src="/home/poppe-panda-portrait.jpeg" alt="Poppe, founder" className={`${styles.contactPortrait} ${styles.contactPortraitDrift}`} loading="lazy" /></div>
        <h3>Talk to Poppe</h3>
        <p className={styles.note}>A human conversation. Choose how to start the conversation.</p>
        <div className={styles.contactActions}>
          <a className={styles.action} href="mailto:poppevanpelt@gmail.com?subject=A%20question%20for%20ctrl%2Blove">Email Poppe ↗</a>
          <a className={styles.action} href="mailto:poppevanpelt@gmail.com?subject=Video%20call%20request%20%2F%20ctrl%2Blove">Request a video call ↗</a>
          {hasBusinessNumber && (
            <>
              <a className={styles.action} href={`https://wa.me/${businessNumber}`}>WhatsApp ↗</a>
              <a className={styles.action} href={`sms:+${businessNumber}`}>Text message ↗</a>
            </>
          )}
        </div>
      </article>
    </div>
  );
}
