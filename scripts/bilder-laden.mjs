// Lädt fehlende Bilder von Wikimedia Commons nach public/bilder/ (die Bilder sind nicht im Repo)
// Aufruf: npm run bilder (läuft auch automatisch vor "npm run dev" und "npm run build")
//
// Welche Datei geladen wird, steht bei jedem Eintrag im Feld "quelle" (Link zur Commons-Datei).
// Vorhandene Bilder werden übersprungen, nach dem ersten Mal geht das also sofort.

import { readFile, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const PUBLIC = fileURLToPath(new URL('../public/', import.meta.url))
const KOPF = { 'User-Agent': 'HigherOrLower-Schulprojekt/1.0 (Vue-Lernprojekt)' }
const warte = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// "https://commons.wikimedia.org/wiki/File:Mozart.jpg" -> "File:Mozart.jpg"
const dateiName = (quelle) => 'File:' + decodeURIComponent(quelle.split('/wiki/File:')[1])

// Commons liefert verkleinerte Bilder nur in festen Breiten, 960 ist eine davon
async function bildAdressen(items) {
  const adressen = {}
  for (let i = 0; i < items.length; i += 50) {
    const block = items.slice(i, i + 50)
    const titel = block.map((item) => dateiName(item.quelle)).join('|')
    const response = await fetch(
      'https://commons.wikimedia.org/w/api.php?action=query&format=json&formatversion=2' +
        `&prop=imageinfo&iiprop=url&iiurlwidth=960&titles=${encodeURIComponent(titel)}`,
      { headers: KOPF }
    )
    const daten = await response.json()

    const umbenannt = {}
    for (const u of daten.query.normalized || []) umbenannt[u.to] = u.from
    for (const seite of daten.query.pages) {
      const info = seite.imageinfo?.[0]
      const item = block.find((b) => dateiName(b.quelle) === (umbenannt[seite.title] ?? seite.title))
      if (item && info) adressen[item.id] = info.thumburl
    }
  }
  return adressen
}

// Herunterladen, bei "zu viele Anfragen" (429) kurz warten und nochmal
async function lade(url) {
  for (let versuch = 1; versuch <= 4; versuch++) {
    const response = await fetch(url, { headers: KOPF })
    if (response.ok) return Buffer.from(await response.arrayBuffer())
    if (response.status !== 429) throw new Error(`Fehler ${response.status}`)
    await warte(5000 * versuch)
  }
  throw new Error('zu viele Anfragen')
}

const kategorien = JSON.parse(await readFile(PUBLIC + 'data/kategorien.json', 'utf8'))
let geladen = 0
let fehler = 0

for (const kategorie of kategorien) {
  const items = JSON.parse(await readFile(PUBLIC + `data/${kategorie.id}.json`, 'utf8'))
  const fehlen = items.filter((item) => !existsSync(PUBLIC + item.bild))
  if (fehlen.length === 0) continue

  console.log(`${kategorie.titel}: ${fehlen.length} Bilder fehlen, lade …`)
  try {
    const adressen = await bildAdressen(fehlen)
    for (const item of fehlen) {
      try {
        if (!adressen[item.id]) throw new Error('Datei nicht auf Commons gefunden')
        const bild = await lade(adressen[item.id])
        await mkdir(dirname(PUBLIC + item.bild), { recursive: true })
        // auf höchstens 720 × 900 verkleinern und als WebP speichern (klein und schnell)
        await sharp(bild)
          .resize(720, 900, { fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 80 })
          .toFile(PUBLIC + item.bild)
        geladen++
      } catch (error) {
        fehler++
        console.log(`  ⚠ ${item.name}: ${error.message}`)
      }
      await warte(300) // Wikimedia nicht mit Anfragen überhäufen
    }
  } catch (error) {
    // z. B. offline: das Spiel startet trotzdem, nur ohne die fehlenden Bilder
    fehler += fehlen.length
    console.log(`  ⚠ Commons nicht erreichbar (${error.message})`)
  }
}

if (geladen || fehler) console.log(`Bilder: ${geladen} geladen, ${fehler} fehlgeschlagen`)
