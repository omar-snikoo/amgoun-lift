/**
 * AMGOUN LIFT — projet Google Apps Script autonome.
 * Exécuter installer() depuis le compte destinataire. Déployer comme propriétaire.
 * Ne jamais accepter l'adresse de notification ou la feuille depuis le formulaire.
 */
const TAB = 'Demandes'
const WAITING = 'À envoyer'
const SENT = 'Envoyé'
const SERVICES = {
  installation: 'Installation', maintenance: 'Maintenance',
  reparation: 'Réparation', depannage: 'Dépannage'
}

function installer() {
  const owner = Session.getEffectiveUser().getEmail()
  if (!owner) throw Error('Compte Google non identifié.')
  const props = PropertiesService.getScriptProperties()
  const fileId = props.getProperty('FILE_ID')
  if (fileId && props.getProperty('RECIPIENT') !== owner) throw Error('Utiliser le compte initial.')
  const book = fileId ? SpreadsheetApp.openById(fileId) : SpreadsheetApp.create('AMGOUN LIFT — Demandes de devis')
  if (!fileId) {
    book.setSpreadsheetTimeZone('Africa/Casablanca')
    const sheet = book.getSheets()[0].setName(TAB)
    const headers = ['Reçu le', 'Nom complet', 'Téléphone', 'E-mail', 'Ville', 'Service', 'Message',
      'Langue', 'Référence', 'Notification', 'Suivi']
    sheet.getRange(1, 1, 1, headers.length).setValues([headers])
      .setBackground('#102d49').setFontColor('#ffffff').setFontWeight('bold')
    sheet.setFrozenRows(1)
    sheet.setRowHeight(1, 36)
    const widths = [162, 185, 155, 238, 138, 146, 340, 85, 280, 130, 118]
    widths.forEach((width, i) => sheet.setColumnWidth(i + 1, width))
    sheet.getRange('A2:A').setNumberFormat('dd/MM/yyyy HH:mm')
    sheet.getRange('B2:K').setNumberFormat('@').setVerticalAlignment('middle').setWrap(true)
    const rule = SpreadsheetApp.newDataValidation()
      .requireValueInList(['Nouveau', 'Contacté', 'Devis envoyé', 'Clôturé'], true).build()
    sheet.getRange('K2:K').setDataValidation(rule)
    SpreadsheetApp.flush()
    props.setProperties({ FILE_ID: book.getId(), RECIPIENT: owner })
  }
  if (!ScriptApp.getProjectTriggers().some(t => t.getHandlerFunction() === 'relancer')) {
    ScriptApp.newTrigger('relancer').timeBased().everyHours(1).create()
  }
  console.log(book.getUrl())
}

function json_(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON)
}

function lire_(e) {
  if (!e || !e.parameter || e.contentLength > 16000 || e.queryString) return null
  const p = e.parameter
  const field = key => String(p[key] || '').trim()
  const id = field('id'), lang = field('lang'), service = field('service')
  if (field('website') || !/^[a-f0-9]{32}$/.test(id) ||
      !['fr', 'en', 'ar'].includes(lang) || !Object.prototype.hasOwnProperty.call(SERVICES, service)) return null
  const name = field('name'), phone = field('phone'), mail = field('email'), city = field('city')
  const message = field('message').replace(/\r\n?/g, '\n')
  if (!name || name.length > 80 || !city || city.length > 80 || message.length > 900 ||
      /[\x00-\x1f\x7f\u2028\u2029]/.test(name + phone + mail + city) || /[\x00-\x08\x0b-\x1f\x7f]/.test(message) ||
      phone.length > 25 || !/^\+?[0-9]{9,15}$/.test(phone.replace(/[ ().-]/g, '')) ||
      mail.length > 150 || (mail && !/^[^\s@,;<>]+@[^\s@,;<>]+$/.test(mail))) return null
  return { id, values: [name, phone, mail, city, SERVICES[service], message, lang.toUpperCase(), id] }
}

// Enregistrer les valeurs comme texte, y compris les 0 initiaux et les numéros internationaux.
function texte_(value) {
  return /^[=+@'\-]/.test(value) ? "'" + value : value
}

function notifier_(sheet, row, to) {
  if (!to || MailApp.getRemainingDailyQuota() < 1) return false
  const [date, name, phone, mail, city, service, message, lang, id, state] =
    sheet.getRange(row, 1, 1, 10).getDisplayValues()[0]
  if (state !== WAITING || !/^[a-f0-9]{32}$/.test(id)) return false
  const link = sheet.getParent().getUrl() + '#gid=' + sheet.getSheetId() + '&range=A' + row + ':K' + row
  const body = [
    'Demande de devis · AMGOUN LIFT', date + ' · ' + lang, '',
    'Service : ' + service, 'Ville : ' + city, 'Nom : ' + name, 'Téléphone : ' + phone,
    'E-mail : ' + (mail || 'Non indiqué'), '', 'Message du client', message || 'Aucun message',
    '', 'Ouvrir la demande dans Google Sheets', link, '', 'Référence : ' + id
  ].join('\n')
  MailApp.sendEmail({ to, subject: '[AMGOUN LIFT] Demande de devis · ' + id.slice(0, 8).toUpperCase(),
    body, name: 'AMGOUN LIFT' })
  sheet.getRange(row, 10).setValue(SENT)
  SpreadsheetApp.flush()
  return true
}

function doPost(e) {
  const data = lire_(e)
  if (!data) return json_({ ok: false, error: 'invalid' })
  const lock = LockService.getScriptLock()
  if (!lock.tryLock(12000)) return json_({ ok: false, error: 'busy' })
  try {
    const props = PropertiesService.getScriptProperties().getProperties()
    if (!props.FILE_ID || !props.RECIPIENT) return json_({ ok: false, error: 'unavailable' })
    const sheet = SpreadsheetApp.openById(props.FILE_ID).getSheetByName(TAB)
    const last = sheet.getLastRow()
    const found = last > 1 && sheet.getRange(2, 9, last - 1, 1).createTextFinder(data.id)
      .matchEntireCell(true).matchCase(true).findNext()
    if (!found) {
      if (last >= sheet.getMaxRows()) sheet.insertRowsAfter(last, 100)
      const row = last + 1
      sheet.getRange(row, 2, 1, 10).setNumberFormat('@')
      sheet.getRange(row, 1, 1, 11).setValues([[new Date(), ...data.values.map(texte_), WAITING, 'Nouveau']])
      SpreadsheetApp.flush()
      // La ligne est déjà enregistrée. En cas d'erreur d'envoi, le déclencheur la reprendra.
      try { notifier_(sheet, row, props.RECIPIENT) } catch (_) { /* conserver le statut en attente */ }
    }
    return json_({ ok: true, id: data.id })
  } catch (_) {
    return json_({ ok: false, error: 'unavailable' })
  } finally {
    lock.releaseLock()
  }
}

function relancer() {
  const lock = LockService.getScriptLock()
  if (!lock.tryLock(3000)) return
  try {
    const props = PropertiesService.getScriptProperties().getProperties()
    const sheet = SpreadsheetApp.openById(props.FILE_ID).getSheetByName(TAB)
    const last = sheet.getLastRow()
    if (last < 2) return
    const pending = sheet.getRange(2, 10, last - 1, 1).createTextFinder(WAITING).matchEntireCell(true).findAll()
    const start = Date.now()
    for (const cell of pending.slice(0, 10)) {
      if (Date.now() - start > 6000 || !notifier_(sheet, cell.getRow(), props.RECIPIENT)) break
    }
  } finally {
    lock.releaseLock()
  }
}
