// Aamutervehdyksen valittavat lisäosiot: jokainen osio ajaa yhden botin komennon (samat
// suoritaX-funktiot kuin slash-komennot ja /savu) ja liittää sen vastauksen aamun viestiin.
// Tämä katalogi on yhteinen botille (ajo) ja paneelille (valintalista + syötteiden tarkistus).
//
// args[].tyyppi: "teksti" (vapaa teksti), "valinta" (valinnat-lista), "luku" (kokonaisluku
// min–max) tai "laskuri" (palvelimen mukautettu laskuri, arvo = laskurin id).
// Pois jätetty tarkoituksella: /ai (maksullinen API, vaatii linkin), /uni (vaatii päivän
// unidatan) ja /lampo koti (rajattu tietyille käyttäjille — ei julkiseen aamuviestiin).

const OSAKE_VALINNAT = [
  { value: "", label: "Palvelimen oletus" },
  { value: "5d", label: "1 viikko" },
  { value: "1mo", label: "1 kuukausi" },
  { value: "3mo", label: "3 kuukautta" },
  { value: "1y", label: "1 vuosi" },
  { value: "5y", label: "5 vuotta" }
];

const AIKAVALI = { key: "aikavali", label: "Aikaväli", tyyppi: "valinta", valinnat: OSAKE_VALINNAT };
const KLUBI = { key: "klubi", label: "Klubin nimi", tyyppi: "teksti", pakollinen: true, placeholder: "esim. Trackmania" };

