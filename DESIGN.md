# DESIGN.md — sistema visivo di My Anime List

Tutte le pagine parlano lo stesso linguaggio visivo, preso dalla **home** (è il riferimento: se un dubbio non è coperto qui, guarda com'è fatta la home).

- **Banner viola sfumato** per l'intestazione di pagina.
- **Pannelli bianchi** (grigio scuro nel tema scuro) con ombra morbida.
- **Titoli di sezione** con la barretta viola.
- **Pulsanti a pillola** viola.
- **Card** per gli anime.

Token e classi stanno in `src/styles.css`. I componenti li usano e non ridefiniscono valori propri.

## Regole

1. **Nessun colore scritto a mano nei componenti.** Si usano i token `var(--…)`. Uniche eccezioni:
   - `#fff` per testo e icone sopra superfici viola;
   - i `rgba(255,255,255,x)` dentro i banner, **solo per bordi e decorazioni**. Sotto testo bianco niente riempimento bianco: il "vetro" (`.btn-glass`, `.chip-glass`, `.segmented` nei banner) è solo bordo. Con un riempimento del 15% il testo scende a ~3.7:1, sotto AA. Il testo sui banner è `#fff` pieno, non trasparente.
2. **I token-ombra sono ombre complete**: `box-shadow: var(--shadow-medium)`. Non vanno mai usati come colore, per esempio `0 4px 8px var(--shadow-medium)` oppure `border: 4px solid var(--shadow-medium)`: il browser scarta tutta la dichiarazione.
3. **Viola:**
   - `--accent-color` si usa come *sfondo* (pulsanti, stati attivi), con testo bianco.
   - `--accent-text` si usa per *testo e icone* viola sullo sfondo della pagina: link, etichette, icone.
   - `--accent-soft` si usa per sfondi tenui (chip, icone in tondo, anelli di focus leggeri).
4. **Stati semantici:**
   - `--success-color`, `--warning-color`, `--error-color`, `--info-color`, ciascuno con il suo `*-bg`;
   - per la lista anime `--status-watching / completed / plan / on-hold / dropped`.
   - Hanno varianti per il tema scuro già incluse. **Mai** pastelli fissi come `#E3F2FD` o `#FFF3E0`.
   - Nel tema chiaro sono toni scuri (es. `--info-color #1558b0`, `--success-color #137333`) perché un `.badge` mette il testo sopra un fondo al 14% dello stesso colore: con i toni chiari di prima scendeva a ~3.5:1. Un tono nuovo va controllato su bianco e su `--bg-secondary` (≥ 4.5:1).
5. **Icone: solo Font Awesome** (`<i class="fas fa-…" aria-hidden="true">`).
   - Mai emoji come icone (📺🎬🌟✅…).
   - La versione caricata è la 6.0.0-beta3: usa nomi compatibili con v5/v6, come `fa-tv`, `fa-film`, `fa-star`, `fa-check-circle`, `fa-eye`, `fa-play-circle`, `fa-pause-circle`, `fa-times-circle`, `fa-bookmark`, `fa-heart`.
6. **Forma:**
   - `--radius-sm` (8) per elementi piccoli;
   - `--radius-md` (12) per card e campi;
   - `--radius-lg` (16) per pannelli e banner;
   - `--radius-pill` o `30px` per i pulsanti.
7. **Movimento:**
   - transizioni di `--dur-fast` (0.18s) con `--ease-out` per hover e stati;
   - niente `transition: all`;
   - al massimo `translateY(-2px/-3px)` al passaggio del mouse.
   - Il rispetto di `prefers-reduced-motion` è globale.
   - Un'animazione parte solo quando cambia qualcosa (si apre una pagina, compare un contenuto, si fa un'azione), mai per decorare. Niente animazioni infinite, tilt 3D, particelle. Solo CSS e API del browser, nessuna libreria.
   - Token: `--dur` (0.3s) per indicatori e overlay, `--dur-slow` (0.45s) per entrate e poster, `--stagger` (35ms) tra una card e l'altra. Spostamenti di entrata ≤ 12px.
   - **Già pronti, da riusare:**
     - `@keyframes rise-in` / `fade-in` / `fade-out` globali;
     - le card dentro `.anime-grid` / `.anime-list` entrano a cascata da sole; l'indice si passa con `[style.--i]="i % 25"` (25 = una pagina di "Carica altri");
     - cambio pagina con le View Transitions del router (`app.routes.ts`): header e footer restano fermi, il resto sfuma. Se cambia solo la query la transizione salta;
     - poster che vola dalla card alla scheda: `[appPosterTransition]="anime.mal_id"` sul link della card (`services/shared/poster-transition.ts`);
     - `.segmented`: l'indicatore scivola da solo se il componente importa `SegmentedIndicatorDirective` (`services/shared/motion.ts`);
     - micro-animazioni al clic con `playMotion()` (`motion.ts`), che controlla da sé `prefers-reduced-motion`: la regola globale non copre la Web Animations API;
     - caricamento delle griglie: `<app-anime-grid-skeleton>` invece dello spinner;
     - entrata di tendine e overlay con `@starting-style` in `styles.css` (non nei componenti: Angular non riscrive i selettori lì dentro);
     - entrata e uscita di un blocco di `@if` / `@for` con `animate.enter="enter-rise"` (o `enter-fade`) e `animate.leave="leave-fade"` (o `leave-drop`), classi globali in `styles.css`. L'uscita è più rapida dell'entrata. Niente uscita per blocchi che stanno nel flusso: lascerebbero un buco finché non spariscono;
     - rimozioni, filtri e riordini di una lista: `animateLayout(host, update, quanti)` (`motion.ts`) con la classe `vt-item` sugli elementi che devono scivolare. `update` aggiorna il DOM in modo sincrono (`cdr.detectChanges()`). Non va usata per la ricerca testuale;
     - altezza che cambia (form, pannello): `growFrom(el, altezzaPrima)`; form rifiutato: `shake(el)`; testo appena cambiato: `fadeInNow(...)`;
     - numeri delle statistiche: `[appCountUp]="valore"` al posto dell'interpolazione;
     - scorrimento via JS: `behavior: scrollBehavior()`, mai `'smooth'` scritto a mano;
     - stati vuoti, di errore e di esito (`.state`) ed errori dei form entrano da soli.
