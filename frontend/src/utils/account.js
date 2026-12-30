// Compte local simplifié : tant qu'il n'y a pas de vrai backend
// d'authentification, le compte est stocké uniquement dans le localStorage
// de ce navigateur (non partagé entre appareils — à remplacer par un vrai
// backend plus tard).
//
// Le mot de passe n'est jamais stocké en clair : on conserve seulement un
// hachage SHA-256 salé (Web Crypto). Ce n'est pas une protection face à un
// attaquant qui a déjà accès au navigateur, mais cela évite d'exposer le mot
// de passe (souvent réutilisé ailleurs) à quiconque lit le localStorage.

const ACCOUNT_KEY = 'mo3allimai_account'
// Session distincte du compte lui-même : le compte reste enregistré après
// une déconnexion (pour permettre de se reconnecter avec les mêmes
// identifiants), seule cette session est effacée. Une suppression de
// compte efface les deux.
const SESSION_KEY = 'mo3allimai_session_active'

export const MIN_PASSWORD_LENGTH = 8

function toHex(buffer) {
  return Array.from(new Uint8Array(buffer), (b) => b.toString(16).padStart(2, '0')).join('')
}

function randomSalt() {
  // getRandomValues est disponible même hors contexte sécurisé
  const bytes = new Uint8Array(16)
  crypto.getRandomValues(bytes)
  return toHex(bytes)
}

// SHA-256 en JavaScript pur : crypto.subtle n'existe que dans un contexte
// sécurisé (HTTPS ou localhost). Ce repli évite de bloquer l'inscription si
// le site est ouvert en HTTP via l'adresse IP du réseau local.
function sha256Fallback(bytes) {
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ])
  const H = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ])
  const bitLength = bytes.length * 8
  const padded = new Uint8Array(Math.ceil((bytes.length + 9) / 64) * 64)
  padded.set(bytes)
  padded[bytes.length] = 0x80
  const view = new DataView(padded.buffer)
  view.setUint32(padded.length - 8, Math.floor(bitLength / 2 ** 32))
  view.setUint32(padded.length - 4, bitLength >>> 0)
  const W = new Uint32Array(64)
  const rotr = (x, n) => (x >>> n) | (x << (32 - n))
  for (let offset = 0; offset < padded.length; offset += 64) {
    for (let i = 0; i < 16; i++) W[i] = view.getUint32(offset + i * 4)
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3)
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10)
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0
    }
    let [a, b, c, d, e, f, g, h] = H
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) >>> 0
      const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0
      h = g; g = f; f = e; e = (d + t1) >>> 0
      d = c; c = b; b = a; a = (t1 + t2) >>> 0
    }
    H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h
  }
  const out = new DataView(new ArrayBuffer(32))
  H.forEach((v, i) => out.setUint32(i * 4, v))
  return out.buffer
}

async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(`${salt}:${password}`)
  const digest = globalThis.crypto?.subtle
    ? await crypto.subtle.digest('SHA-256', data)
    : sha256Fallback(data)
  return toHex(digest)
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase()
}

function writeAccount(account) {
  localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account))
}

export async function saveAccount({ name, email, password, civility }) {
  // Un compte (et donc son profil, définitif) existe déjà sur cet appareil :
  // on refuse d'en créer/écraser un autre par-dessus. La seule façon d'en
  // recréer un avec un profil différent est de supprimer explicitement le
  // compte existant au préalable (voir deleteAccount) — une simple
  // déconnexion (logoutAccount) ne doit jamais suffire à contourner cela.
  if (getAccount()) {
    return null
  }
  const salt = randomSalt()
  const account = {
    name,
    email: normalizeEmail(email),
    civility,
    profile: null,
    salt,
    passwordHash: await hashPassword(password, salt),
  }
  writeAccount(account)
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

export async function verifyLogin(email, password) {
  const account = getAccount()
  if (!account || normalizeEmail(account.email) !== normalizeEmail(email)) return null

  // Ancien format (mot de passe en clair) : on le vérifie une dernière fois
  // puis on le remplace aussitôt par un hachage salé.
  if (typeof account.password === 'string' && !account.passwordHash) {
    if (account.password !== password) return null
    const salt = randomSalt()
    const migrated = { ...account, salt, passwordHash: await hashPassword(password, salt) }
    delete migrated.password
    writeAccount(migrated)
    return migrated
  }

  if (!account.salt || !account.passwordHash) return null
  const hash = await hashPassword(password, account.salt)
  return hash === account.passwordHash ? account : null
}

export function setAccountProfile(profile) {
  const account = getAccount()
  if (!account) return null
  // Le profil est définitif une fois choisi : un compte ne doit jamais
  // pouvoir basculer entre "apprenant" et "enseignant". Si un profil est
  // déjà enregistré, on l'ignore et on renvoie le compte tel quel (protégé
  // contre un retour arrière ou un appel direct qui tenterait de l'écraser).
  if (account.profile) {
    return account
  }
  const updated = { ...account, profile }
  writeAccount(updated)
  return updated
}

export function startSession() {
  localStorage.setItem(SESSION_KEY, '1')
}

export function isSessionActive() {
  return localStorage.getItem(SESSION_KEY) === '1'
}

// Déconnexion : le compte reste enregistré (email/mot de passe toujours
// valides pour se reconnecter via Login), seule la session active est
// effacée — l'utilisateur devra repasser par /login.
export function logoutAccount() {
  localStorage.removeItem(SESSION_KEY)
}

// Suppression définitive : efface le compte ET la session, pour permettre
// d'en créer un autre avec un profil différent (un compte = un profil).
export function deleteAccount() {
  localStorage.removeItem(ACCOUNT_KEY)
  localStorage.removeItem(SESSION_KEY)
}
