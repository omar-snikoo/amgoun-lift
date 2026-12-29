'use strict'

const root = document.documentElement
const one = (selector, parent = document) => parent.querySelector(selector)
const all = (selector, parent = document) => [...parent.querySelectorAll(selector)]
const language = one('#language')
const menu = one('#menu')
const toggle = one('.hamburger')
const form = one('#devis')
const error = one('#error')
const gallery = one('.gallery')
const photos = all('a', gallery)
const dialog = one('dialog')
let languageCode = 'fr'
let currentPhoto = 0

// Conserver le texte français du document, y compris les libellés d’accessibilité.
const bindings = []
const attributes = { t: 'textContent', label: 'aria-label', alt: 'alt', title: 'title' }
for (const [data, property] of Object.entries(attributes)) {
  for (const node of all('[data-' + data + ']')) {
    const key = node.dataset[data]
    translations.fr[key] = node.dataset.fr ?? (property === 'textContent' ? node.textContent : node.getAttribute(property))
    bindings.push({ node, property, key })
  }
}
const description = one('meta[name="description"]')
translations.fr.title = one('title').dataset.fr ?? document.title
translations.fr.description = description.dataset.fr ?? description.content

function setLanguage(code) {
  languageCode = code
  const text = translations[code]
  root.lang = code
  root.dir = code === 'ar' ? 'rtl' : 'ltr'
  language.value = code
  one('#language-code').textContent = code.toUpperCase()
  for (const { node, property, key } of bindings) {
    if (property === 'textContent') node.textContent = text[key]
    else node.setAttribute(property, text[key])
  }
  document.title = text.title
  description.content = text.description
  for (const key of ['title', 'description', 'locale']) one('meta[property="og:' + key + '"]').content = text[key]
  for (const link of all('[data-service]')) {
    link.setAttribute('aria-label', text.reach + ' – ' + text[link.dataset.service])
  }
  const alternate = one('link[hreflang="' + code + '"]')
  if (alternate && one('link[rel="canonical"]')) {
    one('link[rel="canonical"]').href = alternate.href
    one('meta[property="og:url"]').content = alternate.href
  }
  const map = one('iframe')
  const url = new URL(map.src)
  if (url.searchParams.get('hl') !== code) {
    url.searchParams.set('hl', code)
    map.src = url.href
  }
  if (error.dataset.key) error.textContent = text[error.dataset.key]
  if (statusBox.dataset.state) quoteStatus(statusBox.dataset.state, statusBox.dataset.ref)
  updateControls()
  updateActiveLink()
}

const supported = ['fr', 'ar', 'en']
const staticPages = Boolean(one('link[hreflang="ar"]'))
function languageFromURL() {
  const requested = new URLSearchParams(location.search).get('lang')
  if (supported.includes(requested)) return requested
  const filename = location.pathname.split('/').pop()
  if (staticPages && filename) {
    if (filename === 'ar.html') return 'ar'
    if (filename === 'en.html') return 'en'
    return 'fr'
  }
  let preferred
  try { preferred = localStorage.getItem('amgoun-language') } catch { /* Stockage facultatif */ }
  return supported.includes(preferred) ? preferred : 'fr'
}

function updateLanguageURL(code) {
  const url = new URL(location.href)
  if (staticPages) {
    const filename = code === 'fr' ? 'index.html' : code + '.html'
    url.pathname = new URL(filename, url).pathname
    url.searchParams.delete('lang')
  } else {
    url.searchParams.set('lang', code)
  }
  if (url.href !== location.href) history.replaceState(null, '', url)
}
language.addEventListener('change', () => {
  const code = language.value
  try { localStorage.setItem('amgoun-language', code) } catch { /* Navigation privée */ }
  setLanguage(code)
  updateLanguageURL(code)
  setMenu(false)
})
window.addEventListener('popstate', () => {
  const code = languageFromURL()
  if (code !== languageCode) setLanguage(code)
})

