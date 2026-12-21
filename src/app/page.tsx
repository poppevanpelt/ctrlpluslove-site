import styles from "./home-2026.module.css";
import SavannahIntro from "./SavannahIntro";
import HeroMnemonic from "./HeroMnemonic";
import SavannahExplainer from "./SavannahExplainer";
import SavannahExit from "./SavannahExit";
import HandoverNote from "./HandoverNote";
import followThrough from "./xray-follow-through.module.css";
import { homepageRoomPersonas } from "./room-personas-data";


const stages = [
  { no:"01", verb:"OBSERVE.", name:"ctrl+live", line:"Your market is changing faster than your monthly research reports can tell you.", detail:"Notice what matters before it becomes obvious.", price:"Ongoing watch", href:"mailto:poppevanpelt@gmail.com?subject=Show%20me%20ctrl%2Blive", kind:"observe" },
  { no:"02", verb:"ANALYSE.", name:"Decision Stress-Test + Synthetic Audience Test", line:"You're about to approve a €250,000 initiative. Everyone agrees. Nobody has seriously challenged the underlying assumptions.", detail:"Before you commit, make the decision defend itself.", price:"From €4,500 · tests scoped separately", href:"/stress-test/", kind:"analyse" },
  { no:"03", verb:"ACCELERATE.", name:"ctrl+2go", line:"An important decision has been made, but the next useful step remains unclear.", detail:"Turn the decision into a small, testable next move — a working prototype, instrument or system.", price:"A few days · the system stays", href:"/2go/", kind:"accelerate" },
] as const;

type FeaturedInstrument = {
  name: string;
  question: string;
  method: string;
  limit: string;
  state: string;
  family: "observe" | "analyse";
  href: string;
  action: string;
  image?: string;
  imageAlt?: string;
  readout?: readonly string[];
  inspectHref?: string;
};

const featuredInstruments: readonly FeaturedInstrument[] = [
  {
    name: "ctrl+click",
    question: "When do separate signals become a coherent human experience?",
    method: "Mark the moments you feel music click. Compare your timestamps with audio-derived candidates.",
    limit: "Subjective observations and signal heuristics, not an emotion detector.",
    state: "OBSERVATION PROTOTYPE",
    family: "observe",
    href: "/click-o-meter/",
    action: "TRY THE EXPERIMENT",
    readout: ["PULSE", "SPECTRAL CHANGE", "ENERGY LIFT", "HUMAN MARKS"],
  },
  {
    name: "The Friction Machine",
    question: "At what point does a human being abandon an intention?",
    method: "Log customer encounters, active minutes and remaining intention on a self-reported scale.",
    limit: "A field observation, not a population-wide measure or employee score.",
    state: "FIELD TEST",
    family: "observe",
    href: "/friction-machine.html",
    action: "RUN A FIELD TEST",
    readout: ["STARTING INTENTION", "ENCOUNTER", "TIME SPENT", "REMAINING INTENTION"],
  },
  {
    name: "Decision Collider",
    question: "Can intelligent people agree while working from incompatible assumptions?",
    method: "Follow six stages of structured collision: five perspectives and the missing seat.",
    limit: "Illustrative scenario, not a live prediction. Judgment stays human.",
    state: "WORKING DEMONSTRATOR",
    family: "analyse",
    href: "/decision-collider/",
    action: "RUN THE DEMONSTRATOR",
    image: "/decision-collider.webp",
    imageAlt: "Concept render of the cream metal Decision Collider",
    inspectHref: "/instrumentarium/decision-collider.html",
  },
  {
    name: "Brand Survival",
    question: "How much can we remove before recognition disappears?",
    method: "Compare recognition across successive cue-removal stages and a control condition.",
    limit: "Batch 001 records recognition observations; no validated survival threshold yet.",
    state: "RESEARCH PROTOTYPE",
    family: "analyse",
    href: "/brand-survival/",
    action: "EXPLORE THE PROTOCOL",
    image: "/judgment-analyser-042.webp",
    imageAlt: "Brand Survival instrument concept render",
  },
  {
    name: "The Empty Seat",
    question: "Whose absence is shaping our judgment?",
    method: "Identify missing constituencies and record what evidence or consultation could change the decision.",
    limit: "Human-led inquiry, not a prediction of absent people's views.",
    state: "HUMAN-LED PROTOTYPE",
    family: "analyse",
    href: "/empty-seat.html",
    action: "RUN THE PROTOCOL",
    image: "/cabinet/assets/objects/opposition-seat.webp",
    imageAlt: "Empty orange chair at an instrument-room table",
  },
  {
    name: "Elemental Scanner",
    question: "What happens to conviction and doubt when AI enters the decision?",
    method: "Explore how trust, uncertainty and conviction might interact in AI-assisted judgment.",
    limit: "Research in development. The related model uses illustrative relationships, not fitted psychological data.",
    state: "RESEARCH IN DEVELOPMENT",
    family: "observe",
    href: "/table-of-indecisive-elements/",
    action: "EXPLORE THE RELATED MODEL",
    image: "/table-of-indecisive-elements.webp",
    imageAlt: "Concept illustration of the related Table of Indecisive Elements",
  },
];

