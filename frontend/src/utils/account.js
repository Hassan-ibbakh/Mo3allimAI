// Compte local simplifié : tant qu'il n'y a pas de vrai backend
// d'authentification, on simule un compte stocké uniquement dans le
// localStorage de ce navigateur (pas sécurisé, pas partagé entre
// appareils — à remplacer par un vrai backend plus tard).

const ACCOUNT_KEY = 'mo3allimai_account'
// Session distincte du compte lui-meme : le compte reste enregistre apres
// une deconnexion (pour permettre de se reconnecter avec les memes
// identifiants), seule cette session est effacee. Une suppression de
// compte efface les deux.
const SESSION_KEY = 'mo3allimai_session_active'

export function saveAccount({ name, email, password, civility }) {
  // Un compte (et donc son profil, definitif) existe deja sur cet appareil :
  // on refuse d'en creer/ecraser un autre par-dessus. La seule facon d'en
  // recreer un avec un profil different est de supprimer explicitement le
  // compte existant au prealable (voir deleteAccount) -- une simple
  // deconnexion (logoutAccount) ne doit jamais suffire a contourner cela.
  if (getAccount()) {
    return null
  }
  const account = { name, email, password, civility, profile: null }
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account))
  return account
}

export function getAccount() {
  try {
    const raw = localStorage.getItem(ACCOUNT_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function verifyLogin(email, password) {
  const account = getAccount()
  if (!account) return null
  return account.email === email && account.password === password ? account : null
}

export function setAccountProfile(profile) {
  const account = getAccount()
  if (!account) return null
  // Le profil est definitif une fois choisi : un compte ne doit jamais
  // pouvoir basculer entre "apprenant" et "enseignant". Si un profil est
  // deja enregistre, on l'ignore et on renvoie le compte tel quel (protege
  // contre un retour arriere ou un appel direct qui tenterait de l'ecraser).
  if (account.profile) {
    return account
  }
  const updated = { ...account, profile }
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(updated))
  return updated
}

export function startSession() {
  localStorage.setItem(SESSION_KEY, '1')
}

export function isSessionActive() {
  return localStorage.getItem(SESSION_KEY) === '1'
}

// Deconnexion : le compte reste enregistre (email/mot de passe toujours
// valides pour se reconnecter via Login), seule la session active est
// effacee -- l'utilisateur devra repasser par /login.
export function logoutAccount() {
  localStorage.removeItem(SESSION_KEY)
}

// Suppression definitive : efface le compte ET la session, pour permettre
// d'en creer un autre avec un profil different (un compte = un profil).
export function deleteAccount() {
  localStorage.removeItem(ACCOUNT_KEY)
  localStorage.removeItem(SESSION_KEY)
}
