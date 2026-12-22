import styles from "./home-2026.module.css";
import SavannahIntro from "./SavannahIntro";
import MechanicsOfJudgment from "./mechanics-of-judgment";
import HeroMnemonic from "./HeroMnemonic";
import { homepageRoomPersonas, getRoomPersonaPortraitSrc } from "./room-personas-data";
import { pressCoverage } from "./press-coverage";
import { SAVANNAH_PRESENCE_POSTER } from "./savannah-portrait";

const stages = [
  { verb:"Observe.", name:"ctrl+live", line:"See changes in your market before they become obvious.", price:"Ongoing watch", href:"mailto:poppevanpelt@gmail.com?subject=Show%20me%20ctrl%2Blive", kind:"observe" },
  { verb:"Analyse.", name:"Decision Stress-Test™", line:"Test an important idea against evidence, alternatives and different perspectives.", price:"From €4,500 · tests scoped separately", href:"/stress-test/", kind:"analyse" },
  { verb:"Accelerate.", name:"From decision to prototype", line:"Turn useful findings into a working instrument, prototype or system.", price:"A few days · scoped together", href:"/2go/", kind:"accelerate" },
] as const;

const featured = [
  { name:"Radar", line:"Notice changes before your reports do.", family:"observe", image:"/pattern-detector.webp", href:"/radar/", action:"Explore signals" },
  { name:"Brand Survival", line:"Find out which parts of a brand make it recognisable.", family:"analyse", image:"/judgment-analyser-042.webp", href:"/brand-survival/", action:"Try a brand experiment" },
  { name:"PURGE", line:"Find out what can disappear without losing what matters.", family:"accelerate", image:"/purge-1964.webp", href:"/purge/", action:"Start PURGE" },
] as const;

const clients = [
  ["Comfora","https://comfora.nl/"],["BridgeFund","https://www.bridgefund.nl/"],["Holy Fools","https://holyfools.nl/"],["SIRE","https://sire.nl/"],["Luther Museum","https://luthermuseum.nl/"],["Impala","https://www.impalastudios.com/"],
] as const;

const people = homepageRoomPersonas.filter(person => !!getRoomPersonaPortraitSrc(person)).slice(0,6);

