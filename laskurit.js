// Laskurit: joulu-, juhannus- ja mukautettujen laskurien muistutukset.
// Kaikki logiikka on täällä puhtaina funktioina, jotta config.js, botti ja paneeli käyttävät
// samoja sääntöjä ja niitä voi testata ilman Discordia (ks. tests/laskurit.test.js).
const crypto = require("crypto");

// Muistutusten ajat minuutteina ennen kohdehetkeä, aina viisi kappaletta; 0 = paikka ei käytössä.
const LASKURI_OLETUSAJAT = {
  joulu: [43200, 20160, 10080, 4320, 1440],
  juhannus: [43200, 20160, 10080, 4320, 1440],
  mukautettu: [10080, 1440, 180, 60, 10]
};
const MUISTUTUKSET_MAARA = 5;
const MUISTUTUS_MAX_MIN = 365 * 1440;
const MUKAUTETUT_MAX = 20;
// Yli tämän verran myöhässä oleva muistutus (botti oli alhaalla) vain kuitataan, koska sen
// teksti ("24 tuntia") ei enää pitäisi paikkaansa.
const MYOHASSA_MAX_MS = 10 * 60000;
const KIINTEAT = ["joulu", "juhannus"];

// WoW Forever oli ennen 18.11.2026 oma kiinteä laskurinsa (laskurit.wow + features["cron.wow"],
// alun perin 1.11. versiossa wowMuistutukset + channels.WOW_CHANNEL_ID). Nyt se on tavallinen
// mukautettu laskuri kiinteällä ID:llä, jotta migraatio on deterministinen eikä luo kaksoiskappaletta.
const WOW_MIGRAATIO_ID = "00000000f0f0";
// Botin omat (globaalit) slash-komennot. Mukautetun laskurin komento ei saa käyttää näitä nimiä,
// muuten Discord näyttäisi kaksi samannimistä komentoa. tests/laskurit.test.js tarkistaa, että lista
// kattaa kaikki botin komennot.
const VARATUT_KOMENNOT = new Set([
  "nimipäivät", "liputuspaiva", "joulu", "juhannus", "synttarit", "nimipaiva", "nimihaku", "sahko", "saa", "sää",
  "liikenne", "hsl", "lampo", "alko", "osake", "btc", "eth", "uni", "pp2", "ai", "uptime", "help", "savu",
  "uutiset", "th", "leffat", "lotto", "eurojaska", "tm"
]);
// Discordin sääntö: 1–32 merkkiä, pieniä kirjaimia (myös ä/ö/å), numeroita, - tai _.
const KOMENTO_MUOTO = /^[\p{Ll}\p{Lo}\p{N}_-]{1,32}$/u;

