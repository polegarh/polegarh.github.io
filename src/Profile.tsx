const EXPERIENCE = [
  {
    org: 'Cypris AI',
    roles: [{ title: 'Senior Software Engineer', when: 'Mar 2025 – now', where: 'New York' }],
    note: 'Building autonomous research agents and the search infrastructure behind them.',
  },
  {
    org: 'Total Expert',
    roles: [
      { title: 'Senior Software Engineer', when: 'Oct 2023 – Mar 2025', where: 'Minneapolis' },
      { title: 'Software Engineer', when: 'Dec 2020 – Oct 2023', where: 'Minneapolis' },
    ],
  },
  {
    org: 'Gumroad',
    roles: [{ title: 'Investor', when: 'Sep 2021' }],
  },
  {
    org: 'CNA Insurance',
    roles: [{ title: 'Software Engineer', when: 'Aug 2019 – Dec 2020', where: 'Chicago' }],
    note: 'Shipped a low-latency billing portal and Spring Boot / PostgreSQL services, test-first.',
  },
]

const SIDE_PROJECTS = [
  {
    name: 'Photo picker that roasts my friends',
    body: 'A vision model picks my best photos, writes a caption roasting whoever is in them, and posts to Instagram.',
  },
  {
    name: 'Agentic trading desk',
    body: 'Claude researches and places trades on Robinhood, controlled from Telegram.',
  },
]

const FACTS = [
  ['Day job', 'Senior engineer at Cypris AI—building autonomous research agents.'],
  ['Side quest', 'Founding Budget & Chill.'],
  ['Leadership', 'Coaching sports teams. Honestly, more than any job.'],
  ['Pet peeve', 'Meetings that could have been a decision.'],
  ['Fluent in', 'English, Russian, and roasting friends on IG (an AI does it now).'],
  ['Happy place', '90 °C, felt hat on, phone outside.'],
]

const ELSEWHERE = [
  {
    href: 'https://olegpuchkov.substack.com/',
    kicker: 'Writing',
    name: 'Substack',
    handle: 'olegpuchkov.substack.com',
    body: 'Thoughts, stories, and side projects—straight to your inbox.',
    cta: 'Subscribe',
  },
  {
    href: 'https://medium.com/@PuchkovOleg',
    kicker: 'Archive',
    name: 'Medium',
    handle: '@PuchkovOleg',
    body: 'Older engineering posts from earlier in my career.',
    cta: 'Read',
  },
  {
    href: 'https://github.com/polegarh',
    kicker: 'Code',
    name: 'GitHub',
    handle: '@polegarh',
    body: 'Public repos, experiments, and the live-weather WebGL glass behind this site.',
    cta: 'Browse',
  },
]

export default function Profile() {
  return (
    <div className="pf">
      <section id="work" className="pf-feature" aria-labelledby="pf-feature-title">
        <p className="pf-kicker">Latest project</p>
        <h2 id="pf-feature-title" className="pf-feature__title">
          <a href="https://budgetchill.app" target="_blank" rel="noopener">
            Budget <em>&amp;</em> Chill
          </a>
        </h2>
        <p className="pf-feature__lede">Splitwise + Copilot combined—and a lot more intuitive.</p>
        <div className="pf-feature__cols">
          <p>
            I built it because I don’t understand why splitting payments should be so damn hard. Swipe to approve
            charges, split with friends in a tap, and know where your money goes—on iPhone and the web.
          </p>
          <p>
            Also part of the experiment: I run the company like an autonomous Dunder Mifflin office, staffed with AI
            agents while I set the direction.
          </p>
        </div>
        <a className="pf-btn" href="https://budgetchill.app" target="_blank" rel="noopener">
          budgetchill.app <span aria-hidden="true">↗</span>
        </a>
      </section>

      <section className="pf-block" aria-labelledby="pf-about">
        <h2 id="pf-about" className="pf-h">About</h2>
        <div>
          <div className="pf-prose">
            <p>
              I build production AI systems end to end. <em>From New York.</em>
            </p>
            <p>
              Data pipelines, backend, frontend—mostly where real users and revenue are on the line. Product-minded
              generalist who likes directing systems and shipping fast.
            </p>
          </div>
          <dl className="pf-fun">
            {FACTS.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="pf-block" aria-labelledby="pf-elsewhere">
        <h2 id="pf-elsewhere" className="pf-h">Elsewhere</h2>
        <ul className="pf-elsewhere">
          {ELSEWHERE.map((l) => (
            <li key={l.name}>
              <a href={l.href} target="_blank" rel="noopener">
                <span className="pf-elsewhere__kicker">{l.kicker}</span>
                <span className="pf-elsewhere__name">{l.name}</span>
                <span className="pf-elsewhere__handle">{l.handle}</span>
                <span className="pf-elsewhere__body">{l.body}</span>
                <span className="pf-elsewhere__cta">
                  {l.cta} <span aria-hidden="true">↗</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </section>

      <section className="pf-block" aria-labelledby="pf-side">
        <h2 id="pf-side" className="pf-h">Also building</h2>
        <ul className="pf-cards">
          {SIDE_PROJECTS.map((p) => (
            <li key={p.name} className="pf-card">
              <h3>{p.name}</h3>
              <p>{p.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="pf-block" aria-labelledby="pf-exp">
        <h2 id="pf-exp" className="pf-h">Experience</h2>
        <ol className="pf-exp">
          {EXPERIENCE.map((e) => (
            <li key={e.org}>
              <h3>{e.org}</h3>
              {e.roles.map((r) => (
                <p key={r.title + r.when} className="pf-exp__role">
                  <span>{r.title}</span>
                  <span className="pf-exp__meta">
                    {r.when}
                    {r.where ? ` · ${r.where}` : ''}
                  </span>
                </p>
              ))}
              {e.note && <p className="pf-exp__note">{e.note}</p>}
            </li>
          ))}
        </ol>
      </section>

      <section className="pf-block pf-facts" aria-label="Education and skills">
        <div>
          <h2 id="pf-edu" className="pf-h">Education</h2>
          <p>DePaul University<br /><span className="pf-soft">BS, Computer Science</span></p>
          <p>Linköping University<br /><span className="pf-soft">BBA, Project Management</span></p>
        </div>
        <div>
          <h2 id="pf-tools" className="pf-h">Toolbox</h2>
          <p>AWS · C# · Vue.js · Java · Python · Spring Boot</p>
          <p>Certified Kubernetes Application Developer (CKAD)</p>
          <p className="pf-soft">English and Russian, both native</p>
        </div>
      </section>

      <footer className="pf-foot">
        <p className="pf-foot__title">
          Say <em>hi.</em>
        </p>
        <ul className="pf-links">
          <li><a href="mailto:polegarh@gmail.com">Email</a></li>
          <li><a href="https://www.linkedin.com/in/puchkovoleg" target="_blank" rel="noopener">LinkedIn</a></li>
          <li><a href="https://github.com/polegarh" target="_blank" rel="noopener">GitHub</a></li>
          <li><a href="https://olegpuchkov.substack.com/" target="_blank" rel="noopener">Substack</a></li>
          <li><a href="https://medium.com/@PuchkovOleg" target="_blank" rel="noopener">Medium</a></li>
          <li><a href="https://budgetchill.app" target="_blank" rel="noopener">Budget &amp; Chill</a></li>
        </ul>
        <p className="pf-soft">© Oleg Puchkov · New York</p>
      </footer>
    </div>
  )
}