const AAMU_OSIOT = [
  // Nimipäivät & juhlat
  { value: "nimipäivät", kategoria: "Nimipäivät & juhlat", label: "📅 Nimipäivät", feature: "nimipäivät", args: [] },
  { value: "liputuspaiva", kategoria: "Nimipäivät & juhlat", label: "🇫🇮 Liputuspäivä", feature: "liputuspaiva", args: [] },
  { value: "joulu", kategoria: "Nimipäivät & juhlat", label: "🎄 Päiviä jouluun", feature: "joulu", args: [] },
  { value: "juhannus", kategoria: "Nimipäivät & juhlat", label: "🌿 Päiviä juhannukseen", feature: "juhannus", args: [] },
  { value: "laskuri", kategoria: "Nimipäivät & juhlat", label: "⏳ Mukautettu laskuri", feature: null,
    args: [{ key: "laskuri", label: "Laskuri", tyyppi: "laskuri", pakollinen: true }] },
  { value: "nimipaiva", kategoria: "Nimipäivät & juhlat", label: "🔍 Nimen nimipäivä", feature: "nimipaiva",
    args: [{ key: "nimi", label: "Nimi", tyyppi: "teksti", pakollinen: true, placeholder: "esim. Matti" }] },
  { value: "synttarit", kategoria: "Nimipäivät & juhlat", label: "🎂 Jäsenen syntymäpäivä", feature: "synttarit",
    args: [{ key: "haku", label: "Nimimerkki, käyttäjänimi tai ID", tyyppi: "teksti", pakollinen: true }] },
  { value: "nimihaku-etu", kategoria: "Nimipäivät & juhlat", label: "👤 Etunimihaku (DVV)", feature: "nimihaku.etu",
    args: [{ key: "nimi", label: "Etunimi", tyyppi: "teksti", pakollinen: true, placeholder: "esim. Kukka-Maaria" }] },
  { value: "nimihaku-suku", kategoria: "Nimipäivät & juhlat", label: "👥 Sukunimihaku (DVV)", feature: "nimihaku.suku",
    args: [{ key: "nimi", label: "Sukunimi", tyyppi: "teksti", pakollinen: true, placeholder: "esim. Virtanen" }] },

  // Sähkö & sää
  { value: "sahko", kategoria: "Sähkö & sää", label: "⚡ Sähkön hinta (/sahko)", feature: "sahko",
    args: [{ key: "nakyma", label: "Näkymä", tyyppi: "valinta", valinnat: [
      { value: "yhteenveto", label: "Yhteenveto" },
      { value: "matalin", label: "Halvimmat tunnit" },
      { value: "kallein", label: "Kalleimmat tunnit" },
      { value: "kaikki", label: "Koko päivän lista" },
      { value: "kuukausi", label: "Tämä kk vs viime kk" },
      { value: "huomenna", label: "Huomisen hinnat (jos julkaistu)" }
    ] }] },
  { value: "saa", kategoria: "Sähkö & sää", label: "🌤️ Sää", feature: "saa",
    args: [{ key: "kaupunki", label: "Kaupunki", tyyppi: "teksti", pakollinen: true, placeholder: "esim. Helsinki" }] },

  // Kurssit
  { value: "btc", kategoria: "Kurssit", label: "₿ Bitcoin (/btc)", feature: "btc", args: [AIKAVALI] },
  { value: "eth", kategoria: "Kurssit", label: "Ξ Ethereum (/eth)", feature: "eth", args: [AIKAVALI] },
  { value: "osake", kategoria: "Kurssit", label: "📈 Osakekurssi (/osake)", feature: "osake",
    args: [{ key: "haku", label: "Yhtiön nimi tai ticker", tyyppi: "teksti", pakollinen: true, placeholder: "esim. Nokia, AAPL" }, AIKAVALI] },

  // Liikenne
  { value: "liikenne-tie", kategoria: "Liikenne", label: "🚗 Tieliikenne", feature: "liikenne.tie", args: [] },
  { value: "liikenne-juna", kategoria: "Liikenne", label: "🚆 Junaliikenne", feature: "liikenne.juna", args: [] },
  { value: "liikenne-meri", kategoria: "Liikenne", label: "⚓ Merenkulku", feature: "liikenne.meri", args: [] },
  { value: "hsl-hairiot", kategoria: "Liikenne", label: "🚌 HSL-häiriöt", feature: "hsl.hairiot", args: [] },
  { value: "hsl-pysakki", kategoria: "Liikenne", label: "🚏 HSL-pysäkin lähdöt", feature: "hsl.pysakki",
    args: [
      { key: "nimi", label: "Pysäkin nimi", tyyppi: "teksti", pakollinen: true, placeholder: "esim. Kamppi" },
      { key: "linja", label: "Linja (valinnainen)", tyyppi: "teksti", placeholder: "esim. 20" }
    ] },

  // Uutiset & TV
  { value: "uutiset-luetuimmat", kategoria: "Uutiset & TV", label: "🔥 Ampparit — luetuimmat", feature: "uutiset.luetuimmat", args: [] },
  { value: "uutiset-uusimmat", kategoria: "Uutiset & TV", label: "🆕 Ampparit — uusimmat", feature: "uutiset.uusimmat", args: [] },
  { value: "th-uusimmat", kategoria: "Uutiset & TV", label: "📰 Tilannehuone — uusimmat", feature: "th.uusimmat", args: [] },
  { value: "th-lista", kategoria: "Uutiset & TV", label: "🚨 Tilannehuone — hälytyslista", feature: "th.lista", args: [] },
  { value: "th-haku", kategoria: "Uutiset & TV", label: "📍 Tilannehuone — hälytykset lähellä", feature: "th.haku",
    args: [
      { key: "paikkakunta", label: "Paikkakunta", tyyppi: "teksti", pakollinen: true, placeholder: "esim. Nurmijärvi" },
      { key: "km", label: "Säde km", tyyppi: "luku", min: 1, max: 300, placeholder: "100" }
    ] },
  { value: "leffat", kategoria: "Uutiset & TV", label: "🎬 Elokuvat TV:ssä", feature: "leffat",
    args: [{ key: "milloin", label: "Päivä", tyyppi: "valinta", valinnat: [
      { value: "tänään", label: "Tänään" }, { value: "huomenna", label: "Huomenna" }
    ] }] },

  // Alko & pelit
  { value: "alko-halvinhinta", kategoria: "Alko & pelit", label: "🍺 Alko — halvin hinta", feature: "alko.halvinhinta", args: [] },
  { value: "alko-halvinannos", kategoria: "Alko & pelit", label: "🍻 Alko — halvin annos", feature: "alko.halvinannos", args: [] },
  { value: "alko-dokaviteetti", kategoria: "Alko & pelit", label: "🥂 Alko — dokaviteetti", feature: "alko.dokaviteetti", args: [] },
  { value: "lotto", kategoria: "Alko & pelit", label: "🎱 Lotto — viimeisin rivi", feature: "lotto", args: [] },
  { value: "eurojaska", kategoria: "Alko & pelit", label: "⭐ Eurojackpot — viimeisin rivi", feature: "eurojaska", args: [] },
  { value: "pp2", kategoria: "Alko & pelit", label: "🎣 Pro Pilkki 2 -palvelin", feature: "pp2", args: [] },

  // Trackmania
  { value: "tm-ranking", kategoria: "Trackmania", label: "🏆 Klubin trophy-ranking", feature: "tm.ranking", args: [KLUBI] },
  { value: "tm-info", kategoria: "Trackmania", label: "ℹ️ Klubin tiedot", feature: "tm.info", args: [KLUBI] },
  { value: "tm-kampanjat", kategoria: "Trackmania", label: "📋 Klubin kampanjat", feature: "tm.kampanjat", args: [KLUBI] },
  { value: "tm-huoneet", kategoria: "Trackmania", label: "🖥️ Klubin huoneet", feature: "tm.huoneet", args: [KLUBI] },
  { value: "tm-aktiviteetit", kategoria: "Trackmania", label: "📂 Klubin aktiviteetit", feature: "tm.aktiviteetit", args: [KLUBI] },
  { value: "tm-shorts", kategoria: "Trackmania", label: "⏱️ Weekly Shorts", feature: "tm.shorts", args: [KLUBI] },
  { value: "tm-serveri", kategoria: "Trackmania", label: "🏁 Savun oma TM-palvelin", feature: "tm.serveri", args: [] },
  { value: "tm-n", kategoria: "Trackmania", label: "📰 Uusin TM-uutinen", feature: "tm.n", args: [] },
  { value: "tm-u", kategoria: "Trackmania", label: "🛠️ Uusin TM-päivitys", feature: "tm.u", args: [] },

  // Savu
  { value: "lampo-savu", kategoria: "Savu", label: "🐾 Savun sisäinen lämpötila", feature: "lampo.savu", args: [] },
  { value: "uptime", kategoria: "Savu", label: "🖥️ Käyntiaika ja kuormitus", feature: "uptime", args: [] }
];