8. **Un solo spinner** (`.spinner`, `.spinner-sm` nei pulsanti) e **una sola `@keyframes spin`**, quella globale. Non ridefinirla nei componenti.
9. **Focus da tastiera:** l'anello globale `:focus-visible` c'è già. Non va rimosso con `outline: none` a meno di sostituirlo con un'alternativa visibile, per esempio bordo accento più `box-shadow: 0 0 0 3px var(--accent-ring)`.
10. **Tap target di almeno 44×44 px** (PRODUCT.md).
    - `.btn-sm`, `.btn-icon`, i pulsanti di `.segmented`, `a.chip`, `.page-hero-back` e `button.link` hanno già un `::after` invisibile e centrato che allarga l'area di tocco a 44px senza cambiarne il disegno: non usare `::after` su questi elementi.
    - Per un controllo nuovo più piccolo di 44px usa una di queste classi, oppure `min-height: 44px` (link di testo in colonna, etichette delle caselle).
    - Le stelle del voto sono celle da 44px; sotto i 480px vanno su due file da 5.
11. **Saltare l'header:** il primo Tab mostra "Vai al contenuto" (`.skip-link`), che porta il focus su `<main id="main">` in `app.component.html`. Le pagine stanno dentro `<main>`: non aggiungerne un altro nei componenti.
12. **Tema scuro:** tutto deve funzionare con `.dark-theme` sull'`<html>` usando solo i token. Nei componenti non servono regole `:host-context(.dark-theme)`, salvo casi davvero eccezionali.

## Struttura di una pagina interna

```html
<div class="page">
  <header class="page-hero">
    <a routerLink="/genres" class="page-hero-back"><i class="fas fa-arrow-left" aria-hidden="true"></i> Tutti i generi</a>  <!-- opzionale -->
    <h1 class="page-hero-title">Titolo</h1>
    <p class="page-hero-lead">Una o due frasi.</p>                   <!-- opzionale -->
    <div class="page-hero-meta"><span class="chip chip-glass">…</span></div>  <!-- opzionale -->
    <div class="page-hero-actions"><button class="btn btn-light">…</button><button class="btn btn-glass">…</button></div>  <!-- opzionale -->
  </header>

  <section class="panel">
    <div class="section-header">
      <h2 class="section-title">Sezione <span class="section-count">24</span></h2>
      <div class="section-controls">…</div>
    </div>
    …contenuto…
  </section>
</div>
```

