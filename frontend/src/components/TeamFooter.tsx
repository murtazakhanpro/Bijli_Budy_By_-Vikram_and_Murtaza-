/** The two builders of Bijli Buddy, from their public GitHub profiles. Equal contribution. */
const TEAM = [
  {
    name: "Vikram Singh",
    handle: "vikramdotcom",
    role: "I build web apps & AI stuff",
    avatar: "https://avatars.githubusercontent.com/u/163000375?v=4",
    links: [
      { label: "GitHub", url: "https://github.com/vikramdotcom" },
      { label: "LinkedIn", url: "https://www.linkedin.com/in/vikramdotcom" },
      { label: "X", url: "https://x.com/vikrambuilds" },
      { label: "Website", url: "https://vikrambuilds.site" },
    ],
  },
  {
    name: "Ghulam Murtaza Khan",
    handle: "murtazakhanpro",
    role: "AI & ML Systems Engineer · Karachi, Pakistan",
    avatar: "https://avatars.githubusercontent.com/u/238642252?v=4",
    links: [
      { label: "GitHub", url: "https://github.com/murtazakhanpro" },
      { label: "LinkedIn", url: "https://www.linkedin.com/in/murtazakhanworld" },
      { label: "X", url: "https://x.com/murtazakhanpro" },
      { label: "Website", url: "https://www.murtazaalikhan.com" },
    ],
  },
];

export default function TeamFooter() {
  return (
    <section className="team" aria-labelledby="team-title">
      <div className="team-head">
        <h2 id="team-title">Built by Vikram &amp; Murtaza</h2>
        <span className="team-equal">⚡ Equal contribution · 50 / 50</span>
      </div>
      <div className="team-grid">
        {TEAM.map((m) => (
          <article className="team-card" key={m.handle}>
            <img src={m.avatar} alt={m.name} width={64} height={64} loading="lazy" />
            <div className="team-info">
              <h3>{m.name}</h3>
              <p className="team-handle">@{m.handle}</p>
              <p className="team-role">{m.role}</p>
              <ul className="team-links">
                {m.links.map((l) => (
                  <li key={l.label}><a href={l.url} target="_blank" rel="noopener noreferrer">{l.label}</a></li>
                ))}
              </ul>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
