import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import styles from "./letter.module.css";

const url = "https://ctrlpluslove.com/dispatches/love-letters-005/";
const title = "The algorithms have reached an agreement. You're getting a Squishmeister.";
const description = "An observation about agentic commerce, a very real sofa name and whose problem an AI purchase solves.";
const image = "/love-letters/005-pink-sofas.jpg";
const subscribe = "mailto:poppevanpelt@gmail.com?subject=Subscribe%20to%20ctrl%2Bplus%20love%20letters&body=Hi%20Poppe%2C%0A%0AI%27d%20like%20to%20receive%20future%20ctrl%2Bplus%20love%20letters.";

export const metadata: Metadata = {
  title: title + " — ctrl+plus love letters",
  description,
  alternates: { canonical: url },
  openGraph: { type: "article", title, description, url, siteName: "ctrl+love", publishedTime: "2026-12-31T08:51:00+01:00", authors: ["Poppe van Pelt"], images: [{ url: image, width: 1200, height: 800, alt: "A lone person in a fictional warehouse full of pink sofas." }] },
  twitter: { card: "summary_large_image", title, description, images: [image] },
};

export default function LoveLetter005() {
  return (
    <main className={styles.page} id="main-content">
      <header className={styles.masthead}>
        <Link href="/" className={styles.brand}>ctrl+plus love letters</Link>
        <span>NO. 005 / 31.12.26</span>
      </header>
      <article className={styles.article}>
        <h1>The algorithms have reached an agreement.<br /><span>You’re getting a Squishmeister.</span></h1>
        <figure className={styles.figure}>
          <Image src={image} alt="A single man stands amid endless rows of pink sofas in a fictional warehouse." width={1200} height={800} sizes="(max-width: 760px) 100vw, 950px" priority unoptimized />
          <figcaption>A fictional warehouse. A very real sofa name.</figcaption>
        </figure>
        <div className={styles.body}>
          <p>{"After thirty years in advertising, I thought I had a fairly good idea of how people ended up buying things."}</p>
          <p>{"We tried to make them laugh. We tried to make them cry. And on a particularly good day, we managed to give them goosebumps."}</p>
          <p><strong>{"Now imagine this."}</strong></p>
          <p>{"You tell your personal AI agent you'd quite like a new sofa. Something comfortable. Something that suits you."}</p>
          <p>{"Unbeknownst to you, your agent starts talking to a retailer's agent. The retailer happens to have 843 pink sofas it would rather not have."}</p>
          <p><strong>{"A few milliseconds later, the algorithms have reached an agreement."}</strong></p>
          <p><strong>{"Congratulations. You're getting a Squishmeister. In Jam Sandwich."}</strong></p>
          <p className={styles.aside}>{"(Yes, the Squishmeister is a real sofa, made by Loaf. Jam Sandwich is a real colour. The 843 sofas are entirely imaginary.)"}</p>
          <p>{"You never saw the advertising. You never visited the showroom. You didn't even know you liked pink."}</p>
          <p>{"Yesterday, on the very day we were discussing this at ctrl+love, WPP published a piece in "}<a href="https://www.adformatie.nl/marketing/artificial-intelligence/ai-agents-verkopen-aan-klanten-die-je-site-nooit-zien">Adformatie</a>{" about selling to people who never see your website. It describes shopping agents talking directly to retailers' agents, which know about prices, stock and delivery."}</p>
          <p><strong>{"WPP asks how your brand gets onto the agent's shortlist. Fair question. After three decades in advertising, I can see why."}</strong></p>
          <p><strong>{"But there's another question: whose problem has just been solved? Yours, or the warehouse manager's?"}</strong></p>
          <p>{"An intelligent transaction isn't necessarily a better decision."}</p>
          <p>{"We used to measure a campaign's ability to persuade a human being. One day we may measure its ability to persuade a machine that doesn't have a single goosebump to give."}</p>
          <p>{"Which leaves us with a rather interesting thought to take into 2027:"}</p>
          <blockquote className={styles.pullQuote}>{"The future of persuasion may not require a persuaded human."}</blockquote>
          <p>{"Have a lovely Thursday. And a wonderful 2027."}</p>
          <p>{"Poppe"}</p>
        </div>
      </article>
      <section className={styles.subscribe} aria-labelledby="receive-next">
        <p className={styles.kicker}>ctrl+plus love letters</p>
        <h2 id="receive-next">Receive the next letter.</h2>
        <p>Observations about AI, human judgment and the occasional very silly sofa. Free to receive; leave whenever you like.</p>
        <a className={styles.primary} href={subscribe}>Request a subscription ↗</a>
        <p className={styles.disclaimer}>Opens an email to Poppe. You’ll be added only after you ask to join.</p>
        <div className={styles.share}>
          <a href={"https://www.linkedin.com/sharing/share-offsite/?url=" + encodeURIComponent(url)}>Share on LinkedIn ↗</a>
          <a href={"mailto:?subject=" + encodeURIComponent(title) + "&body=" + encodeURIComponent(url)}>Forward to a friend ↗</a>
          <Link href="/dispatches/">More notes ↗</Link>
        </div>
      </section>
      <footer className={styles.footer}><Link href="/">ctrl+love</Link><span>We build instruments for human judgment.</span></footer>
    </main>
  );
}