export default function Home() {
  return (
    <main className={styles.page} id="main-content">
      <SavannahIntro />
      <nav className={styles.nav}>
        <a className={styles.logo} href="#">ctrl+love</a>
        <div className={styles.navlinks}>
          <a href="#work">What we do</a><a href="#instruments">Try</a><a href="#people">People</a><a href="#cases">Proof</a><a href="/dispatches/">Notes</a><a href="/press/">Press</a><a href="/pricing/">Pricing</a>
        </div>
      </nav>

      <section className={styles.hero}>
        <img className={styles.heroImage} src="/home/sunnyvale-campus.webp" alt="" />
        <div className={styles.heroVeil} />
        <div className={styles.heroCopyLeft}>
          <div className={styles.eyebrow}>Applied AI for human judgment</div>
          <HeroMnemonic />
        </div>
        <div className={styles.heroCopyRight} data-savannah-handoff-panel="true">
          <p>AI can generate more answers than we will ever need.</p>
          <strong>The interesting problem is knowing what deserves to be believed.</strong>
          <a className={styles.heroTry} href="#instruments">Try a working instrument <span aria-hidden="true">↘</span></a>
        </div>
      </section>

      <SavannahExplainer />

      <section className={styles.section} id="work">
        <div className={styles.kicker}>What you can actually buy</div>
        <h2>Observe. Analyse. Accelerate.</h2>

        <div className={styles.flowIntro}>
          <div className={styles.ballStage} aria-hidden="true">
            <div className={styles.pedestal}>
              <img src="/museum/steel-ball-packshot-cutout.png" alt="" />
            </div>
          </div>
          <div className={styles.flowCopy}>
            <span className={styles.flowLabel}>THE LOGIC</span>
            <p>Start with reality. Work out what it means. Then move.</p>
            <strong>The same object. Three different jobs.</strong>
          </div>
        </div>

        <div className={styles.stages}>
          {stages.map((stage) => (
            <a className={`${styles.stage} ${styles[stage.kind]}`} href={stage.href} key={stage.no}>
              <span className={styles.num}>{stage.no} / {stage.verb.replace(".","")}</span>
              <span className={styles.stageSequence} aria-hidden="true">
                <i className={stage.no === "01" ? styles.active : ""} />
                <i className={stage.no === "02" ? styles.active : ""} />
                <i className={stage.no === "03" ? styles.active : ""} />
              </span>
              <b className={styles.stageVerb}>{stage.verb}</b>
              <strong className={styles.stageProduct}>{stage.name}</strong>
              <p>{stage.line}</p>
              <small>{stage.detail}</small>
              <span className={styles.stagePrice}>{stage.price}</span>
            </a>
          ))}
        </div>
        <div className={styles.offerStrip} aria-label="Ways to work with ctrl+love">
          <a href="/pricing/decision-stress-test/"><span>01 / TEST A DECISION</span><strong>Decision Stress-Test™</strong><b>From €4,500 ↗</b></a>
          <a href="/pricing/on-call-room/"><span>02 / ONGOING DECISIONS</span><strong>On-Call Room™</strong><b>From €7,500 / month ↗</b></a>
          <a href="/pricing/kill-or-scale/"><span>03 / AN INITIATIVE ALREADY MOVING</span><strong>Kill or Scale™</strong><b>Stop, reshape or accelerate ↗</b></a>
        </div>
        <div className={followThrough.actions}><a className={followThrough.action} href="https://ctrl-love-room-key.lovable.app/">Explore the different ways in. ↗</a></div>
        <HandoverNote />
      </section>

      <section className={styles.section} id="instruments">
        <div className={styles.kicker}>Instruments for human judgment</div>
        <h2>Man-made machines.</h2>
        <p className={styles.instrumentInvite}>Every instrument begins with something we notice about human behaviour. Some become working tools. Others begin as questions we have not yet answered.</p>
        <div className={styles.featuredResearch}>
          {featuredInstruments.map((instrument) => (
            <article key={instrument.name} className={styles.researchInstrument} data-family={instrument.family}>
              <div className={styles.researchVisual}>
                {instrument.image ? (
                  <img src={instrument.image} alt={instrument.imageAlt || ""} loading="lazy" />
                ) : (
                  <div className={styles.researchReadout} aria-hidden="true">
                    <div className={styles.readoutHeader}><span>{instrument.name}</span><span>OPERATING INPUTS</span></div>
                    {instrument.readout?.map((channel) => (
                      <div className={styles.readoutRow} key={channel}><span>{channel}</span><i /></div>
                    ))}
                  </div>
                )}
              </div>
              <div className={styles.researchCopy}>
                <span className={styles.researchState}>{instrument.state}</span>
                <h3>{instrument.name}</h3>
                <p className={styles.researchQuestion}>{instrument.question}</p>
                <dl className={styles.researchSpecs}>
                  <div><dt>METHOD</dt><dd>{instrument.method}</dd></div>
                  <div><dt>LIMIT</dt><dd>{instrument.limit}</dd></div>
                </dl>
                <div className={styles.researchActions}>
                  <a href={instrument.href}>{instrument.action} ↗</a>
                  {instrument.inspectHref && <a className={styles.researchSecondary} href={instrument.inspectHref}>INSPECT 360° + SPECS ↗</a>}
                </div>
              </div>
            </article>
          ))}
        </div>
        <div className={styles.researchPrinciple}>
          <strong>Curiosity is not evidence.</strong>
          <p>We distinguish observations, hypotheses, related research and tested findings. An instrument must be able to tell us what would change our minds.</p>
        </div>
        <a className={styles.cabinetLink} href="/instruments/">Explore the full instrument room ↗</a>
      </section>

      <section className={styles.section} id="difference">
        <div className={styles.kicker}>ctrl+love / generic LLM</div>
        <h2>Same intelligence. Different machine.</h2>
        <div className={styles.compare}>
          <article>
            <h3>We make the answer defend itself.</h3>
            <ul><li>Designed opposition</li><li>Evidence, not confidence</li><li>Consequences and alternatives</li></ul>
          </article>
          <article>
            <h3>Another answer is not a decision.</h3>
            <ul><li>Helpful by default</li><li>More possibilities</li><li>Little reason to stop</li></ul>
          </article>
          <article className={styles.persona}>
            <h3>Not invented in bulk.</h3>
            <p>Personas handcrafted from observation. Each one brings a distinct point of view and a reason to disagree.</p>
            <span>OBSERVED, THEN DESIGNED.</span>
          </article>
        </div>
      </section>

      <section className={`${styles.section} ${styles.peopleSection}`} id="people">
        <div className={styles.kicker}>The intelligence behind the instruments</div>
        <h2>A room full of different ways to see.</h2>
        <div className={styles.peopleColumns} style={{gridTemplateColumns:"1fr"}}>
          <div className={styles.peoplePanel}>
            <div className={styles.peoplePanelHeading}>
              <span>01 / OBSERVED INTELLIGENCE</span>
              <h3>65+ personas. Meet {Math.min(18, homepageRoomPersonas.length)}.</h3>
              <p>Built from observation, not a demographic dropdown. Each has a particular memory, bias, instinct and something worth challenging.</p>
            </div>
            <div className={styles.peoplePortraits}>
              {homepageRoomPersonas.slice(0, 18).map((person) => (
                <a className={styles.peoplePortrait} key={person.id} href={`/room/${person.id}/`} style={{textDecoration:"none",color:"inherit"}}>
                  {person.portrait ? <img src={person.portrait} alt={person.name} loading="lazy" style={{objectPosition: person.portraitPosition || "center"}} /> : <span className={styles.facultyPending} aria-label="Portrait pending">{person.name.split(" ").map(part => part[0]).join("")}</span>}
                  <div><strong>{person.name}</strong><span>{person.role}</span></div>
                </a>
              ))}
            </div>
            <a className={styles.peopleAction} href="/room/">Explore the persona faculty ↗</a>
          </div>
        </div>
        <aside style={{display:"flex",alignItems:"center",gap:"20px",marginTop:"24px",padding:"16px",border:"1px solid currentColor"}}><img src="/ambassadors/portraits/010-flip-portrait-live-20260712.jpeg" alt="Flip, signal scout" loading="lazy" style={{width:"clamp(96px, 18vw, 180px)",aspectRatio:"1",objectFit:"cover"}} /><div><strong>Flip</strong><p>Signal scout · A real-world perspective, not a synthetic persona.</p></div></aside><p className={styles.peopleClosing}>Designed perspectives to challenge the obvious. Human judgment stays in charge.</p>
      </section>

      <section className={styles.section} id="cases">
        <div className={styles.kicker}>In practice</div>
        <h2>Out in the real world.</h2>
        <div className={styles.instrumentInvite} aria-label="Clients"><strong>GOOD COMPANY.</strong><ul style={{display:"flex",flexWrap:"wrap",gap:"0.5rem 1.5rem",listStyle:"none",padding:0,margin:"0.75rem 0",fontSize:"clamp(1.25rem, 2.5vw, 2rem)",fontWeight:700}}>{([["Comfora","https://comfora.nl/"],["BridgeFund","https://www.bridgefund.nl/"],["Holy Fools","https://holyfools.nl/"],["SIRE","https://sire.nl/"],["Luther Museum","https://luthermuseum.nl/"],["Impala","https://www.impalastudios.com/"]] as const).map(([client,url]) => <li key={client}>{url ? <a href={url} target="_blank" rel="noopener noreferrer" style={{textDecoration:"underline",textUnderlineOffset:4}}>{client} ↗</a> : client}</li>)}</ul><em>More to come.</em></div>
        <div className={styles.cases}>
          <article className={styles.caseHero}>
            <div className={styles.caseCopy}>
              <span className={styles.num}>01 / COMFORA</span>
              <h3>Nobody wanted a comfy chair. People just wanted their lives back.</h3>
              <p><b>That changed the brief.</b> The question was no longer “how do we sell comfort?” but “what does getting your life back look like in the wild?”</p>
              <p>A small cultural signal from Flip’s 4K+ Instagram world became an unexpected physical idea: a Comfora chair in hotel lobbies, where guests can sit, recharge and return to life.</p>
              <strong className={styles.impact}>4K+ Instagram signal → interpretation → synthetic perspective → unexpected physical route.</strong>
            </div>
            <div className={styles.comforaVisual}>
              <img className={styles.comforaBike} src="/home/comfora-bike.jpeg" alt="Woman riding a bicycle across a red steel bridge" />
              <div className={styles.flipInsert}>
                <img src="/ambassadors/portraits/010-flip-portrait-live-20260712.jpeg" alt="Flip, ctrl+love's lorikeet parrot" />
                <span>FLIP / SIGNAL SCOUT / 4K+</span>
              </div>
            </div>
          </article>

          <div className={styles.casePair}>
            <article className={styles.caseSmall} style={{background:"#ef9e86"}}>
              <span className={styles.num}>02 / HOLY FOOLS / CREATIVE TECHNOLOGY</span>
              <h3>We didn’t make a campaign for Holy Fools. We made tools for making campaigns.</h3>
              <p><b>Ten instruments. One production company. A different way of working.</b></p>
              <div className={styles.holyShowcase} aria-label="Four featured Holy Fools instruments">
                {([
                  ["01","DIRECTOR SEARCH","Find the person you didn’t know you were looking for.","#ef9e86","◎"],
                  ["02","HOLY DRIPPER","One interesting thing in. A month of useful trouble out.","#e4d6a4","⋮"],
                  ["03","HOLY SHIT!","A radar for cultural absurdities worth turning into work.","#d0d9e7","◉"],
                  ["04","WRONG DEPARTMENT™","Ask the wrong people. Discover unexpected creative possibilities.","#c6d6bd","↗"]
                ] as const).map(([number,name,description,color,symbol]) => (
                  <div className={styles.holyTool} key={name} style={{background:color}}>
                    <span className={styles.holyToolIndex}><span>{number} / HOLY TOOLS</span><span aria-hidden="true">{symbol}</span></span>
                    <h4>{name}</h4>
                    <p>{description}</p>
                  </div>
                ))}
              </div>
              <p>People direct. Machines generate. Four examples from a toolkit built with Holy Fools.</p>
              <a className={styles.cabinetLink} href="https://holyfools.nl/holy-tools/" target="_blank" rel="noopener noreferrer">Explore Holy Tools ↗</a>
            </article>
            <article className={styles.caseSmall}>
              <span className={styles.num}>03 / FITZROY / COLLABORATION</span>
              <h3>An object became an invitation.</h3>
              <p><b>Fitzroy’s Mischa used the steel-ball language to invite ctrl+love into a collaboration.</b></p>
              <p>The relationship was already there. <b>Then the object crossed over too.</b></p>
              <strong className={styles.impact}>Adoption, not applause.</strong>
              <div className={styles.fitzVisual}>
                <video className={styles.fitzVideo} autoPlay loop muted playsInline controls preload="metadata">
                  <source src="/home/fitzroy-steel-ball-clean.mp4" type="video/mp4" />
                </video>
                <span>FITZROY / STEEL BALL</span>
              </div>
            </article>
          </div>
        </div>
      </section>

      <section className={`${styles.section} ${styles.aboutSection}`} id="about">
        <div className={styles.about}>
          <h2>30 years advertising.<br/>8 years Apple.<br/>ADCN Hall of Fame.<br/>Then this.</h2>
          <div className={styles.aboutProfile}>
            <div className={styles.aboutPortraitFrame}>
              <img className={styles.aboutPortrait} src="/home/poppe-panda-portrait.jpeg" alt="Poppe van Pelt" />
            </div>
            <div className={styles.aboutBio}>
              <p><b>Poppe van Pelt</b><br/>Founder, ctrl+love</p>
              <p>Built after decades of watching good ideas get improved to death in rooms full of smart people.</p>
              <p className={styles.circle}>Built on observation, collaboration and the people who have been in the room. <a href="#people">Meet the perspectives ↗</a></p>
            </div>
          </div>
        </div>
      </section>

      <section className={styles.section} id="dispatches">
        <div className={styles.kicker}>Ideas tested in public</div>
        <h2>Notes.</h2>
        <p className={styles.instrumentInvite}>The ideas worth following, connected to the questions that made them matter.</p>
        <a className={styles.cabinetLink} href="/dispatches/">Read the notes ↗</a>
      </section>

      <section className={styles.section} id="press"><div className={styles.kicker}>Press office / editorial enquiries</div><h2>Press.</h2><div className={styles.pressPreview}><a href="/press/"><small>01 / THE PRACTICE</small><strong>What happens when we stop asking AI for more answers?</strong><span>Story angle ↗</span></a><a href="/press/"><small>02 / THE PERSON</small><strong>From advertising to instruments for human judgment.</strong><span>Founder profile ↗</span></a><a href="/press/"><small>03 / THE EXPERIMENT</small><strong>Meet Savannah. An AI colleague in development.</strong><span>Story angle ↗</span></a></div><p>Editorial story ideas and press materials, not published coverage.</p><a className={styles.cabinetLink} href="/press/">Explore the press office ↗</a></section>
      <section className={styles.final}>
        <div className={styles.kicker}>Enough explaining</div>
        <h2>Bring us something that matters.</h2>
        <img className={styles.finalBall} src="/museum/steel-ball-packshot-cutout.png" alt="" aria-hidden="true" />
        <a href="mailto:poppevanpelt@gmail.com?subject=I%20have%20something%20for%20ctrl%2Blove">Bring a real problem ↗</a>
      </section>

      <footer className={styles.footer}><span>ctrl+love · shortcut to reality</span><SavannahExit /></footer>
    </main>
  );
}