function komentoSyotteesta(raw) {
  return typeof raw === "string" ? raw.trim().replace(/^\//, "").replace(/\s+/g, "-").toLowerCase() : "";
}

// Kelvollinen komennon nimi tai "" (ei komentoa).
function normalisoiKomento(raw) {
  const k = komentoSyotteesta(raw);
  return KOMENTO_MUOTO.test(k) && !VARATUT_KOMENNOT.has(k) ? k : "";
}

// Paneelin tallennus: selkeä virheilmoitus ennen kuin normalisointi hiljaa pudottaisi komennon pois.
function laskuriKomentoVirhe(mukautetut) {
  const kaytetyt = new Set();
  for (const m of Array.isArray(mukautetut) ? mukautetut : []) {
    const k = komentoSyotteesta(m?.komento);
    if (!k) continue;
    const nimi = typeof m.nimi === "string" && m.nimi.trim() ? m.nimi.trim() : "Mukautettu laskuri";
    if (!KOMENTO_MUOTO.test(k)) return `Laskurin "${nimi}" komento /${k} ei kelpaa: käytä 1–32 pientä kirjainta, numeroa, - tai _.`;
    if (VARATUT_KOMENNOT.has(k)) return `Komento /${k} on jo botin oma komento — valitse laskurille toinen nimi.`;
    if (kaytetyt.has(k)) return `Komento /${k} on jo toisella laskurilla.`;
    kaytetyt.add(k);
  }
  return null;
}

const WOW_VANHA_TEKSTI = "⚔️ **WoW Forever** -julkaisuun on enää **{aika}**! Julkaisu {ajankohta} (Suomen aikaa).";

function normalisoiAjat(raw, oletus) {
  if (!Array.isArray(raw) || raw.length !== MUISTUTUKSET_MAARA) return [...oletus];
  const arvot = raw.map(Number);
  if (!arvot.every(n => Number.isInteger(n) && n >= 0 && n <= MUISTUTUS_MAX_MIN)) return [...oletus];
  return arvot;
}

// Katkaisee merkkijonon enintään max UTF-16-yksikköön rikkomatta emojia kahtia.
function katkaise(s, max) {
  let tulos = "";
  for (const merkki of s) {
    if (tulos.length + merkki.length > max) break;
    tulos += merkki;
  }
  return tulos;
}

// Vain Discordin numeerinen kanava-ID kelpaa: arvo päätyy paneelin HTML:ään ja botin lähetykseen.
function normalisoiKanava(raw) {
  const id = typeof raw === "string" ? raw.trim() : "";
  return /^\d{17,20}$/.test(id) ? id : "";
}

function normalisoiKiintea(raw, oletus) {
  return {
    channelId: normalisoiKanava(raw?.channelId),
    muistutukset: normalisoiAjat(raw?.muistutukset, oletus)
  };
}

function normalisoiMukautettu(raw, kaytetytIdt) {
  const nimi = typeof raw.nimi === "string" ? katkaise(raw.nimi.trim(), 60) : "";
  const emoji = typeof raw.emoji === "string" ? katkaise(raw.emoji.trim(), 8) : "";
  return {
    id: uniikkiId(raw.id, kaytetytIdt),
    nimi: nimi || "Mukautettu laskuri",
    emoji: emoji || "🎉",
    paiva: typeof raw.paiva === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.paiva) ? raw.paiva : "",
    aika: typeof raw.aika === "string" && /^\d{2}:\d{2}$/.test(raw.aika) ? raw.aika : "18:00",
    channelId: normalisoiKanava(raw.channelId),
    muistutukset: normalisoiAjat(raw.muistutukset, LASKURI_OLETUSAJAT.mukautettu),
    teksti: typeof raw.teksti === "string" ? raw.teksti.slice(0, 2000) : "",
    paalla: Boolean(raw.paalla),
    // Valinnainen oma slash-komento (ilman /-merkkiä), jolla jäsenet näkevät jäljellä olevan ajan.
    komento: normalisoiKomento(raw.komento)
  };
}

// Mukautetun laskurin ID on tilatiedoston avain: sen pitää olla uniikki (muuten kaksi laskuria
// nollaisivat toistensa kuittaukset joka kierros) ja lyhyt hex-merkkijono.
function uniikkiId(raw, kaytetytIdt) {
  let id = typeof raw === "string" && /^[a-f0-9]{1,32}$/.test(raw) ? raw : "";
  while (!id || kaytetytIdt.has(id)) id = crypto.randomBytes(6).toString("hex");
  kaytetytIdt.add(id);
  return id;
}