- Il **banner** (`.page-hero`) si usa **una volta per pagina**. La home ha il suo banner più grande, `hero-section`.
- Nei **pannelli** (`.panel`) si usano `.section-header`, `.section-title` e `.section-controls`.

## Componenti

| Classe | Uso |
|---|---|
| `.btn .btn-primary` | Azione principale: pillola sfumata viola, come "Carica altri anime". Taglie `.btn-sm`, `.btn-lg`, `.btn-block`. |
| `.btn .btn-secondary` | Azione secondaria: fondo neutro con bordo. |
| `.btn .btn-ghost` | Azione di contorno, solo testo viola. |
| `.btn .btn-danger` | Azione distruttiva (logout, rimuovi). |
| `.btn .btn-light` / `.btn .btn-glass` | Pulsanti sopra i banner viola. |
| `.btn-icon` | Pulsante tondo 38px (area di tocco 44px) con sola icona. Attivo: `.active` o `aria-pressed="true"`. |
| `.segmented` | Opzioni esclusive, come griglia/lista, filtri, ordinamento, stato. Pulsanti figli con `.active` o `aria-pressed`. |
| `.field` `.field-label` `.input` `.select` `.input-icon` `.field-error` `.field-hint` | Form. |
| `.input-action` | Pulsante dentro `.input-icon`, a destra, per esempio mostra/nascondi password. |
| `button.link` | Pulsante con l'aspetto di un link di testo, per esempio "Registrati" o "Accedi". |
| `.spinner` / `.spinner-sm` / `.loading-state` / `.skeleton` | Caricamento. |
| `.state` (`.state-error`, `.state-success`, `.state-compact`) `.state-icon` `.state-title` `.state-text` | Vuoto, errore e successo, sempre con un'azione `.btn` se utile. Dentro `.auth-card` il padding è già azzerato. Un errore di caricamento usa `.state-error` con "Riprova", mai lo stato vuoto: "nessun risultato" solo quando la risposta è arrivata davvero vuota. |
| `.state-actions` | Più azioni in uno stato (es. "Riprova" + "Torna alla home"): affiancate, in colonna su telefono. |
| `toastService.show(msg, tipo, { label: 'Annulla', run })` | Toast con un'azione: resta 7 s invece di 4. Da usare dopo un'azione distruttiva fatta con un tocco (rimozione dalla lista, azzeramento) invece di chiedere conferma prima. |
| `.alert .alert-error/-success/-info/-warning` | Messaggio in linea. |
| `.chip` / `.chip-glass` | Etichette (generi) e link a pillola. |
| `.badge .badge-success/-warning/-error/-info/-accent` oppure `style="--tone: var(--status-watching)"` | Etichetta di stato colorata. |
| `.anime-grid` / `.anime-list` | Griglia e lista di card anime. |
| `<app-anime-card>` (`services/shared`) | **L'unica** card anime da usare nelle griglie. È un `<a>` verso `/anime/:id`, quindi si apre anche con Invio. Il contenuto extra, come i chip dei generi, si passa dentro il tag. |
| `<app-title-language-toggle>` (`services/shared`) | Scelta "Originale \| Inglese" dei titoli, uguale in ogni pagina. Funziona anche sopra i banner. |
| `.auth-page` `.auth-card` `.auth-card-icon` `.auth-title` `.auth-subtitle` `.auth-footer` | Pagine di login, password, verifica email e simili. |

## Altri token

- `--highlight-color`, `--highlight-hover` e `--highlight-gradient`: l'arancione della home (etichette HOT e della stagione). Si usano solo lì. È un arancione bruciato perché il testo bianco sopra deve reggere 4.5:1.
- **Navigazione:** si usa `<a routerLink class="btn …">`, mai `<button routerLink>` o un `<div (click)>`. Così il link si apre in una nuova scheda e funziona da tastiera.
- `--star-color`: le stelle del voto.
- `--header-height`: l'altezza dell'header, da usare nelle pagine a tutta altezza, per esempio `min-height: calc(100vh - var(--header-height))`.

## Colori delle categorie di generi

Si impostano con `--cat-genres`, `--cat-themes`, `--cat-demographics` e `--cat-explicit`: viola, verde acqua, ambra e rosso, con varianti per il tema scuro.
