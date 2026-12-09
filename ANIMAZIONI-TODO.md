# TODO — Animazioni "wow ma sobrie"

> Piano preparato l'8/12/2026. **Primo giro** implementato il 9/12/2026 (branch `styling/animazioni`) e unito in `master`.
> **Secondo giro** (uscite, cambi di stato, form, numeri, liste) fatto il 9/12/2026 sul branch `styling/animazioni-2`: vedi in fondo.

## Come riprendere

```bash
cd my-anime-list
git switch master && git pull
git switch -c styling/<nome>
npm start   # http://localhost:4200
```

Poi chiedi a Claude di lavorare con la skill `/styling`.

## Principi (cosa evita l'effetto pacchiano)

- Un'animazione parte solo quando cambia qualcosa: apri una pagina, compare un contenuto, clicchi un'azione. Mai per decorare.
- Niente animazioni infinite, tilt 3D, particelle, testo sfumato.
- Durate 180–450 ms, easing `--ease-out`, spostamenti ≤ 12px, hover al massimo -3px (`DESIGN.md` §7).
- Solo CSS e API native del browser, quindi **0 kB in più nel bundle** (budget 550/700 kB).
- Se il browser non supporta una funzione, la pagina funziona lo stesso senza animazione.
- `prefers-reduced-motion`: nessun movimento.

## Checklist

### 0. Preparazione
- [x] Branch `styling/animazioni` creato
- [x] Nuovi token in `src/styles.css` `:root` se servono (`--dur-slow: 0.45s`, `--stagger: 35ms`), documentati in `DESIGN.md` §7

### 1. Transizioni tra pagine + poster che "vola" (effetto wow principale)
- [x] `src/app/app.routes.ts` (~riga 104): aggiungere `withViewTransitions({ skipInitialTransition: true })` a `provideRouter`
- [x] `src/styles.css`: dare a header e footer un `view-transition-name` proprio, così restano fermi
- [x] `src/styles.css`: dissolvenza del contenuto più un leggero rise di 8px (`::view-transition-old/new(root)`), ~280 ms
- [x] Poster card → dettaglio, file `services/shared/anime-card.component.{html,ts,css}`:
  - al click assegnare `view-transition-name: poster` **solo** all'immagine cliccata;
  - passare l'URL del poster nello `state` del `routerLink`.
- [x] Poster card → dettaglio, file `components/anime-details/anime-details.component.{html,ts}` (~riga 13):
  - la cover riceve lo stesso nome;
  - durante il caricamento mostra subito il poster preso da `history.state`. Oggi c'è solo lo spinner, quindi il morph non avrebbe un elemento d'arrivo.
- [x] Controllare che "indietro" funzioni e che i browser senza supporto navighino normalmente

### 2. Entrate a cascata delle griglie
- [x] Una keyframe globale `rise-in` in `styles.css` (opacity 0→1, translateY 10px→0, 400 ms)
- [x] `.anime-grid > *` e `.anime-list > *` con `animation-delay: calc(min(var(--i), 12) * var(--stagger))`
- [x] Impostare `[style.--i]="i"` nei `@for`:
  - `home/top-anime/top-anime.component.html:33`
  - `components/anime-search/anime-search.component.html:98`
  - `anime-by-genre`, `seasonal-anime-page`, `watched-anime`, `favorite-anime`
- [x] Le card aggiunte da "Carica altri" entrano con la stessa cascata

### 3. Hero e sezioni della home
- [x] `home/hero-section`: titolo, testo e pulsanti entrano in sequenza al primo caricamento (una volta sola)
- [x] I cerchi decorativi (`::before` / `::after`) seguono lo scroll con un parallax leggero (`animation-timeline: scroll()`)
- [x] Le sezioni sotto la piega (stagionali, casuale, generi) compaiono allo scroll (`animation-timeline: view()`)
- [x] Mettere tutto dentro `@supports (animation-timeline: view())`: senza supporto il contenuto è semplicemente visibile

### 4. Micro-interazioni
- [x] `anime-details/favorite-toggle`: l'icona fa un "pop" (scale 1→1.25→1) con un anello che si allarga e svanisce, solo all'attivazione
- [x] `anime-details/star-rating`: le stelle si accendono in sequenza fino al voto scelto
- [x] `.segmented` globale (griglia/lista, filtri): un indicatore scivola sotto l'opzione attiva
- [x] `anime-details/episodes-tracker`: il numero di episodi fa un piccolo tick verticale quando cambia

### 5. Caricamenti più eleganti
- [x] Skeleton a forma di card (usando la classe globale `.skeleton`) al posto dello spinner, in `top-anime`, `anime-search` e `anime-by-genre`
- [x] Dissolvenza dallo skeleton al contenuto reale
- [x] Il dropdown dei suggerimenti di ricerca (`header/search-suggest`) e l'overlay del profilo entrano con `@starting-style`
  - L'uscita resta istantanea: per animare l'uscita di un `@if` serve `animate.leave` di Angular ≥ 20.2. Dal 9/12/2026 il progetto è su Angular 22, quindi si può fare: resta un possibile passo successivo.