// Vanhat WoW-asetukset mukautetuksi laskuriksi, tai null jos niitä ei ole tai WoW-laskuri ei ollut
// käytössä (ei kanavaa eikä kytkintä päällä) — silloin sitä ei kannata luoda palvelimelle turhaan.
function vanhaWowMukautetuksi(rawGuild, raw) {
  let lahde = null;
  if (raw.wow && typeof raw.wow === "object") lahde = raw.wow;
  else if (!rawGuild?.laskurit) lahde = { channelId: rawGuild?.channels?.WOW_CHANNEL_ID, muistutukset: rawGuild?.wowMuistutukset };
  if (!lahde) return null;
  const channelId = normalisoiKanava(lahde.channelId);
  const paalla = rawGuild?.features?.["cron.wow"] === true;
  if (!channelId && !paalla) return null;
  return {
    id: WOW_MIGRAATIO_ID, nimi: "WoW Forever", emoji: "⚔️", paiva: "2026-11-05", aika: "01:00",
    channelId, muistutukset: normalisoiAjat(lahde.muistutukset, [1440, 720, 180, 60, 5]),
    teksti: WOW_VANHA_TEKSTI, paalla
  };
}

// rawGuild = palvelimen raaka-asetukset (features luetaan vain WoW-migraatiota varten).
function normalisoiLaskurit(rawGuild) {
  const raw = rawGuild?.laskurit && typeof rawGuild.laskurit === "object" ? rawGuild.laskurit : {};
  const idJoukko = new Set();
  let mukautetut = (Array.isArray(raw.mukautetut) ? raw.mukautetut : []).filter(m => m && typeof m === "object");
  const wow = vanhaWowMukautetuksi(rawGuild, raw);
  if (wow && !mukautetut.some(m => m.id === WOW_MIGRAATIO_ID)) mukautetut = [wow, ...mukautetut];
  return {
    joulu: normalisoiKiintea(raw.joulu, LASKURI_OLETUSAJAT.joulu),
    juhannus: normalisoiKiintea(raw.juhannus, LASKURI_OLETUSAJAT.juhannus),
    mukautetut: poistaKomentoTuplat(mukautetut.slice(0, MUKAUTETUT_MAX).map(m => normalisoiMukautettu(m, idJoukko)))
  };
}

// Sama komento kahdella laskurilla: vain ensimmäinen saa sen.
function poistaKomentoTuplat(lista) {
  const kaytetyt = new Set();
  return lista.map(m => {
    if (!m.komento) return m;
    if (kaytetyt.has(m.komento)) return { ...m, komento: "" };
    kaytetyt.add(m.komento);
    return m;
  });
}

// Helsingin paikallinen hetki → UTC-millisekunnit. Arvataan ensin talviaika (UTC+2) ja korjataan
// sen mukaan, mitä Helsingin kello arvatulla hetkellä oikeasti näyttää (kesäajassa UTC+3).
function helsinkiHetkiUtc(paiva, aika) {
  const [v, kk, pv] = paiva.split("-").map(Number);
  const [h, mi] = aika.split(":").map(Number);
  const tavoite = Date.UTC(v, kk - 1, pv, h, mi);
  let arvaus = tavoite - 2 * 3600000;
  for (let i = 0; i < 2; i++) {
    const osat = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
      timeZone: "Europe/Helsinki", hourCycle: "h23",
      year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit"
    }).formatToParts(arvaus).map(o => [o.type, o.value]));
    const nakyva = Date.UTC(+osat.year, +osat.month - 1, +osat.day, +osat.hour, +osat.minute);
    arvaus += tavoite - nakyva;
  }
  return arvaus;
}

function pvm(v, kk, pv) {
  return `${v}-${String(kk).padStart(2, "0")}-${String(pv).padStart(2, "0")}`;
}

// Juhannusaatto on 19.–25.6. välinen perjantai.
function juhannusaatonPaiva(vuosi) {
  const d = new Date(Date.UTC(vuosi, 5, 19));
  return 19 + ((5 - d.getUTCDay() + 7) % 7);
}

function helsinginVuosi(nyt) {
  return Number(new Intl.DateTimeFormat("en-US", { timeZone: "Europe/Helsinki", year: "numeric" }).format(nyt));
}

