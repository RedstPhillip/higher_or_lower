// Holt echte Zahlen von Wikidata und Wikipedia und schreibt sie in public/data/*.json
// Aufruf: npm run daten
//
// Das passiert nur hier, einmal. Das Spiel liest danach nur noch die JSON-Dateien
// und fragt selbst keine fremde API (schneller, geht offline, keine Sperren wegen zu vieler Anfragen).

import { readFile, writeFile } from 'node:fs/promises'

const ORDNER = new URL('../public/data/', import.meta.url)
const KOPF = { 'User-Agent': 'HigherOrLower-Schulprojekt/1.0 (Vue-Lernprojekt)' }

const warte = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// bei "zu viele Anfragen" (429) etwas warten und nochmal versuchen
async function ladeJson(url) {
  for (let versuch = 1; ; versuch++) {
    const response = await fetch(url, { headers: KOPF })
    if (response.ok) return response.json()
    if (response.status !== 429 || versuch === 4) {
      throw new Error(`${response.status} bei ${url.slice(0, 80)}…`)
    }
    await warte(10000 * versuch)
  }
}

// Die APIs nehmen höchstens 50 Einträge pro Anfrage
function inBloecken(liste, groesse = 50) {
  const bloecke = []
  for (let i = 0; i < liste.length; i += groesse) bloecke.push(liste.slice(i, i + groesse))
  return bloecke
}

const lies = async (datei) => JSON.parse(await readFile(new URL(datei, ORDNER), 'utf8'))
const schreib = (datei, daten) =>
  writeFile(new URL(datei, ORDNER), JSON.stringify(daten, null, 2) + '\n')

// ---------- Wikidata ----------

// Ein Eintrag hat oft mehrere Werte (z. B. Einwohner 2011, 2021, 2024).
// Nimm den als "bevorzugt" markierten, sonst den mit dem neuesten Datum.
function besterWert(claims = []) {
  const gueltig = claims.filter((c) => c.rank !== 'deprecated' && c.mainsnak.datavalue)
  if (gueltig.length === 0) return null

  const bevorzugt = gueltig.filter((c) => c.rank === 'preferred')
  const kandidaten = bevorzugt.length > 0 ? bevorzugt : gueltig

  const datum = (c) => c.qualifiers?.P585?.[0]?.datavalue?.value.time ?? ''
  const bester = [...kandidaten].sort((a, b) => datum(b).localeCompare(datum(a)))[0]

  const { amount, unit } = bester.mainsnak.datavalue.value
  let zahl = Number(amount)
  if (unit.endsWith('/Q3710')) zahl *= 0.3048 // Fuß -> Meter
  return Math.round(zahl)
}

async function wikidataWerte(items, eigenschaft) {
  const werte = {}
  for (const block of inBloecken(items)) {
    const ids = block.map((item) => item.wikidata).join('|')
    const daten = await ladeJson(
      `https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props=claims&ids=${ids}`
    )
    for (const item of block) {
      werte[item.id] = besterWert(daten.entities[item.wikidata]?.claims[eigenschaft])
    }
  }
  return werte
}

// ---------- Wikipedia ----------

// Seitenaufrufe der deutschen Wikipedia in den letzten 30 Tagen, bis zu 50 Artikel pro Anfrage.
// Wikipedia lässt bei großen Anfragen manchmal einzelne Zahlen weg -> die fehlenden nochmal fragen.
async function seitenaufrufe(items) {
  const werte = {}
  for (let runde = 1; runde <= 3; runde++) {
    const fehlen = items.filter((item) => !(item.id in werte))
    if (fehlen.length === 0) break
    if (runde > 1) await warte(2000)
    Object.assign(werte, await seitenaufrufeAbfragen(fehlen))
  }
  return werte
}

async function seitenaufrufeAbfragen(items) {
  const werte = {}
  for (const block of inBloecken(items)) {
    const titel = block.map((item) => item.wikipedia).join('|')
    const daten = await ladeJson(
      'https://de.wikipedia.org/w/api.php?action=query&format=json&formatversion=2' +
        `&prop=pageviews&pvipdays=30&redirects=1&titles=${encodeURIComponent(titel)}`
    )

    // Wikipedia schreibt Titel manchmal um (z. B. Weiterleitungen) -> zurückverfolgen
    const umbenannt = {}
    for (const u of [...(daten.query.normalized || []), ...(daten.query.redirects || [])]) {
      umbenannt[u.to] = umbenannt[u.from] ?? u.from
    }

    for (const seite of daten.query.pages) {
      const item = block.find((i) => i.wikipedia === (umbenannt[seite.title] ?? seite.title))
      if (!item || !seite.pageviews) continue
      // Tage ohne Zahl (heute noch nicht ausgewertet) zählen als 0
      werte[item.id] = Object.values(seite.pageviews).reduce((summe, tag) => summe + (tag || 0), 0)
    }
  }
  return werte
}

// ---------- los geht's ----------

// "datenquelle" in kategorien.json sagt, woher die Zahlen kommen
const quellen = {
  wikidata: (items, kategorie) => wikidataWerte(items, kategorie.eigenschaft),
  wikipedia: (items) => seitenaufrufe(items)
}

const kategorien = await lies('kategorien.json')

for (const kategorie of kategorien) {
  const holen = quellen[kategorie.datenquelle]
  if (!holen) {
    console.log(`${kategorie.titel}: keine Datenquelle, Werte bleiben wie in der Datei`)
    continue
  }

  const items = await lies(`${kategorie.id}.json`)
  const werte = await holen(items, kategorie)

  const fehlen = items.filter((item) => !(werte[item.id] > 0))
  for (const item of items) {
    if (werte[item.id] > 0) item.wert = werte[item.id]
  }
  await schreib(`${kategorie.id}.json`, items)

  console.log(`${kategorie.titel}: ${items.length - fehlen.length}/${items.length} aktualisiert`)
  for (const item of fehlen) console.log(`  ⚠ kein Wert für ${item.name}, alter Wert bleibt`)
}