function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open))
  menu.classList.toggle('open', open)
}
toggle.addEventListener('click', () => {
  const open = !menu.classList.contains('open')
  setMenu(open)
  if (open) one('a', menu).focus({ preventScroll: true })
})
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) setMenu(false)
})
document.addEventListener('focusin', event => {
  if (!menu.contains(event.target) && !toggle.contains(event.target)) setMenu(false)
})
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menu.classList.contains('open')) {
    setMenu(false)
    toggle.focus()
  }
})
const navLinks = all('a:not(.button)', menu)
const sections = all('main > section[id]')
function updateActiveLink() {
  const threshold = Math.max(120, Math.min(window.innerHeight * 0.36, 300))
  const current = sections.filter(section => section.getBoundingClientRect().top <= threshold).pop() || sections[0]
  for (const link of navLinks) {
    if (link.hash === '#' + current.id) link.setAttribute('aria-current', 'location')
    else link.removeAttribute('aria-current')
  }
}
window.addEventListener('scroll', updateActiveLink, { passive: true })
window.addEventListener('resize', () => {
  if (toggle.offsetWidth === 0) setMenu(false)
  updateControls()
  updateActiveLink()
})

// Galerie à défilement natif, accessible aussi au clavier.
function updateControls() {
  const distance = Math.abs(gallery.scrollLeft)
  one('.controls .previous').disabled = distance < 2
  one('.controls .next').disabled = distance + gallery.clientWidth >= gallery.scrollWidth - 2
}
gallery.addEventListener('scroll', updateControls, { passive: true })
function direction() { return root.dir === 'rtl' ? -1 : 1 }
for (const button of all('.controls button')) {
  button.addEventListener('click', () => {
    const step = photos[1].offsetLeft - photos[0].offsetLeft
    const count = Math.max(1, Math.round(gallery.clientWidth / Math.abs(step)))
    gallery.scrollBy({ left: step * count * (button.classList.contains('next') ? 1 : -1) })
  })
}
function showPhoto(index) {
  currentPhoto = (index + photos.length) % photos.length
  const link = photos[currentPhoto]
  const image = one('img', dialog)
  image.src = link.href
  image.alt = one('img', link).alt
  one('#caption').textContent = image.alt
}
photos.forEach((link, index) => {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return
    event.preventDefault()
    showPhoto(index)
    dialog.showModal()
  })
})
one('.close', dialog).addEventListener('click', () => dialog.close())
one('.previous', dialog).addEventListener('click', () => showPhoto(currentPhoto - 1))
one('.next', dialog).addEventListener('click', () => showPhoto(currentPhoto + 1))
dialog.addEventListener('click', event => {
  if (event.target === dialog || event.target === one('.viewer')) dialog.close()
})
dialog.addEventListener('keydown', event => {
  if (event.key === 'ArrowLeft') showPhoto(currentPhoto - direction())
  if (event.key === 'ArrowRight') showPhoto(currentPhoto + direction())
})
let touchStart
dialog.addEventListener('touchstart', event => {
  touchStart = event.touches.length === 1 ? event.touches[0] : null
}, { passive: true })
dialog.addEventListener('touchend', event => {
  if (!touchStart) return
  const dx = touchStart.clientX - event.changedTouches[0].clientX
  const dy = touchStart.clientY - event.changedTouches[0].clientY
  if (Math.abs(dx) > Math.max(45, Math.abs(dy))) showPhoto(currentPhoto + Math.sign(dx) * direction())
  touchStart = null
}, { passive: true })

// Seul le lien public du déploiement Google est utilisé ici. Aucun identifiant de feuille.
const endpoint = form.dataset.endpoint || ''
const online = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint)
const waPanel = one('#wa-quote')
const waButton = one('#wa-send')
const sendButton = one('#quote-send')
const statusBox = one('#quote-status')
const quoteFields = all('.form-fields input, .form-fields select, .form-fields textarea', form)
let busy = false
let pending = null

function quoteStatus(state = '', id = '') {
  statusBox.dataset.state = state
  statusBox.dataset.ref = id
  statusBox.textContent = state ? translations[languageCode][state] : ''
  if (id) {
    const ref = document.createElement('bdi')
    ref.dir = 'ltr'
    ref.textContent = id.slice(0, 8).toUpperCase()
    statusBox.append(ref)
  }
  waPanel.hidden = online && state !== 'uncertain' && state !== 'rejected'
}

