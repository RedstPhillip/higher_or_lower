<script setup>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ladeKategorien } from '@/services/api'
import { useSpielStore } from '@/stores/spielStore'

const router = useRouter()
const store = useSpielStore()
const basis = import.meta.env.BASE_URL

const kategorien = ref([])
const isLoading = ref(true)
const errorMessage = ref('')

async function laden() {
  try {
    isLoading.value = true
    errorMessage.value = ''
    kategorien.value = await ladeKategorien()
  } catch (error) {
    console.error('Fehler beim Laden:', error)
    errorMessage.value = 'Die Kategorien konnten nicht geladen werden.'
  } finally {
    isLoading.value = false
  }
}

onMounted(laden)

function spielen(kategorie) {
  router.push({ name: 'spiel', params: { kategorie: kategorie.id } })
}
</script>

<template>
  <main class="start">
    <header class="hero">
      <!-- zwei Beispiel-Karten (nur Deko, nur auf großen Bildschirmen) -->
      <div class="vorschau vorschau-links" aria-hidden="true">
        <img :src="basis + 'bilder/staedte/london.webp'" alt="" />
        <b>London</b>
        <span>8.799.728</span>
      </div>
      <div class="vorschau vorschau-rechts" aria-hidden="true">
        <img :src="basis + 'bilder/staedte/tokio.webp'" alt="" />
        <b>Tokio</b>
        <span>?</span>
      </div>

      <p class="label">SWP · 4BWHII</p>
      <h1 class="titel">
        <span class="wort">Higher <span class="pfeil hoch">▲</span></span>
        <span class="wort leise">or</span>
        <span class="wort">Lower <span class="pfeil runter">▼</span></span>
      </h1>
      <p class="untertitel">
        Zwei Dinge, eine Frage: <strong>mehr oder weniger?</strong><br />
        Wähle eine Kategorie und schau, wie lange du durchhältst.
      </p>
    </header>

    <section class="kategorien">
      <!-- Platzhalter-Karten, solange geladen wird -->
      <template v-if="isLoading">
        <div v-for="n in 4" :key="n" class="karte skeleton"></div>
      </template>

      <div v-else-if="errorMessage" class="status">
        <p>{{ errorMessage }}</p>
        <button class="btn" @click="laden">Nochmal versuchen</button>
      </div>

      <template v-else>
        <button
          v-for="(kategorie, index) in kategorien"
          :key="kategorie.id"
          class="karte"
          :style="{ '--farbe': kategorie.farbe, '--verzoegerung': index * 80 + 'ms' }"
          @click="spielen(kategorie)"
        >
          <img :src="kategorie.cover" :alt="kategorie.titel" />
          <div class="karte-inhalt">
            <span v-if="store.highscores[kategorie.id]" class="rekord">
              Rekord {{ store.highscores[kategorie.id] }}
            </span>
            <h2>{{ kategorie.titel }}</h2>
            <p>{{ kategorie.beschreibung }}</p>
            <span class="los">Spielen →</span>
          </div>
        </button>
      </template>
    </section>

    <section class="anleitung">
      <div><span>1</span> Links siehst du den Wert.</div>
      <div><span>2</span> Rate, ob rechts <strong>mehr</strong> oder <strong>weniger</strong> ist.</div>
      <div><span>3</span> Ein Fehler und die Runde ist vorbei.</div>
    </section>

    <footer>
      Tipp: Im Spiel geht's auch mit <kbd>↑</kbd> und <kbd>↓</kbd> · Zahlen: Wikidata &amp; Wikipedia ·
      Bilder: Wikimedia Commons
    </footer>
  </main>
</template>

<style scoped>
.start {
  position: relative;
  min-height: 100vh;
  padding: clamp(40px, 8vh, 96px) clamp(16px, 3vw, 40px) 40px;
  max-width: 1320px;
  margin: 0 auto;
  isolation: isolate;
  overflow-x: clip;
}

.hero {
  position: relative;
  text-align: center;
  margin-bottom: clamp(32px, 7vh, 72px);
}

/* Beispiel-Karten links und rechts vom Titel (ruhig, ohne Wackeln) */
.vorschau {
  position: absolute;
  top: 130px;
  display: none;
  width: 136px;
  height: 172px;
  border-radius: 12px;
  overflow: hidden;
  border: 1px solid var(--linie);
}
.vorschau img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  filter: brightness(0.55);
}
.vorschau b,
.vorschau span {
  position: relative;
  display: block;
  text-align: center;
}
.vorschau b {
  margin-top: 58px;
  font-size: 1.1rem;
}
.vorschau span {
  font-size: 1.5rem;
  font-weight: 800;
  color: var(--gelb);
}
.vorschau-links {
  left: 0;
  rotate: -5deg;
}
.vorschau-rechts {
  right: 0;
  rotate: 4deg;
}