export default function Home() {
  return (
    <main className={`${styles.page} ${styles.reduction}`} id="main-content">
      <SavannahIntro />
      <nav className={styles.nav} aria-label="Main navigation">
        <a className={styles.logo} href="/">ctrl+love</a>
        <div className={styles.navlinks}>
          <a href="#work">What we do</a><a href="#instruments">Try</a><a href="#people">People</a><a href="#cases">Proof</a><a href="/dispatches/">Notes</a><a href="/pricing/">Pricing</a><a href="#contact">Talk</a>
        </div>
      </nav>
      <section className={styles.hero}>
        <img className={styles.heroImage} src="/home/sunnyvale-campus.webp" alt="" />
        <div className={styles.heroVeil} />
        <div className={styles.heroCopyLeft}>
          <div className={styles.eyebrow}>Applied AI for human judgment</div>
          <HeroMnemonic />
        </div>
        <div className={styles.heroCopyRight}>
          <p>AI can generate more answers than we will ever need.</p>
          <strong>The interesting problem is knowing what deserves to be believed.</strong>
          <a className={styles.heroTry} href="#instruments">Try a working instrument <span aria-hidden="true">↘</span></a>
        </div>
      </section>

      <section className={styles.section} id="work">
        <h2>Observe. Analyse. Accelerate.</h2>
        <div className={styles.stages}>
          {stages.map(stage => (
            <a className={`${styles.stage} ${styles[stage.kind]}`} href={stage.href} key={stage.verb}>
              <b className={styles.stageVerb}>{stage.verb}</b>
              <strong className={styles.stageProduct}>{stage.name}</strong>
              <p>{stage.line}</p>
              <span className={styles.stagePrice}>{stage.price} ↗</span>
            </a>
          ))}
        </div>
        <div className={styles.linkLine}>
          <a href="/pricing/">Ways to work with us and pricing ↗</a>
          <a href="/machine-passport/">The Machine Passport™ · what happens after the build ↗</a>
        </div>
      </section>

      <section className={styles.section} id="instruments">
        <h2>Man-made machines.</h2>
        <p className={styles.sectionLead}>Born from human observations. Built to explore them.</p>
        <div className={styles.instruments}>
          {featured.map(item => (
            <a className={styles.instrument} href={item.href} key={item.name} data-family={item.family}>
              <div className={`${styles.instrumentVisual} ${styles.photographicInstrument}`} aria-hidden="true">
                <img src={item.image} alt="" loading="lazy" />
              </div>
              <div className={styles.instrumentCopy}>
                <span className={styles.num}>{item.family}</span>
                <h3>{item.name}</h3>
                <p>{item.line}</p>
                <strong>{item.action} ↗</strong>
              </div>
            </a>
          ))}
        </div>
        <MechanicsOfJudgment />
        <a className={styles.cabinetLink} href="/instruments/">Explore the full instrument cabinet ↗</a>
      </section>

      <section className={styles.section} id="difference">
        <h2>Same intelligence. Different machine.</h2>
        <p className={styles.sectionLead}>The difference is not more intelligence. It’s how we organise the thinking around a real decision.</p>
        <div className={styles.differenceComparison}>
          <div>
            <h3>A question to AI.</h3>
            <p>A good answer, often shaped by the way you asked the question. You still have to decide which assumptions to challenge, what is missing and when you’ve seen enough.</p>
          </div>
          <div>
            <h3>A question to ctrl+love.</h3>
            <p>We assemble perspectives with different instincts, give them the relevant context and use an instrument to put the idea to work. We look for the strongest case for it as well as against it, separate evidence from assumption and explore better alternatives.</p>
          </div>
        </div>
        <p className={styles.differenceClose}>What holds up? What could become stronger? What remains uncertain? The judgment stays yours.</p>
      </section>

      <section className={styles.section} id="people">
        <h2>Meet the Room.</h2>
        <p className={styles.sectionLead}>A cast of synthetic perspectives shaped by Poppe’s 30 years in advertising: characters, instincts and ways of seeing he met in real rooms. We assemble the right perspectives for the question, not the biggest room.</p>
        <div className={styles.peoplePortraits} id="room">
          {people.map(person => (
            <a className={styles.peoplePortrait} key={person.id} href={`/room/${person.id}/`}>
              <img src={getRoomPersonaPortraitSrc(person)} alt={person.name} loading="lazy" />
              <div><strong>{person.name}</strong><span>{person.role}</span></div>
            </a>
          ))}
        </div>
        <a className={styles.cabinetLink} href="/room/">Meet more of the faculty ↗</a>
      </section>

      <section className={styles.section} id="cases">
        <h2>Out in the real world.</h2>
        <ul className={styles.clientList} aria-label="Clients">
          {clients.map(([name,url]) => <li key={name}><a href={url} target="_blank" rel="noopener noreferrer">{name} ↗</a></li>)}
        </ul>
        <div className={styles.cases}>
          <article className={styles.caseHero}>
            <div className={styles.caseCopy}>
              <span className={styles.num}>COMFORA</span>
              <h3>People wanted their lives back.</h3>
              <p>Instead of selling comfort, we looked at what independence feels like. That reframed the brief and led to an idea for Comfora chairs in hotel lobbies: a place to recharge before returning to life.</p>
            </div>
            <div className={styles.comforaVisual}>
              <img className={styles.comforaBike} src="/home/comfora-bike.jpeg" alt="Woman riding a bicycle across a red steel bridge" loading="lazy" />
            </div>
          </article>
          <article className={styles.caseSmall} style={{background:"#ef9e86"}}>
            <span className={styles.num}>HOLY FOOLS / CREATIVE TECHNOLOGY</span>
            <h3>Tools for making campaigns.</h3>
            <p>For production company Holy Fools, we developed instruments for the decisions that shape a film long before it is made. Holy Tools is their AI and VFX spin-off.</p>
            <div className={styles.holyShowcase} aria-label="Holy Fools instrument prototypes">
              <div className={styles.holyTool} style={{background:"#ef9e86"}}>
                <h4>Director Search</h4>
                <p><strong>Find the person you didn’t know you were looking for.</strong></p>
                <p>Turn the brief into creative criteria: point of view, visual language, narrative instinct and craft. Look beyond familiar reels and category experience to find unexpected directors, with a reason why each could make this particular film better.</p>
              </div>
              <div className={styles.holyTool} style={{background:"#c6d6bd"}}>
                <h4>Live Action / AI Analyzer</h4>
                <p><strong>What actually needs to be shot?</strong></p>
                <p>Consider a script or treatment scene by scene: what benefits from a real performance, location or camera, and what could be generated or combined with AI? Compare live-action, AI and hybrid production routes to identify substantial cost-saving opportunities while protecting the creative idea.</p>
              </div>
              <div className={styles.holyTool} style={{background:"#e4d6a4"}}>
                <h4>Holy Dripper</h4>
                <p><strong>One interesting thing in. A month of useful trouble out.</strong></p>
                <p>Turn a shoot or observation into conversation starters, editorial angles and small things worth sharing.</p>
              </div>
            </div>
            <p className={styles.caseNote}>Prototype examples; intended outputs, not measured production results.</p>
            <a className={styles.cabinetLink} href="https://holyfools.nl/" target="_blank" rel="noopener noreferrer">Visit Holy Fools ↗</a>
          </article>
          <article className={`${styles.caseHero} ${styles.fitzCase}`}>
            <div className={styles.caseCopy}>
              <span className={styles.num}>FITZROY / COLLABORATION</span>
              <h3>An object became an invitation.</h3>
              <p>Fitzroy’s Mischa used the steel-ball language to invite ctrl+love into a collaboration.</p>
            </div>
            <div className={styles.fitzVisual}>
              <video className={styles.fitzVideo} aria-label="Fitzroy steel-ball collaboration film" muted playsInline controls preload="metadata">
                <source src="/home/fitzroy-steel-ball-clean.mp4" type="video/mp4" />
              </video>
            </div>
          </article>
        </div>
      </section>

      <section className={styles.section} id="press">
        <h2>Press.</h2>
        <div className={styles.coverageList}>
          {pressCoverage.slice(0,3).map(item => (
            <a href={item.url} key={item.url} target="_blank" rel="noopener noreferrer">
              <span>{item.publication} · {item.date}</span><strong>{item.title} ↗</strong>
            </a>
          ))}
        </div>
        <a className={styles.cabinetLink} href="/press/">All coverage and press enquiries ↗</a>
      </section>

      <section className={styles.section} id="dispatches">
        <h2>Notes.</h2>
        <a className={styles.cabinetLink} href="/dispatches/">Ideas tested in public ↗</a>
      </section>

      <section className={styles.section} id="contact">
        <h2>Bring us something that matters.</h2>
        <div className={styles.contactPair} id="about">
          <a href="/savannah/" className={styles.contactPerson}>
            <img src={SAVANNAH_PRESENCE_POSTER} alt="" loading="lazy" />
            <span><strong>Talk to Savannah ↗</strong><small>Our AI colleague · employee #4</small></span>
          </a>
          <a href="mailto:poppevanpelt@gmail.com?subject=A%20question%20for%20ctrl%2Blove" className={styles.contactPerson}>
            <img src="/home/poppe-panda-portrait.jpeg" alt="" loading="lazy" />
            <span><strong>Talk to Poppe ↗</strong><small>Founder · 30 years advertising · 8 years Apple · ADCN Hall of Fame</small></span>
          </a>
        </div>
        <div className={styles.linkLine}><a href="mailto:poppevanpelt@gmail.com?subject=Video%20call%20request%20%2F%20ctrl%2Blove">Request a video call ↗</a></div>
      </section>
      <footer className={styles.footer}><span>ctrl+love · shortcut to reality</span><a href="/press/">Press enquiries ↗</a></footer>
    </main>
  );
}