// Laskurin kohdehetki UTC-millisekunteina. Joulu ja juhannus: seuraava aatto, jonka alku
// (klo 00.00 Suomen aikaa) on vielä tulossa. Mukautettu ilman päivää → null.
function kohdehetki(avain, laskuri, nyt) {
  if (avain === "joulu" || avain === "juhannus") {
    const vuosi = helsinginVuosi(nyt);
    for (const v of [vuosi, vuosi + 1]) {
      const hetki = avain === "joulu"
        ? helsinkiHetkiUtc(pvm(v, 12, 24), "00:00")
        : helsinkiHetkiUtc(pvm(v, 6, juhannusaatonPaiva(v)), "00:00");
      if (hetki > nyt) return hetki;
    }
    return null;
  }
  if (!laskuri?.paiva) return null;
  return helsinkiHetkiUtc(laskuri.paiva, laskuri.aika || "00:00");
}

function laskuriLista(laskurit) {
  return [
    ...KIINTEAT.map(avain => ({ avain, tyyppi: avain, laskuri: laskurit[avain] })),
    ...laskurit.mukautetut.map(m => ({ avain: `muk:${m.id}`, tyyppi: "mukautettu", laskuri: m }))
  ];
}

// Aika suomeksi, esim. 1440 → "24 tuntia", 90 → "1 tunti ja 30 minuuttia". Tasan yksi
// vuorokausi näytetään tunteina ("24 tuntia" luontevampi kuin "1 päivä").
function muotoileMuistutusaika(minuutit) {
  const pv = Math.floor(minuutit / 1440), h = Math.floor((minuutit % 1440) / 60), m = minuutit % 60;
  const tasanVrk = pv === 1 && !h && !m;
  const osat = [];
  if (pv && !tasanVrk) osat.push(pv === 1 ? "1 päivä" : `${pv} päivää`);
  const tunnit = tasanVrk ? 24 : h;
  if (tunnit) osat.push(tunnit === 1 ? "1 tunti" : `${tunnit} tuntia`);
  if (m) osat.push(m === 1 ? "1 minuutti" : `${m} minuuttia`);
  return osat.length > 1 ? `${osat.slice(0, -1).join(", ")} ja ${osat[osat.length - 1]}` : osat[0];
}

// merkinta = { kohde, kasitellyt } tilatiedostosta. Jos kohde on vaihtunut (uusi vuosi tai
// mukautetun laskurin päivä muuttui), vanhat kuittaukset eivät enää koske tätä kohdetta.
function voimassaOlevat(merkinta, kohde) {
  return new Set(merkinta?.kohde === kohde ? merkinta.kasitellyt : []);
}

function erantyneet(merkinta, kohde, ajat, nyt) {
  if (nyt >= kohde) return { laheta: null, kuitattavat: [] };
  const kasitellyt = voimassaOlevat(merkinta, kohde);
  const kuitattavat = [...new Set(ajat)].filter(min => min > 0).sort((a, b) => b - a)
    .filter(min => nyt >= kohde - min * 60000 && !kasitellyt.has(min));
  if (!kuitattavat.length) return { laheta: null, kuitattavat };
  // Suurimmasta pienimpään, joten viimeinen on tuorein.
  const tuorein = kuitattavat[kuitattavat.length - 1];
  const myohassa = nyt - (kohde - tuorein * 60000);
  return { laheta: myohassa <= MYOHASSA_MAX_MS ? tuorein : null, kuitattavat };
}

function kuittaa(merkinta, kohde, minuutit) {
  return { kohde, kasitellyt: [...new Set([...voimassaOlevat(merkinta, kohde), ...minuutit])] };
}

// Muistutustilan "wow"-avain siirtyy migroidun mukautetun laskurin avaimelle (kohdehetki on sama,
// joten jo lähetetyt muistutukset pysyvät kuitattuina). Palauttaa null, jos mitään ei tarvinnut siirtää.
function migroiWowTila(tila) {
  let muuttui = false;
  const tulos = {};
  for (const [guildId, merkinnat] of Object.entries(tila || {})) {
    if (merkinnat && typeof merkinnat === "object" && "wow" in merkinnat) {
      const { wow, ...muut } = merkinnat;
      const uusiAvain = `muk:${WOW_MIGRAATIO_ID}`;
      tulos[guildId] = uusiAvain in muut ? muut : { ...muut, [uusiAvain]: wow };
      muuttui = true;
    } else {
      tulos[guildId] = merkinnat;
    }
  }
  return muuttui ? tulos : null;
}