@media (min-width: 1150px) {
  .vorschau {
    display: block;
  }
}

.label {
  margin: 0 0 18px;
  font-size: 0.9rem;
  font-weight: 500;
  color: var(--text-leise);
}

.titel {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: baseline;
  gap: 0 0.28em;
  font-size: clamp(3rem, 10vw, 7.5rem);
  font-weight: 900;
  letter-spacing: -0.05em;
}

.wort {
  display: inline-flex;
  align-items: center;
  gap: 0.1em;
}

.leise {
  font-weight: 400;
  color: var(--text-leise);
  font-size: 0.55em;
  letter-spacing: -0.02em;
}

.pfeil {
  font-size: 0.4em;
}
.hoch {
  color: var(--gruen);
}
.runter {
  color: var(--rot);
}

.untertitel {
  margin: 24px auto 0;
  max-width: 520px;
  font-size: 1.15rem;
  line-height: 1.6;
  color: var(--text-leise);
}
.untertitel strong {
  color: var(--text);
}

/* Kategorie-Karten */
/* 4 Spalten am PC, 2 am Tablet, 1 am Handy */
.kategorien {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: clamp(12px, 1.6vw, 24px);
}
@media (max-width: 1000px) {
  .kategorien {
    grid-template-columns: repeat(2, 1fr);
  }
}
@media (max-width: 600px) {
  .kategorien {
    grid-template-columns: 1fr;
  }
}

.skeleton {
  background: var(--bg-hell);
  animation: schimmern 1.1s ease-in-out infinite alternate;
}
@keyframes schimmern {
  to {
    background: #25262a;
  }
}

.status {
  grid-column: 1 / -1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 80px 0;
  color: var(--text-leise);
}

.karte {
  position: relative;
  aspect-ratio: 3 / 4;
  padding: 0;
  border: none;
  border-radius: 16px;
  overflow: hidden;
  background: var(--bg-hell);
  text-align: left;
  transition: transform 0.25s ease;
  animation: auftauchen 0.6s var(--verzoegerung) both cubic-bezier(0.2, 0.8, 0.2, 1);
}

@keyframes auftauchen {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
}

.karte::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  border: 2px solid transparent;
  transition: border-color 0.3s ease;
}

.karte:hover,
.karte:focus-visible {
  transform: translateY(-4px);
  outline: none;
}
.karte:hover::after,
.karte:focus-visible::after {
  border-color: var(--farbe);
}

.karte img {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 0.6s ease;
}
.karte:hover img {
  transform: scale(1.05);
}

.karte-inhalt {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding: 22px;
  background: linear-gradient(to top, rgba(12, 12, 14, 0.92) 12%, rgba(12, 12, 14, 0.1) 62%);
}

.karte h2 {
  font-size: clamp(1.6rem, 2.2vw, 2.4rem);
  font-weight: 800;
}

.karte p {
  margin: 8px 0 14px;
  color: var(--text-leise);
  line-height: 1.4;
}

.los {
  font-weight: 700;
  color: var(--farbe);
}

.rekord {
  position: absolute;
  top: 16px;
  right: 16px;
  padding: 6px 12px;
  border-radius: 8px;
  background: rgba(12, 12, 14, 0.8);
  font-weight: 600;
  font-size: 0.85rem;
}

.anleitung {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 0 32px;
  margin-top: 48px;
}
.anleitung div {
  display: flex;
  align-items: baseline;
  gap: 12px;
  padding: 16px 0;
  border-top: 1px solid var(--linie);
  color: var(--text-leise);
}
.anleitung strong {
  color: var(--text);
}
.anleitung span {
  flex: none;
  font-size: 0.85rem;
  color: var(--gelb);
  font-weight: 800;
}

footer {
  margin-top: 48px;
  text-align: center;
  font-size: 0.85rem;
  color: var(--text-leise);
}

kbd {
  padding: 2px 7px;
  border: 1px solid var(--linie);
  border-radius: 5px;
  border-bottom-width: 2px;
  background: var(--glas);
  font-family: inherit;
}

@media (max-width: 600px) {
  .karte {
    aspect-ratio: 16 / 10;
  }
}
</style>