function clearError() {
  const field = one('[aria-invalid]', form)
  if (field) {
    field.removeAttribute('aria-invalid')
    field.removeAttribute('aria-describedby')
  }
  delete error.dataset.key
  error.textContent = ''
  if (!busy && statusBox.dataset.state === 'received') quoteStatus()
}
form.addEventListener('input', clearError)
for (const link of all('[data-service]')) {
  link.addEventListener('click', () => {
    if (busy) return
    form.elements.service.value = link.dataset.service
    clearError()
  })
}

function normalizeDigits(value) {
  return value.replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15))
}
function validationError(field) {
  const value = field.value.trim()
  if (field.required && !value) return 'required'
  if (field.type === 'tel') {
    const number = normalizeDigits(value).replace(/[ ().-]/g, '')
    if (!/^\+?[0-9]{9,15}$/.test(number)) return 'invalidPhone'
  }
  if (field.type === 'email' && !field.validity.valid) return 'invalidEmail'
}

function openWhatsApp(data) {
  const text = translations[languageCode]
  const lines = [text.greeting, '']
  for (const [key, raw] of data) {
    if (!raw) continue
    let value = key === 'service' ? text[raw] : raw
    if (key === 'phone' && root.dir === 'rtl') value = '\u2066' + value + '\u2069'
    lines.push(text[key] + ' : ' + value)
  }
  const url = new URL(one('.floating').href)
  url.searchParams.set('text', lines.join('\n'))
  window.open(url.href, '_blank', 'noopener,noreferrer')
}

function requestId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return [...bytes].map(n => n.toString(16).padStart(2, '0')).join('')
}

async function sendQuote(data) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 30000)
  busy = true
  for (const field of [...quoteFields, sendButton, waButton]) field.disabled = true
  form.setAttribute('aria-busy', 'true')
  quoteStatus('sending')
  try {
    // Conserver la référence en mémoire si la connexion coupe après l'enregistrement.
    const fingerprint = data.toString()
    if (pending?.fingerprint !== fingerprint) pending = { fingerprint, id: requestId() }
    data.set('id', pending.id)
    data.set('lang', languageCode)
    data.set('website', form.elements.website.value)
    const res = await fetch(endpoint, {
      method: 'POST', body: data, credentials: 'omit', redirect: 'follow',
      referrerPolicy: 'no-referrer', signal: controller.signal
    })
    if (!res.ok) throw Error('HTTP')
    const result = await res.json()
    if (result.ok !== true || result.id !== pending.id) {
      quoteStatus(result.error === 'invalid' ? 'rejected' : 'uncertain')
      return
    }
    form.reset()
    quoteStatus('received', pending.id)
    pending = null
  } catch {
    quoteStatus('uncertain')
  } finally {
    clearTimeout(timer)
    for (const field of [...quoteFields, sendButton, waButton]) field.disabled = false
    form.removeAttribute('aria-busy')
    busy = false
  }
}

form.addEventListener('submit', event => {
  event.preventDefault()
  if (busy) return
  clearError()
  const data = new URLSearchParams()
  for (const field of quoteFields) {
    const reason = validationError(field)
    if (reason) {
      field.after(error)
      error.dataset.key = reason
      error.textContent = translations[languageCode][reason]
      field.setAttribute('aria-invalid', 'true')
      field.setAttribute('aria-describedby', 'error')
      field.focus()
      return
    }
    const value = field.value.trim()
    data.set(field.name, field.name === 'phone' ? normalizeDigits(value) : value)
  }
  if (!online || (event.submitter === waButton && !waPanel.hidden)) openWhatsApp(data)
  else sendQuote(data)
})
one('#online-quote').hidden = !online
waPanel.hidden = online
waButton.disabled = false
sendButton.disabled = !online
one('#year').textContent = new Date().getFullYear()
setLanguage(languageFromURL())
if (staticPages && (languageCode !== 'fr' || location.search.includes('lang='))) {
  updateLanguageURL(languageCode)
}

