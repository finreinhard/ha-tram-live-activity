// Tram board panel for Home Assistant. Belongs to packages/tram_board.yaml.
// Data comes from script.tram_board_data; this file only displays it.

const REFRESH_MS = 60_000;
const ICON = {
  menu: "M3,6H21V8H3V6M3,11H21V13H3V11M3,16H21V18H3V16Z",
  refresh:
    "M17.65,6.35C16.2,4.9 14.21,4 12,4A8,8 0 0,0 4,12A8,8 0 0,0 12,20C15.73,20 18.84,17.45 19.73,14H17.65C16.83,16.33 14.61,18 12,18A6,6 0 0,1 6,12A6,6 0 0,1 12,6C13.66,6 15.14,6.69 16.22,7.78L13,11H20V4L17.65,6.35Z",
  warning: "M13,14H11V10H13M13,18H11V16H13M1,21H23L12,2L1,21Z",
};

const esc = (value) =>
  String(value).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const icon = (name) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[name]}"/></svg>`;
const clock = (iso, timeZone) =>
  new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone });

/** Line colour plus black or white text, whichever is easier to read on it. */
function badgeStyle({ color }) {
  const value = /^[0-9a-f]{6}$/i.test(color) ? color : "546e7a";
  const [r, g, b] = [0, 2, 4].map((i) => (parseInt(value.slice(i, i + 2), 16) / 255) ** 2.2);
  const brightness = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  return `background:#${value};color:${brightness > 0.18 ? "#000" : "#fff"}`;
}

function status(d) {
  if (d.cancelled) return ["bad", "fällt aus"];
  if (!d.live) return ["plan", "nur Fahrplan"];
  const delay = Math.round((new Date(d.departure) - new Date(d.planned)) / 60_000);
  if (delay > 0) return [delay >= 5 ? "bad" : "late", `+${delay} min`];
  if (delay < 0) return ["late", `${-delay} min früher`];
  return ["good", "pünktlich"];
}

const STYLE = `
  :host { display: block; min-height: 100vh; box-sizing: border-box;
    background: var(--primary-background-color); color: var(--primary-text-color);
    font-family: var(--ha-font-family-body, Roboto, system-ui, sans-serif);
    padding-bottom: calc(24px + env(safe-area-inset-bottom)); }
  header { position: sticky; top: 0; z-index: 1; display: flex; align-items: center; gap: 4px;
    min-height: 56px; padding: env(safe-area-inset-top) 8px 0;
    background: var(--app-header-background-color, var(--primary-color));
    color: var(--app-header-text-color, #fff); }
  header h1 { flex: 1; margin: 0 8px; font-size: 20px; font-weight: 500; }
  button { width: 48px; height: 48px; padding: 12px; border: 0; border-radius: 50%;
    background: none; color: inherit; cursor: pointer; }
  svg { width: 24px; height: 24px; fill: currentColor; display: block; }
  .loading svg { animation: spin 1s linear infinite; }
  @keyframes spin { to { transform: rotate(360deg); } }
  main { max-width: 1100px; margin: 0 auto; padding: 8px 16px; }
  .updated { margin: 8px 0 0; font-size: 14px; color: var(--secondary-text-color); }
  .notice { margin: 12px 0 0; padding: 12px 16px; border-radius: 12px; font-size: 15px;
    border: 1px solid var(--warning-color, #ffa600); }
  h2 { margin: 24px 0 12px; font-size: 18px; font-weight: 600; }
  .stops { display: grid; gap: 12px; grid-template-columns: repeat(auto-fill, minmax(min(320px, 100%), 1fr)); }
  article { overflow: hidden; border-radius: var(--ha-card-border-radius, 12px);
    background: var(--card-background-color); border: 1px solid var(--divider-color); }
  .head { display: flex; align-items: center; gap: 12px; padding: 10px 16px; min-height: 26px;
    background: var(--secondary-background-color); }
  .head b { font-size: 26px; line-height: 1; min-width: 20px; }
  .head span { font-size: 15px; font-weight: 500; }
  .badge { flex: none; min-width: 24px; box-sizing: border-box; padding: 2px 6px; border-radius: 6px;
    text-align: center; font-size: 15px; line-height: 20px; font-weight: 700; }
  .trip { display: grid; grid-template-columns: 68px 1fr auto; column-gap: 12px; align-items: baseline;
    padding: 12px 16px; }
  .trip + .trip { border-top: 1px solid var(--divider-color); }
  .min { font-size: 22px; font-weight: 600; font-variant-numeric: tabular-nums; }
  .min small { font-size: 14px; font-weight: 500; }
  .to { display: flex; align-items: baseline; gap: 8px; font-size: 16px; font-weight: 500; overflow-wrap: anywhere; }
  .status { font-size: 14px; font-weight: 600; white-space: nowrap; }
  .good { color: var(--tram-good); } .late { color: var(--tram-late); }
  .bad { color: var(--tram-bad); } .plan { color: var(--secondary-text-color); font-weight: 400; }
  :host { --tram-good: #1b7a34; --tram-late: #a35200; --tram-bad: #c62828; }
  :host(.dark) { --tram-good: #66d17f; --tram-late: #ffb74d; --tram-bad: #ff8a80; }
  .time { font-size: 14px; color: var(--secondary-text-color); font-variant-numeric: tabular-nums; }
  .time s { opacity: .75; }
  .via { grid-column: 2 / -1; display: flex; flex-wrap: wrap; gap: 2px 16px; font-size: 14px;
    margin-top: 4px; color: var(--secondary-text-color); font-variant-numeric: tabular-nums; }
  .via strong { color: var(--primary-text-color); font-weight: 600; }
  .via .skipped { display: inline-flex; align-items: center; gap: 4px; color: var(--tram-late); }
  .via svg { width: 16px; height: 16px; }
  .cancelled .to > span, .cancelled .min { text-decoration: line-through; opacity: .6; }
  footer { margin-top: 24px; font-size: 13px; color: var(--secondary-text-color); }
  a { color: inherit; }
`;