// Discordin <t:…>-aikaleima näkyy lukijan Discord-sovelluksen kielellä (usein englanniksi), joten
// ajankohta kirjoitetaan viesteihin valmiiksi suomeksi Suomen ajassa, esim. "torstaina 5.11.2026 klo 1.00".
const VIIKONPAIVAT_ESSIIVI = ["sunnuntaina", "maanantaina", "tiistaina", "keskiviikkona", "torstaina", "perjantaina", "lauantaina"];

function muotoileAjankohta(ms, { kello = true } = {}) {
  const osat = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone: "Europe/Helsinki", hourCycle: "h23",
    year: "numeric", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit"
  }).formatToParts(ms).map(o => [o.type, o.value]));
  const viikonpaiva = new Date(Date.UTC(+osat.year, +osat.month - 1, +osat.day)).getUTCDay();
  const paiva = `${VIIKONPAIVAT_ESSIIVI[viikonpaiva]} ${+osat.day}.${+osat.month}.${osat.year}`;
  return kello ? `${paiva} klo ${+osat.hour}.${osat.minute}` : paiva;
}

const MUKAUTETTU_OLETUSTEKSTI = "{emoji} **{nimi}** alkaa **{aika}** päästä! {ajankohta}";

function rakennaLaskuriViesti(tyyppi, laskuri, kohde, minuutit) {
  const aika = muotoileMuistutusaika(minuutit);
  if (tyyppi === "joulu") return `🎄 Jouluaattoon on enää **${aika}**! Jouluaatto on ${muotoileAjankohta(kohde, { kello: false })}.`;
  if (tyyppi === "juhannus") return `🌿 Juhannusaattoon on enää **${aika}**! Juhannusaatto on ${muotoileAjankohta(kohde, { kello: false })}.`;
  const korvaukset = { nimi: laskuri.nimi, emoji: laskuri.emoji, aika, ajankohta: muotoileAjankohta(kohde) };
  return (laskuri.teksti?.trim() ? laskuri.teksti : MUKAUTETTU_OLETUSTEKSTI)
    .replace(/\{(nimi|emoji|aika|ajankohta)\}/g, (_, k) => korvaukset[k]);
}

// Jäljellä oleva aika lyhyesti, esim. "3 pv 4 h 12 min".
function muotoileJaljella(ms) {
  const min = Math.ceil(ms / 60000);
  const pv = Math.floor(min / 1440), h = Math.floor((min % 1440) / 60), m = min % 60;
  const osat = [];
  if (pv) osat.push(`${pv} pv`);
  if (h) osat.push(`${h} h`);
  if (m || !osat.length) osat.push(`${m} min`);
  return osat.join(" ");
}

// Palvelimelle rekisteröitävät laskurikomennot: [{ nimi, kuvaus }]. Discordin kuvaus on max 100 merkkiä.
function laskuriKomennot(laskurit) {
  return (laskurit?.mukautetut || []).filter(m => m.komento).map(m => ({
    nimi: m.komento,
    kuvaus: katkaise(`${m.emoji} ${m.nimi}: paljonko aikaa on jäljellä`, 100)
  }));
}

function etsiKomennolla(laskurit, komento) {
  return (laskurit?.mukautetut || []).find(m => m.komento && m.komento === komento) || null;
}

