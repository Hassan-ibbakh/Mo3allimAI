import './Team.css'
import Icon from './Icon'

// Les images sont dans public/images : on passe par BASE_URL car l'app est servie sous /app/
const img = (name) => `${import.meta.env.BASE_URL}images/${name}`

const supervisor = {
  name: 'Nabil EL MOUTAWAKIL EL ALAMI',
  role: 'Encadrant du projet',
  photo: img('nabil.jpeg'),
  titles: [
    { title: 'CEO', org: 'M2N Link Solutions', url: 'https://m2nlinksolutions.com' },
    { title: 'President of', org: 'AMIIA', url: 'https://www.amiia.ma/' },
  ],
}

const partners = [
  {
    name: 'Université Ibn Tofaïl',
    location: 'Kénitra, Maroc',
    logo: img('univ.jpeg'),
    url: 'https://www.uit.ac.ma/',
    description: 'Partenaire académique du projet Mo3allimAI',
  },
]

function Team() {
  return (
    <section id="equipe" className="team section-padding">
      <div className="team__shape team__shape--1"></div>
      <div className="team__shape team__shape--2"></div>

      <div className="container team__container">
        <div className="team__header">
          <span className="team__label">Encadrement & Partenaires</span>
          <h2 className="team__title">
            Ils accompagnent{' '}
            <span className="text-gradient">Mo3allimAI</span>
          </h2>
          <p className="team__description">
            Un projet encadré par des professionnels engagés et soutenu
            par l'Université Ibn Tofaïl.
          </p>
        </div>

        {/* Encadrant */}
        <article className="team__supervisor">
          <div className="team__supervisor-photo-wrap">
            <div className="team__supervisor-ring"></div>
            <img
              src={supervisor.photo}
              alt={`Photo de ${supervisor.name}`}
              className="team__supervisor-photo"
              loading="lazy"
            />
          </div>

          <div className="team__supervisor-content">
            <span className="team__supervisor-role"><Icon name="graduation" /> {supervisor.role}</span>
            <h3 className="team__supervisor-name">{supervisor.name}</h3>
            <ul className="team__supervisor-titles">
              {supervisor.titles.map(({ title, org, url }) => (
                <li key={org} className="team__supervisor-title">
                  <span className="team__supervisor-title-dot"></span>
                  <span>
                    {title}{title.endsWith('of') ? ' ' : ', '}
                    {url ? (
                      <a href={url} target="_blank" rel="noopener noreferrer" className="team__supervisor-link">
                        {org}
                        <span aria-hidden="true"> ↗</span>
                      </a>
                    ) : (
                      <strong>{org}</strong>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </article>

        {/* Partenaires */}
        <div className="team__partners">
          <div className="team__partners-heading">
            <span className="team__partners-line"></span>
            <span>Nos partenaires</span>
            <span className="team__partners-line"></span>
          </div>

          <div className="team__partners-list">
            {partners.map((partner) => (
              <a
                key={partner.name}
                href={partner.url}
                target="_blank"
                rel="noopener noreferrer"
                className="team__partner"
              >
                <div className="team__partner-logo-wrap">
                  <img
                    src={partner.logo}
                    alt={`Logo ${partner.name}`}
                    className="team__partner-logo"
                    loading="lazy"
                  />
                </div>
                <div className="team__partner-info">
                  <strong>{partner.name}</strong>
                  <span>{partner.location}</span>
                  <small>{partner.description}</small>
                  <em className="team__partner-visit">Visiter le site ↗</em>
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

export default Team