class TramBoard extends HTMLElement {
  #hass;
  #boards = null;
  #directions = [];
  #updated = null;
  #failed = false;
  #loading = false;
  #timers = [];
  #onVisible = () => this.#refreshIfOld();

  constructor() {
    super();
    this.attachShadow({ mode: "open" }).innerHTML = `
      <style>${STYLE}</style>
      <header>
        <button id="menu" aria-label="Menü" hidden>${icon("menu")}</button>
        <h1>Bahnen</h1>
        <button id="refresh" aria-label="Aktualisieren">${icon("refresh")}</button>
      </header>
      <main></main>`;
    this.#el("#menu").onclick = () =>
      this.dispatchEvent(new CustomEvent("hass-toggle-menu", { bubbles: true, composed: true }));
    this.#el("#refresh").onclick = () => this.#load();
  }

  // Home Assistant sets these two from outside.
  set hass(hass) {
    const first = !this.#hass;
    this.#hass = hass;
    this.classList.toggle("dark", Boolean(hass.themes?.darkMode));
    if (first && this.isConnected) this.#load();
  }
  set narrow(narrow) {
    this.#el("#menu").hidden = !narrow;
  }

  connectedCallback() {
    this.#render();
    if (this.#hass) this.#refreshIfOld();
    this.#timers = [
      setInterval(() => this.#refreshIfOld(), 5_000),
      setInterval(() => this.#render(), 10_000), // minutes count down between refreshes
    ];
    document.addEventListener("visibilitychange", this.#onVisible);
  }
  disconnectedCallback() {
    this.#timers.forEach(clearInterval);
    document.removeEventListener("visibilitychange", this.#onVisible);
  }

  #el(selector) {
    return this.shadowRoot.querySelector(selector);
  }

  #lastTry = 0;
  #refreshIfOld() {
    if (!document.hidden && Date.now() - this.#lastTry >= REFRESH_MS) this.#load();
  }

  async #load() {
    if (this.#loading || !this.#hass) return;
    this.#loading = true;
    this.#lastTry = Date.now();
    this.#el("#refresh").classList.add("loading");
    try {
      const { response } = await this.#hass.callWS({
        type: "call_service",
        domain: "script",
        service: "tram_board_data",
        service_data: {},
        return_response: true,
      });
      const old = this.#boards;
      this.#directions = response.directions;
      // Keep the last known departures of a stop whose request failed.
      this.#boards = response.boards.map((b, i) =>
        b.ok ? b : { ...b, departures: old?.[i]?.departures ?? [] },
      );
      this.#failed = response.boards.some((b) => !b.ok);
      if (!this.#failed) this.#updated = new Date();
    } catch (error) {
      console.error("tram-board", error);
      this.#failed = true;
    }
    this.#loading = false;
    this.#el("#refresh").classList.remove("loading");
    this.#render();
  }

  #render() {
    const main = this.#el("main");
    if (!this.#boards) {
      main.innerHTML = this.#failed
        ? `<p class="notice">Abfahrten konnten nicht geladen werden. Tippe oben rechts, um es noch einmal zu versuchen.</p>`
        : `<p class="updated">Abfahrten werden geladen …</p>`;
      return;
    }
    const updated = this.#updated
      ? `Zuletzt aktualisiert um ${this.#updated.toLocaleTimeString("de-DE")}`
      : "Noch nicht vollständig geladen";
    main.innerHTML = `
      <p class="updated">${updated}</p>
      ${this.#failed ? `<p class="notice">Die letzte Aktualisierung hat nicht geklappt. Die Zeiten können veraltet sein.</p>` : ""}
      ${this.#directions.map(({ id, title }) => this.#section(id, title)).join("")}
      <footer>Daten: <a href="https://transitous.org/sources/" target="_blank" rel="noreferrer">Transitous</a></footer>`;
  }

