// Produit trois pages HTML autonomes à partir du modèle français et des traductions.
import { cp, mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import translations from './js/translations.js'

function validateDomain(value) {
  if (value === undefined) return null
  const url = URL.canParse(value) ? new URL(value) : null
  if (!url || url.protocol !== 'https:' || url.pathname !== '/' || url.search || url.hash || url.username || url.password) {
    throw new Error('Indiquez la racine du domaine HTTPS sans paramètres ni identifiants.')
  }
  return url.origin + '/'
}

const home = validateDomain(process.argv[2])
const source = fileURLToPath(new URL('.', import.meta.url))
const template = await readFile(join(source, 'index.html'), 'utf8')
const pages = { fr: 'index.html', ar: 'ar.html', en: 'en.html' }
const address = lang => home ? home + (lang === 'fr' ? '' : pages[lang]) : pages[lang]
const languages = Object.keys(pages)
const escape = text => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')

// Chaque élément traduit contient un texte simple ou un seul attribut traduit.
// data-fr permet de revenir au français instantanément, même depuis ar.html ou en.html.
function translatePage(html, lang) {
  const text = translations[lang]
  function value(key) {
    if (!text[key]) throw new Error('Traduction manquante en ' + lang + ' pour ' + key)
    return escape(text[key])
  }
  const attributes = { label: 'aria-label', alt: 'alt', title: 'title' }
  return html
    .replace('<html lang="fr" dir="ltr">', '<html lang="' + lang + '" dir="' + (lang === 'ar' ? 'rtl' : 'ltr') + '">')
    .replace(/<title>([^<]+)<\/title>/, (_, fr) => '<title data-fr="' + fr.replaceAll('"', '&quot;') + '">' + value('title') + '</title>')
    .replace(/<meta name="description" content="([^"]*)">/, (_, fr) =>
      '<meta name="description" data-fr="' + fr + '" content="' + value('description') + '">')
    .replace(/(<meta property="og:(title|description|locale)" content=")[^"]*"/g,
      (_, start, key) => start + value(key) + '"')
    .replace(/(<[^<>]*\sdata-t="([^"]+)"[^<>]*)>([^<]*)/g, (_, tag, key, fr) => {
      if (!fr) throw new Error('Texte simple attendu pour ' + key)
      return tag + ' data-fr="' + fr.replaceAll('"', '&quot;') + '">' + value(key)
    })
    .replace(/<[^<>]*\sdata-(label|alt|title)="([^"]+)"[^<>]*>/g, (tag, kind, key) => {
      const attr = attributes[kind]
      const pattern = new RegExp(' ' + attr + '="([^"]*)"')
      if (!pattern.test(tag)) throw new Error('Attribut manquant pour ' + key)
      return tag.replace(pattern, (_, fr) => ' ' + attr + '="' + value(key) + '" data-fr="' + fr + '"')
    })
    .replace('id="language-code" aria-hidden="true">FR', 'id="language-code" aria-hidden="true">' + lang.toUpperCase())
    .replace('<option value="' + lang + '" lang=', '<option selected value="' + lang + '" lang=')
    .replace('&amp;hl=fr&amp;', '&amp;hl=' + lang + '&amp;')
}

function render(lang) {
  const tags = languages.map(code =>
    '<link rel="alternate" hreflang="' + code + '" href="' + address(code) + '">')
  tags.push('<link rel="alternate" hreflang="x-default" href="' + address('fr') + '">')
  let html = lang === 'fr' ? template : translatePage(template, lang)
  if (lang === 'ar') html = html.replace('dm-sans-latin-wght.woff2', 'tajawal-arabic-700.woff2')
  html = html.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/, (_, start, json, end) => {
    const business = JSON.parse(json)
    if (home) business.url = home
    if (lang !== 'fr') {
      const copy = translations[lang]
      business.slogan = copy.slogan1 + ' ' + copy.slogan2
      business.hasOfferCatalog.name = copy.eyebrow
      const services = ['maintenance', 'depannage', 'reparation', 'installation']
      business.hasOfferCatalog.itemListElement = services.map(key => ({
        '@type': 'Offer', itemOffered: { '@type': 'Service', name: copy[key] }
      }))
    }
    const data = JSON.stringify(business, null, 2).replaceAll('<', '\\u003c')
    return start + '\n' + data + '\n  ' + end
  })
  if (home) {
    tags.push('<link rel="canonical" href="' + address(lang) + '">', '<meta property="og:url" content="' + address(lang) + '">')
    html = html.replace('property="og:image" content="assets/', 'property="og:image" content="' + home + 'assets/')
  }

  const choices = languages.map(code => '<a href="' + pages[code] + '" lang="' + code + '"' +
    (lang === code ? ' aria-current="page"' : '') + '>' + code.toUpperCase() + '</a>')
  return html
    .replace('<title', tags.join('\n  ') + '\n  <title')
    .replace('<label class="language">', '<noscript>' + choices.join('') + '</noscript>\n        <label class="language">')
    .replace('<span id="year"></span>', '<span id="year">' + new Date().getFullYear() + '</span>')
}

const output = languages.map(lang => [pages[lang], render(lang)])
let robots = await readFile(join(source, 'robots.txt'), 'utf8')
if (home) {
  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...languages.map(lang => '  <url><loc>' + address(lang) + '</loc></url>'),
    '</urlset>', ''
  ].join('\n')
  output.push(['sitemap.xml', sitemap])
  robots = robots.trim() + '\nSitemap: ' + home + 'sitemap.xml\n'
}
output.push(['robots.txt', robots])

await mkdir('dist', { recursive: true })
for (const folder of ['assets', 'css', 'js']) {
  await cp(join(source, folder), join('dist', folder), { recursive: true })
}
for (const [name, body] of output) await writeFile(join('dist', name), body)
console.log('Pages FR, AR et EN prêtes dans dist/' + (home ? ' pour ' + home : ' en mode aperçu local.'))


