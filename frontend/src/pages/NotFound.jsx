import { Link } from 'react-router-dom'
import './NotFound.css'

function NotFound() {
  return (
    <main className="notfound">
      <div className="notfound__card">
        <span className="notfound__logo">م</span>
        <p className="notfound__code">404</p>
        <h1 className="notfound__title">Page introuvable</h1>
        <p className="notfound__text">
          La page que vous cherchez n'existe pas ou a été déplacée.
        </p>
        <Link to="/" className="notfound__btn">← Retour à l'accueil</Link>
      </div>
    </main>
  )
}

export default NotFound