  #section(direction, title) {
    const cards = this.#boards
      .map((board) => this.#card(board, direction))
      .filter(Boolean);
    return `<h2>${esc(title)}</h2>${
      cards.length ? `<div class="stops">${cards.join("")}</div>` : `<p class="updated">Keine Bahnen</p>`
    }`;
  }

  #card({ stop, show, departures }, direction) {
    const trips = departures
      .filter((d) => d.direction === direction && new Date(d.departure) >= Date.now())
      .sort((a, b) => new Date(a.departure) - new Date(b.departure))
      .slice(0, show);
    if (!trips.length) return "";

    // A stop with a single line gets a header in its colour, otherwise every tram gets a badge.
    const singleLine = new Set(departures.map((d) => d.line)).size === 1;
    const header = singleLine
      ? `<div class="head" style="${badgeStyle(trips[0])}"><b>${esc(trips[0].line)}</b><span>ab ${esc(stop)}</span></div>`
      : `<div class="head"><span>ab ${esc(stop)}</span></div>`;
    return `<article>${header}${trips.map((d) => this.#trip(d, !singleLine)).join("")}</article>`;
  }

  #trip(d, withBadge) {
    const time = (iso) => clock(iso, this.#hass?.config?.time_zone);
    const minutes = Math.floor((new Date(d.departure) - Date.now()) / 60_000);
    const [tone, label] = status(d);
    const moved = d.live && time(d.departure) !== time(d.planned);
    const via = d.cancelled
      ? ""
      : d.via
          .map(({ name, arrival }) =>
            arrival
              ? `<span>${esc(name)} <strong>${time(arrival)}</strong></span>`
              : `<span class="skipped" role="img" aria-label="${esc(name)}: kein Halt">${icon("warning")}${esc(name)}</span>`,
          )
          .join("");
    return `
      <div class="trip ${d.cancelled ? "cancelled" : ""}">
        <span class="min">${minutes < 1 ? "jetzt" : `${minutes} <small>min</small>`}</span>
        <span class="to">${withBadge ? `<b class="badge" style="${badgeStyle(d)}">${esc(d.line)}</b>` : ""}<span>${esc(d.to)}</span></span>
        <span class="status ${tone}">${label}</span>
        <span></span>
        <span class="time">${moved ? `<s>${time(d.planned)}</s> ` : ""}${time(d.departure)} Uhr</span>
        <span></span>
        ${via ? `<div class="via">${via}</div>` : ""}
      </div>`;
  }
}

customElements.define("tram-board", TramBoard);