### Accessibilità
- [x] Nella media query `prefers-reduced-motion` di `styles.css` (~riga 1262) aggiungere:
  ```css
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) { animation: none !important; }
  ```
  La regola globale su `*` **non** copre questi pseudo-elementi.

## Verifica finale
- [x] `npm run build`: typecheck e budget del bundle
- [x] `npx ng test --watch=false`: card, header e home hanno spec
- [x] Playwright su Chrome a 1440 e 390 px, tema chiaro e scuro:
  - percorso home → card → dettaglio (morph del poster) → indietro;
  - ricerca con "Carica altri";
  - preferito e voto.
- [x] Emulare `prefers-reduced-motion: reduce` e controllare che nulla si muova
- [x] Console senza errori; screenshot in `.playwright-mcp/`

## Com'è stato fatto (differenze dal piano)

- **Poster che vola:** invece dello `state` del `routerLink` c'è la direttiva `[appPosterTransition]` (`services/shared/poster-transition.ts`). Funziona anche con le card che navigano con `router.navigate`: libreria, preferiti, in evidenza del profilo, slider stagionale in home e consigliati della scheda. Il nome `poster` viene tolto alla fine di ogni transizione, così non ci sono mai due elementi con lo stesso nome.
- **"Indietro":** sfuma come ogni cambio pagina, senza il volo al contrario. Il poster tornerebbe su una card che spesso non è ancora stata ridisegnata, e in home lo stesso anime può comparire in due sezioni: due nomi uguali annullano la transizione.
- **Solo la query cambia** (nuova ricerca, filtri): la transizione viene saltata, perché la pagina resta la stessa.
- **Cascata:** `--i` vale `i % 25`, così "Carica altri" riparte da zero. In libreria, preferiti e profilo le card entrano anche quando cambia il filtro.
- **Micro-interazioni:** cuore, stelle ed episodi usano la Web Animations API (`playMotion` in `services/shared/motion.ts`), che si può rilanciare a ogni clic. La regola globale su `prefers-reduced-motion` non copre la WAAPI: il controllo è dentro `playMotion`.
- **`.segmented`:** l'indicatore lo aggiunge la direttiva `SegmentedIndicatorDirective`, con selettore `.segmented`. Basta importarla nel componente.
- **Skeleton:** `<app-anime-grid-skeleton>` (`services/shared`) sostituisce lo spinner anche durante "Carica altri", sotto la griglia già piena.
- **@starting-style:** sta in `styles.css` e non nei componenti, perché l'incapsulamento di Angular non riscrive i selettori dentro quel blocco. Il vecchio `fadeInDown` dell'overlay del profilo è stato tolto.
- **Movimento ridotto:** oltre alle View Transitions è stato azzerato anche `animation-delay`, altrimenti le card in cascata restavano invisibili per il ritardo.

## Verifica (9/12/2026)

- `npm run lint`: 0 errori. Una sola eccezione voluta: il selettore di classe della direttiva, con il commento.
- `npm run format:check` ok. `npm run build` ok: initial 474 kB, budget 550.
- Test: 183/183.
- Chromium con Playwright, a 1440 px e a 390 px in tema scuro:
  - home → card → scheda: transizione con i gruppi `root`, `poster`, `app-header` e `app-footer`;
  - consigliato → altra scheda: il poster vola;
  - indietro: solo dissolvenza, nessun `vt-poster` rimasto nella pagina;
  - nuova ricerca: transizione saltata;
  - skeleton di ricerca, poi 25 card;
  - preferito, voto ed episodi animati;
  - indicatore della lista spostato sotto il pulsante giusto;
  - overlay del profilo e tendina dei suggerimenti;
  - con `prefers-reduced-motion: reduce` nessuna animazione (View Transitions, cascata, parallax, scroll).
- Non provato: Safari e Firefox, dove le View Transitions o le animazioni legate allo scroll possono mancare. In quel caso la pagina funziona senza animazione.

## Secondo giro (9/12/2026, branch `styling/animazioni-2`)

Un commit per pacchetto, nell'ordine.

### F — Pulizia
- [x] Tolto lo shimmer infinito dalla barra degli episodi (violava §7)
- [x] `@keyframes fadeIn` locali di profilo e news sostituite con `rise-in`
- [x] Durate scritte a mano portate sui token: cambio pagina, tema, header, footer, drawer, freccia del menu, drag & drop
- [x] Smooth scroll via JS con `scrollBehavior()` (`motion.ts`): con reduced-motion lo scorrimento è secco