// Laskurikomennon vastauksen sisältö: { otsikko, kuvaus, ajankohta } (ajankohta null, jos päivää ei ole).
function laskuriKomentoVastaus(laskuri, nyt) {
  const otsikko = `${laskuri.emoji} ${laskuri.nimi}`;
  const kohde = kohdehetki(`muk:${laskuri.id}`, laskuri, nyt);
  if (kohde === null) return { otsikko, kuvaus: "Laskurille ei ole vielä asetettu päivää.", ajankohta: null };
  const ajankohta = `${muotoileAjankohta(kohde)} (Suomen aikaa)`;
  if (kohde <= nyt) return { otsikko, kuvaus: `🎉 **${laskuri.nimi}** on jo alkanut!`, ajankohta };
  return { otsikko, kuvaus: `⏳ Aikaa jäljellä: **${muotoileJaljella(kohde - nyt)}**`, ajankohta };
}

function etsiLaskuri(guildCfg, avain) {
  return laskuriLista(guildCfg.laskurit).find(x => x.avain === avain) || null;
}

// Paneelin "Lähetä nyt" ja botin suoritus tarkistavat samat ehdot; null = kunnossa.
function laskuriTriggerVirhe(guildCfg, avain, nyt) {
  const loydetty = etsiLaskuri(guildCfg, avain);
  if (!loydetty) return "Tuntematon laskuri — tallenna asetukset ensin.";
  if (!loydetty.laskuri.channelId) return "Valitse laskurille kanava ja tallenna ensin.";
  const kohde = kohdehetki(avain, loydetty.laskuri, nyt);
  if (kohde === null || kohde <= nyt) return "Laskurin ajankohta on jo ohi.";
  return null;
}

// Lähettää laskurin viestin heti senhetkisellä jäljellä olevalla ajalla, kytkimestä välittämättä.
// Ei koske muistutusten kuittauksiin.
async function lahetaLaskuriNyt({ guildId, guildCfg, avain, laheta, nyt }) {
  const virhe = laskuriTriggerVirhe(guildCfg, avain, nyt);
  if (virhe) throw new Error(virhe);
  const { tyyppi, laskuri } = etsiLaskuri(guildCfg, avain);
  const kohde = kohdehetki(avain, laskuri, nyt);
  const minuutit = Math.max(1, Math.round((kohde - nyt) / 60000));
  await laheta(guildId, laskuri.channelId, rakennaLaskuriViesti(tyyppi, laskuri, kohde, minuutit));
}

// Yksi muistutuskierros kaikille palvelimille. tila = { guildId: { laskuriAvain: { kohde, kasitellyt } } };
// palauttaa päivitetyn tilan. Epäonnistunutta lähetystä ei kuitata, jotta se yritetään uudelleen
// (MYOHASSA_MAX_MS:n jälkeen se kuitataan lähettämättä).
async function ajaLaskuriMuistutukset({ guildIdt, haeGuildConfig, onFeature, laheta, tila, nyt, loki }) {
  const uusiTila = { ...tila };
  let muuttui = false;
  for (const guildId of guildIdt) {
    const guildCfg = haeGuildConfig(guildId);
    for (const { avain, tyyppi, laskuri } of laskuriLista(guildCfg.laskurit)) {
      const paalla = tyyppi === "mukautettu" ? laskuri.paalla : onFeature(guildId, `cron.${tyyppi}`);
      if (!paalla || !laskuri.channelId) continue;
      const kohde = kohdehetki(avain, laskuri, nyt);
      if (kohde === null) continue;

      const merkinta = uusiTila[guildId]?.[avain];
      const { laheta: minuutit, kuitattavat } = erantyneet(merkinta, kohde, laskuri.muistutukset, nyt);
      if (!kuitattavat.length) continue;
      if (minuutit !== null) {
        try {
          await laheta(guildId, laskuri.channelId, rakennaLaskuriViesti(tyyppi, laskuri, kohde, minuutit));
        } catch (err) {
          loki(`Laskurimuistutus (${avain}, ${minuutit} min, palvelin ${guildId}) epäonnistui: ${err.message}`);
          continue;
        }
      }
      uusiTila[guildId] = { ...uusiTila[guildId], [avain]: kuittaa(merkinta, kohde, kuitattavat) };
      muuttui = true;
    }
  }
  return { tila: uusiTila, muuttui };
}

