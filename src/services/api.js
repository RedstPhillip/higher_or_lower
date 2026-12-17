// Alle Daten kommen aus den JSON-Dateien in /public/data.
// Die Zahlen darin sind echt: sie wurden einmal mit "npm run daten" von
// Wikidata und Wikipedia geholt (siehe scripts/daten-aktualisieren.mjs).
// Das Spiel selbst fragt keine fremde API, es ist also schnell und geht auch offline.

const BASIS = import.meta.env.BASE_URL

// jede Datei nur einmal laden, danach kommt sie aus dem Speicher
const cache = new Map()

async function ladeJson(pfad) {
  if (!cache.has(pfad)) {
    const anfrage = fetch(BASIS + pfad).then((response) => {
      if (!response.ok) throw new Error(`Server-Fehler: ${response.status}`)
      return response.json()
    })
    // bei einem Fehler nicht merken, damit "Nochmal versuchen" wirklich neu lädt
    anfrage.catch(() => cache.delete(pfad))
    cache.set(pfad, anfrage)
  }
  return cache.get(pfad)
}

// Bildpfade vollständig machen (z. B. "bilder/tiere/orca.webp" -> "/bilder/tiere/orca.webp")
const mitBild = (objekt, feld) => ({ ...objekt, [feld]: BASIS + objekt[feld] })

export async function ladeKategorien() {
  const kategorien = await ladeJson('data/kategorien.json')
  return kategorien.map((k) => mitBild(k, 'cover'))
}

export async function ladeItems(kategorieId) {
  const items = await ladeJson(`data/${kategorieId}.json`)
  return items.map((item) => mitBild(item, 'bild'))
}