### A — Uscite
- [x] `animate.enter` / `animate.leave` di Angular (sono in `@angular/core`, non serve `@angular/animations`). Classi globali in `styles.css`: `enter-rise`, `enter-fade`, `leave-fade`, `leave-drop`
- [x] Il dialog del profilo si chiude con una dissolvenza e il riquadro scende; il passaggio tra la vista immagine e le impostazioni è in dissolvenza; zona pericolosa, avviso di modifiche non salvate e "Salva immagine" entrano
- [x] La tendina dei suggerimenti risale e sfuma quando si chiude
- [x] `animateLayout()` (`motion.ts`): View Transition locale con `view-transition-name: match-element` sui `.vt-item`. La pagina intorno non si muove (la `root` cambia di colpo); le card che restano scivolano, quelle tolte sfumano. Oltre 100 elementi, senza supporto o con reduced-motion il cambio è immediato. Usato per:
  - preferito rimosso: la rimozione è ottimistica; se il server rifiuta compare un toast e la lista si ricarica;
  - azioni sugli amici: dopo accetta, rifiuta o rimuovi la lista non passa più dallo spinner;
  - filtro della libreria.

### B — Scheda anime
- [x] La scheda entra con `rise-in` dopo lo spinner. Se è arrivato il poster dalla card non c'è entrata, così la copertina non sfarfalla
- [x] La sinossi (mobile) si allunga e si accorcia con un'animazione di altezza; in chiusura i puntini arrivano alla fine
- [x] Episodi, voto, preferito e "in evidenza" entrano quando cambia lo stato (solo entrata: un'uscita lascerebbe un buco)
- [x] Stato salvato: il pulsante attivo fa un piccolo pop (solo dopo un clic) e la spunta entra con `check-in`
- [x] Traduzione: titolo e sinossi tradotti entrano in dissolvenza

### C — Form ed esiti
- [x] Login ↔ registrazione: la card cambia altezza con `growFrom()`; icona, titolo e sottotitolo in dissolvenza; i campi nuovi entrano
- [x] Login o registrazione rifiutati: la card fa una scossa di ±4px, una volta sola (`shake()`)
- [x] Globale: `.state` e `.state-icon` entrano; nell'esito positivo la spunta si disegna da sinistra (`clip-path`); `.alert-error` e `.field-error` entrano con `rise-in`

### D — Numeri
- [x] Statistiche del profilo: `CountUpDirective` (`[appCountUp]`) conta fino al valore in 600 ms, fuori da Angular; con reduced-motion mostra subito il valore
- [x] Barre dei generi: crescono da zero (`scaleX`) a cascata
- [x] Card "in evidenza" del profilo a cascata (`--i`)

### E — Liste e caricamenti
- [x] News e consigli: le voci aggiunte da "Carica altre" entrano a cascata, ripartendo dalla prima nuova (`firstNew`)
- [x] Generi: categoria e ordinamento spostano le card con `animateLayout()`; la ricerca testuale no, perché cambia a ogni tasto. Le card entrano a cascata dopo lo scheletro
- [x] Anime casuale: il nuovo risultato entra con `rise-in`
- [x] Skeleton a griglia al posto dello spinner in stagionali, libreria e preferiti
- Restano con lo spinner, perché non sono griglie: caricamento del profilo, pannello amici, anime casuale (lo spinner è già nel pulsante)

### Verifica (9/12/2026)
- `npm run build` ok: initial 529 kB (master 516 kB, budget 550). Sono +12,7 kB raw, +3 kB trasferiti: il runtime di `animate.enter`/`leave` (usato nell'header) e i nuovi helper. Il "0 kB" del primo giro qui non vale.
- Test: 183/183.
- Chrome con Playwright:
  - **login a 1440:** la card passa da 609 a 651 px in modo fluido; la scossa sulla password corta funziona;
  - **profilo:** le statistiche contano (144 → … → 211); il dialog si chiude con `leave-fade` e `drop-out` e poi viene rimosso; le barre usano `bar-grow`;
  - **libreria:** il filtro passa per `vt-layout` (gruppi `match-element`) e le classi si tolgono alla fine;
  - **scheda a 390:** la sinossi si apre da 146 a 875 px e si richiude con il troncamento alla fine; le news entrano a 0, 35 e 70 ms;
  - **tendina dei suggerimenti:** esce con `suggest-out` e viene rimossa (anche la copia mobile nascosta);
  - **reduced-motion:** numeri subito al valore finale, nessuna View Transition, nessuna animazione WAAPI, contenuto visibile.
- Non provati dal vivo:
  - riordino dei generi: Jikan risponde 503, si vede solo lo stato di errore, che entra;
  - rimozione di un preferito e azioni sugli amici: avrebbero modificato dati veri dell'account;
  - pop dello stato salvato: anche questo cambierebbe la lista;
  - Safari e Firefox.

## Fonti
- [Chrome for Developers – Motion guidance](https://developer.chrome.com/docs/modern-web-guidance/guides/ui-behaviors/motion)
- [WebKit – Guide to scroll-driven animations](https://webkit.org/?p=17101)
- [Una Kravets – Back to the future of web dev](https://una.github.io/back-to-the-future-of-web-dev/)
- [Motion – Layout animations](https://motion.dev/docs/react-layout-animations)
- [DEV – Framer Motion + View Transitions, 4 pattern](https://dev.to/kenimo49/framer-motion-view-transitions-api-4-ui-motion-patterns-that-stop-looking-ai-generated-25gg)