// Lähettää vain saman palvelimen kanavalle: kanava-ID tulee palvelimen ylläpitäjältä, eikä sillä
// saa päästä postaamaan toisen palvelimen kanaville.
async function lahetaOmalleKanavalle({ haeKanava, guildId, kanavaId, teksti }) {
  const kanava = await haeKanava(kanavaId);
  if (!kanava || kanava.guildId !== guildId) throw new Error("Kanava ei kuulu tälle palvelimelle.");
  await kanava.send(teksti);
}

// Ajastettu kierros ei saa käynnistyä edellisen ollessa kesken (hidas Discord-API): molemmat
// lukisivat saman tilan ja lähettäisivät saman muistutuksen.
function yksiKerrallaan(fn) {
  let kesken = false;
  return async () => {
    if (kesken) return;
    kesken = true;
    try { return await fn(); } finally { kesken = false; }
  };
}

// Paneelin tallennus: body.laskurit on aina koko lohko. Jos se puuttuu (esim. vanha, välimuistissa
// oleva paneelisivu), nykyiset asetukset säilyvät sellaisinaan.
function seuraavatLaskurit(current, body) {
  if (!body?.laskurit || typeof body.laskurit !== "object") return current.laskurit;
  return normalisoiLaskurit({ laskurit: body.laskurit });
}

// Paneelin info-riviä varten: laskuriavain -> kohdehetki (ms) tai null.
function laskuriKohteet(laskurit, nyt) {
  return Object.fromEntries(laskuriLista(laskurit).map(({ avain, laskuri }) => [avain, kohdehetki(avain, laskuri, nyt)]));
}

// Muutoslokin rivit paneelin audit-lokiin.
function laskuriMuutokset(ennen, jalkeen) {
  const rivit = [];
  for (const avain of KIINTEAT) {
    const a = ennen?.[avain] || {}, b = jalkeen[avain];
    if (a.channelId !== b.channelId) rivit.push(`laskuri ${avain}: kanava ${a.channelId ?? ""} → ${b.channelId}`);
    if (JSON.stringify(a.muistutukset) !== JSON.stringify(b.muistutukset)) {
      rivit.push(`laskuri ${avain}: ajat ${(a.muistutukset || []).join(", ")} → ${b.muistutukset.join(", ")}`);
    }
  }
  if (JSON.stringify(ennen?.mukautetut) !== JSON.stringify(jalkeen.mukautetut)) {
    rivit.push(`mukautetut laskurit muokattu (${ennen?.mukautetut?.length || 0} → ${jalkeen.mukautetut.length} kpl)`);
  }
  return rivit;
}

module.exports = {
  WOW_MIGRAATIO_ID,
  VARATUT_KOMENNOT,
  normalisoiKomento,
  laskuriKomentoVirhe,
  laskuriKomennot,
  etsiKomennolla,
  laskuriKomentoVastaus,
  muotoileJaljella,
  LASKURI_OLETUSAJAT,
  MUISTUTUS_MAX_MIN,
  MUKAUTETUT_MAX,
  MYOHASSA_MAX_MS,
  normalisoiAjat,
  normalisoiLaskurit,
  helsinkiHetkiUtc,
  kohdehetki,
  laskuriLista,
  muotoileMuistutusaika,
  muotoileAjankohta,
  erantyneet,
  kuittaa,
  migroiWowTila,
  rakennaLaskuriViesti,
  laskuriTriggerVirhe,
  lahetaLaskuriNyt,
  ajaLaskuriMuistutukset,
  seuraavatLaskurit,
  laskuriMuutokset,
  laskuriKohteet,
  lahetaOmalleKanavalle,
  yksiKerrallaan
};
