# Muutoshistoria

Kaikki merkittävät muutokset kirjataan tähän tiedostoon. Versiot nimetään julkaisupäivän mukaan (`VVVV.KK.PP`).

## [2026.12.2] - 2026-12-02

### Lisätty
- **Aamutervehdyksen lisäosiot**: tervehdyksen perään voi liittää minkä tahansa komennon tuloksen paneelista valiten, esimerkiksi `/btc`, `/eth`, `/osake`, `/sahko` (mikä tahansa näkymä), sää, liikenne, HSL, uutiset, Tilannehuone, TV:n elokuvat, Alko, Lotto, Trackmania, PP2, omat laskurit ja uptime. Valittavana on 44 osiota, joista käyttöön voi ottaa enintään 15 kerrallaan ja niiden järjestystä voi muuttaa. Osiot toimivat sekä oletus- että mukautetussa tilassa.
- Aamutervehdyksen oletusosat (nimipäivät, liputuspäivä, syntymäpäivät, **sähkön hinta**) voi kytkeä pois yksitellen.
- Pitkä tervehdys jaetaan automaattisesti useaan viestiin Discordin rajojen mukaan (10 embediä, 10 liitettä, 6000 merkkiä).
- Uusi jaettu moduuli `aamuosiot.js`.
- `.env.example`, `CHANGELOG.md`, `deploy/` (systemd- ja nginx-esimerkit) ja `.gitignore`.

### Muutettu
- Kovakoodatut asetukset siirretty ympäristömuuttujiin: `SUPER_ADMIN_IDS`, `LAMPO_HALYTYS_USER_ID`, `PP2_PALVELIN_NIMI`, `TM_DEDICATED_CFG_PATH`, `TM_XMLRPC_HOST`, `TM_XMLRPC_PORT` ja `TM_JOIN_ADDRESS`.
- Pääohjelma on nyt `bot.js`, ja `package.json` sisältää skriptit `start`, `panel`, `install:all` ja `test`.

## [2026.11.29] - 2026-11-29

### Korjattu
- `/sahko huomenna` ja `/sahko kuukausi` näyttävät nyt hinnat ALV 25,5 % mukaan lukien, kuten muutkin `/sahko`-näkymät. Negatiivisiin hintoihin ei lisätä veroa.

## [2026.11.18] - 2026-11-18

### Lisätty
- Omille laskureille voi rekisteröidä oman slash-komennon (palvelinkohtainen guild-komento).

### Muutettu
- WoW Forever -laskuri on nyt tavallinen mukautettu laskuri. Komento `/wow` poistettiin.

### Korjattu
- Paneeli saattoi jumittua englanninkielisenä, koska käännöksen MutationObserver kirjoitti samaa tekstiä uudelleen loputtomasti.

## [2026.11.01] - 2026-11-01

### Lisätty
- **Laskurit-kortti**: joulu, juhannus ja enintään 20 omaa laskuria. Jokaisella on oma kanava, päälle/pois-kytkin ja säädettävät muistutukset ennen h-hetkeä (oletuksena 7 vrk, 24 h, 3 h, 1 h ja 10 min). Muistutusten tila säilyy uudelleenkäynnistysten yli.

## [2026.10.25] - 2026-10-25

### Lisätty
- `/ai`: tunnistaa tekoälyllä tehdyn kuvan tai äänen OpenAI:n Content Provenance -rajapinnalla (C2PA ja SynthID). Tiedoston tyyppi tunnistetaan sisällöstä, linkeistä estetään LAN-osoitteet, ja käyttäjäkohtainen jäähy on 20 s.
- Paneelin englanninkielinen käännös (`admin-kaannokset.js`).
- Yhteinen yläpalkki ja teema kaikille sivuille (`frontend/assets/`).

### Muutettu
- Ulkoasu uudistettu "SAVU_OS"-tyyliin: ikkunamaiset kortit, terävät kulmat ja pikseliruudukkotausta.

### Korjattu
- Botti jumittui 100 %:n suoritinkuormaan kesäajan päättymisyönä node-cron 4.2.1:n bugin vuoksi. Päivitetty node-cron 4.6.0:aan.
- Paneelin kirjautuminen epäonnistui, jos se aloitettiin eri osoitteesta kuin `PANEL_BASE_URL`.

## [2026.10.17] - 2026-10-17

### Korjattu
- `tm.js` tarkistaa ensin, vastaako palvelimen portti, ennen kuin se avaa GbxClient-yhteyden. Muuten pois päältä oleva Trackmania-palvelin kaatoi koko prosessin.

## [2026.10.12] - 2026-10-12

### Lisätty
- `/th uusimmat`, `/th lista` ja `/th haku <paikkakunta> [km]`: Tilannehuone.fi:n uutiset ja hälytykset.

## [2026.10.11] - 2026-10-11

### Lisätty
- `/tm n` (uusin uutinen) ja `/tm u` (uusin päivitys) trackmania.com:sta.
- Trackmania-uutisten ja -päivitysten automaattinen postaus 15 minuutin välein omalle kanavalle.

## [2026.10.10] - 2026-10-10

### Korjattu
- Lotto- ja Eurojackpot-tulokset haetaan nyt Veikkauksen virallisesta JSON-rajapinnasta, koska aiemmin käytetyt sivut muuttuivat ja haku lakkasi toimimasta.

## [2026.10.07] - 2026-10-07

### Lisätty
- Paneelin 💬 Viestit-kortti: yksityisviestit ja kanavachatti botin nimissä. Viestiin lisätään lähettäneen ylläpitäjän allekirjoitus.

## [2026.10.03] - 2026-10-03

### Lisätty
- Lotto- ja Eurojackpot-tulosten automaattinen postaus arvontailtoina, sekä "Lähetä nyt" -painikkeet paneeliin.

## [2026.09] - 2026-08 … 2026-09

### Lisätty
- `/leffat [tänään|huomenna]`: päivän elokuvat TV:ssä (Iltalehti).
- `/synttarit <haku>`: palvelimen jäsenen syntymäpäivä.
- `/hsl hairiot` ja `/hsl pysakki <nimi> [linja]`.
- `/sää`-alias.

## [2026.07.22] - 2026-07

### Lisätty
- **Web-hallintapaneeli** Discord-kirjautumisella: palvelinkohtaiset asetukset, ominaisuuksien kytkimet, kanavat, ajastukset, ylläpitäjät, muutosloki, JSON-datatiedostojen muokkaus ja syntymäpäivien hallinta.
- Useamman palvelimen tuki: jokaisella palvelimella omat asetukset tiedostossa `config.json`.
- Mukautetut ilmoitukset ja mukautettu aamutervehdys.
- `/savu`-komentovalikko ja `/help`-kategoriat.
- `/saa` näyttää nyt myös auringonnousun ja -laskun, päivän ylimmän lämpötilan ja lumisateen.
- `/lampo koti|savu`, `/alko`, `/liikenne tie|juna|meri`, `/btc`, `/eth`, `/uptime`, `/liputuspaiva` ja `/pp2`.

## [2026.07.17] - 2026-07-17

### Lisätty
- Laaja uudistus: `/saa`, `/osake` kaavioineen, `/sahko`-näkymät ja kaaviot, `/uutiset`, `/nimihaku` (DVV), `/uni` ja `/tm`-klubikomennot.

## [2026.04.09] - 2026-04-09

### Lisätty
- Ensimmäinen julkinen versio: aamun nimipäivä-, liputuspäivä- ja pörssisähköviesti klo 06:00 sekä komennot `/nimipäivät`, `/nimipäivähaku` ja `/sahko`.