const AAMU_OSIOT_MAX = 15;

// Oletustilan kiinteät osat, jotka voi nyt kytkeä erikseen pois.
const AAMU_PERUSOSAT = ["nimipaivat", "liputus", "synttarit", "sahko"];

function etsiAamuOsio(value) {
  return AAMU_OSIOT.find(o => o.value === value) || null;
}

function normalisoiAamuPerus(raw) {
  return Object.fromEntries(AAMU_PERUSOSAT.map(k => [k, raw?.[k] !== false]));
}

function satunnainenId() {
  return Math.random().toString(16).slice(2, 14).padEnd(12, "0");
}

// Siivoaa osiolistan: tuntemattomat toiminnot pois, vain katalogin tuntemat kentät, valinnat
// sallituista arvoista, luvut rajoihin. Pakollisen kentän puuttuminen EI pudota osiota (paneeli
// näyttää varoituksen), mutta botti ohittaa sen lähetyksessä.
function normalisoiAamuOsiot(raw) {
  if (!Array.isArray(raw)) return [];
  const kaytetyt = new Set();
  const tulos = [];
  for (const item of raw) {
    const osio = etsiAamuOsio(item?.toiminto);
    if (!osio) continue;
    let id = typeof item.id === "string" && /^[a-z0-9]{4,24}$/i.test(item.id) ? item.id : satunnainenId();
    while (kaytetyt.has(id)) id = satunnainenId();
    kaytetyt.add(id);
    const kentat = {};
    for (const arg of osio.args) {
      const arvo = item.kentat?.[arg.key];
      if (arg.tyyppi === "valinta") {
        kentat[arg.key] = arg.valinnat.some(v => v.value === arvo) ? arvo : arg.valinnat[0].value;
      } else if (arg.tyyppi === "luku") {
        const n = Number(arvo);
        kentat[arg.key] = arvo === "" || arvo == null || !Number.isFinite(n) ? ""
          : String(Math.min(arg.max, Math.max(arg.min, Math.round(n))));
      } else {
        kentat[arg.key] = typeof arvo === "string" ? arvo.trim().slice(0, 100) : "";
      }
    }
    tulos.push({ id, toiminto: osio.value, kentat });
    if (tulos.length >= AAMU_OSIOT_MAX) break;
  }
  return tulos;
}

function aamuOsioPuutteet(item) {
  const osio = etsiAamuOsio(item.toiminto);
  if (!osio) return ["tuntematon toiminto"];
  return osio.args.filter(a => a.pakollinen && !item.kentat?.[a.key]).map(a => a.label);
}

module.exports = {
  AAMU_OSIOT,
  AAMU_OSIOT_MAX,
  AAMU_PERUSOSAT,
  etsiAamuOsio,
  normalisoiAamuPerus,
  normalisoiAamuOsiot,
  aamuOsioPuutteet
};
