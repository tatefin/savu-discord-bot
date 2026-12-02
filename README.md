# 🐾 Nimipäivä- ja Pörssisähkö-botti

Suomenkielinen Discord-botti, joka toivottaa joka aamu hyvää huomenta päivän nimipäivillä, liputuspäivällä, syntymäpäivillä ja pörssisähkön hinnalla, ja jolla on lisäksi kymmeniä slash-komentoja säästä ja kryptokursseista Trackmaniaan ja Alkon hintavertailuun. Mukana on myös **web-hallintapaneeli** (Discord-kirjautuminen), josta jokainen palvelin säätää omat asetuksensa.

Luo botti ensin [Discord Developer Portalissa](https://discord.com/developers/applications).

---

## ✨ Ominaisuudet

### Ajastetut viestit (palvelinkohtaiset, säädetään paneelista)
- **Aamutervehdys**: oletuksena nimipäivät, liputuspäivä, syntymäpäivät ja sähkön hinta kaavioineen. Jokaisen osan voi kytkeä pois, tai tervehdyksen voi kirjoittaa kokonaan itse merkinnöillä `{nimipäivät}`, `{syntymäpäivät}`, `{liputuspäivä}` ja `{sähkö}`.
  - **Lisäosiot**: tervehdyksen perään voi liittää minkä tahansa komennon tuloksen, esimerkiksi `/btc`, `/eth`, `/osake`, `/sahko huomenna`, sään, liikennetiedotteet, uutiset tai TV:n elokuvat. Osioita voi olla enintään 15, niiden järjestystä voi muuttaa, ja jos sisältö ei mahdu yhteen viestiin, botti jakaa sen useampaan.
- **Uutiskooste** (Ampparit.com, luetuimmat ja uusimmat).
- **Pro Pilkki 2** -palvelimen viikkoilmoitus.
- **Lotto- ja Eurojackpot-tulokset** postataan heti arvonnan jälkeen (Veikkauksen API).
- **Trackmania-uutiset ja -päivitykset** (trackmania.com).
- **Laskurit**: joulu, juhannus ja enintään 20 omaa laskuria. Jokaisella on muistutukset ennen h-hetkeä, ja omille laskureille voi halutessa rekisteröidä myös oman slash-komennon.
- **Mukautetut ilmoitukset**: rajaton määrä omia viestejä omille kanaville, joko päivittäin, valittuina viikonpäivinä tai kertaluontoisesti.

### Slash-komennot
| Kategoria | Komennot |
|---|---|
| 📅 Nimipäivät & juhlat | `/nimipäivät`, `/liputuspaiva`, `/nimipaiva <nimi>`, `/synttarit <haku>`, `/nimihaku etu\|suku <nimi>` (DVV), `/joulu`, `/juhannus` |
| ⚡ Sähkö & sää | `/sahko [yhteenveto\|matalin\|kallein\|kaikki\|kuukausi\|huomenna]` (hinnat sis. ALV 25,5 %), `/saa <kaupunki>` |
| 📈 Kurssit | `/osake <haku> [aikaväli]`, `/btc`, `/eth` (Yahoo Finance + kaavio) |
| 🚦 Liikenne | `/liikenne tie\|juna\|meri` (Fintraffic), `/hsl hairiot`, `/hsl pysakki <nimi> [linja]` |
| 📰 Uutiset & TV | `/uutiset luetuimmat\|uusimmat`, `/th uusimmat\|lista\|haku` (Tilannehuone.fi), `/leffat [tänään\|huomenna]` |
| 🍺 Alko & pelit | `/alko halvinhinta\|halvinannos\|dokaviteetti`, `/lotto`, `/eurojaska`, `/pp2` |
| 🏆 Trackmania | `/tm ranking\|info\|kampanjat\|huoneet\|aktiviteetit\|shorts <klubi>`, `/tm serveri`, `/tm n`, `/tm u` |
| 🌡️ Muut | `/lampo koti\|savu`, `/uni`, `/ai` (tunnistaa tekoälyn tekemän kuvan tai äänen), `/uptime` |
| 🐾 Valikot | `/help` (ohjeet kategorioittain), `/savu` (pudotusvalikko, joka suorittaa komennon) |

Jokaisen komennon voi kytkeä palvelinkohtaisesti pois paneelista.

### Hallintapaneeli (`panel/`)
- Kirjautuminen Discordilla. Pääylläpitäjät näkevät kaikki palvelimet, palvelinkohtaiset ylläpitäjät vain omansa.
- Ominaisuuksien kytkimet, kanavat, ajastukset, aamutervehdyksen sisältö, laskurit, mukautetut ilmoitukset ja syntymäpäivät.
- "Lähetä nyt" -painikkeet jokaiselle ajastukselle.
- 💬 Viestit: yksityisviestit ja kanavachatti botin nimissä.
- Botin tilarivit (presence), JSON-datatiedostojen muokkaus ja muutosloki (audit log).
- Kielet suomi ja englanti.
- Julkiset sivut `/pp2`, `/trackmania` ja `/yhteydenotto`.

---

## 📦 Asennus

### Vaatimukset
- **Node.js 20+**
- `canvas`-paketin käännösriippuvuudet (Debian/Ubuntu/Raspberry Pi OS):
  ```bash
  sudo apt install build-essential libcairo2-dev libpango1.0-dev libjpeg-dev libgif-dev librsvg2-dev
  ```
- Paneelia varten nginx ja PHP-FPM tai vastaava käänteinen välityspalvelin (ks. `deploy/nginx.conf.example`)

### Pikaohje
```bash
git clone https://github.com/tatefin/nimipaivat-sahkonhinta.git
cd nimipaivat-sahkonhinta
npm run install:all          # botin ja paneelin riippuvuudet

cp .env.example .env         # täytä vähintään TOKEN, CLIENT_ID ja SUPER_ADMIN_IDS
cp nimipaivat_esimerkki.json nimipaivat.json   # ks. tekijänoikeushuomautus alla

npm start                    # botti
npm run panel                # hallintapaneeli (toisessa terminaalissa)
```

Ensimmäisellä käynnistyksellä botti luo `config.json`-tiedoston automaattisesti. Kun botti liittyy palvelimelle, palvelin lisätään konfiguraatioon ja sen omistajasta tulee palvelimen ylläpitäjä paneelissa.

### Discord-asetukset
1. **Bot** → kopioi token muuttujaan `TOKEN`.
2. **General Information** → Application ID muuttujaan `CLIENT_ID`.
3. **OAuth2** → Client Secret muuttujaan `DISCORD_CLIENT_SECRET` ja redirect-osoitteeksi `<PANEL_BASE_URL>/callback`.
4. Kutsu botti palvelimelle scopeilla `bot` ja `applications.commands`.

### Tuotantokäyttö (systemd)
Valmiit esimerkkiyksiköt ovat kansiossa `deploy/`. Muuta niistä `User` ja polut omiksesi:
```bash
sudo cp deploy/*.service /etc/systemd/system/
sudo systemctl daemon-reload
sudo systemctl enable --now nimipaivat-bot nimipaivat-panel
```
> ⚠️ Botti ja paneeli lukevat molemmat `config.js`:n ja `aamuosiot.js`:n ja pitävät ne muistissa. Kun päivität jompaakumpaa, **käynnistä molemmat palvelut uudelleen**.

Paneelin ulkoasu (`/assets/savu-theme.php`) ja yläpalkki (`/assets/savu-nav.php`) ladataan web-juuresta. Kopioi siis `frontend/assets/` web-palvelimen juureen, esimerkiksi `/var/www/html/assets/`.

---

## 🗂️ Rakenne

```
bot.js                  Discord-botti: komennot, ajastukset, /savu- ja /help-valikot
config.js               config.json:n luku, normalisointi ja oletukset (botti + paneeli)
aamuosiot.js            Aamutervehdyksen valittavien lisäosioiden katalogi (botti + paneeli)
laskurit.js             Laskurien ja muistutusten logiikka (botti + paneeli)
pp2.js, tm.js           Pro Pilkki 2- ja Trackmania-palvelinten tilan haku (botti + paneeli)
panel/server.js         Hallintapaneelin Express-palvelin ja API
panel/manifest.js       Paneelin ominaisuusryhmät ja nimikkeet
panel/public/           Paneelin ja julkisten sivujen HTML, englanninkielinen käännös
frontend/assets/        Yhteinen teema ja yläpalkki (PHP lähettää vain no-cache-otsakkeet)
deploy/                 systemd- ja nginx-esimerkit
tests/                  node:test-yksikkötestit (npm test)
data/<guildId>/         Palvelinkohtainen data, esim. syntymapaivat.json (luodaan automaattisesti)
```

Ajon aikana syntyvät tiedostot `config.json`, `laskuri-muistutukset.json`, `data/`, `audit.log.jsonl` ja `dm.log.jsonl` ovat `.gitignore`ssa.

### Datatiedostot
- `nimipaivat.json`: muoto `{ "MM-DD": ["Nimi", ...] }`. Esimerkki on tiedostossa `nimipaivat_esimerkki.json`.
- `data/<guildId>/syntymapaivat.json`: muoto `{ "MM-DD": ["<@käyttäjäID>", ...] }`. Esimerkki on tiedostossa `syntymapaivat_esimerkki.json`. Tavallisesti tätä hallitaan paneelin 🎂 Syntymäpäivät -kortista.

---

## 🧪 Testit
```bash
npm test
```

---

## ⚖️ Muistutus tekijänoikeuksista!
Helsingin yliopistolla on tekijänoikeus laatimiinsa nimipäiväluetteloihin, joita ovat suomalainen ja suomenruotsalainen nimipäivälista sekä kissojen, koirien ja hevosten nimipäivälistat. Oikeus perustuu tekijänoikeuslain ns. luettelopykälään, ja nimipäivien luettelosuoja vahvistettiin korkeimmassa oikeudessa vuonna 2000. Siksi projektissa on vain esimerkkitiedosto: hanki varsinainen lista itse luvallisesti.
https://almanakka.helsinki.fi/fi/nimipaivat/nimipaivien-tekijanoikeus/

Ulkoisten palvelujen (Veikkaus, Yahoo Finance, Ampparit, Tilannehuone, Iltalehti, Alko/juomaan.fi, trackmania.com ym.) dataa haetaan niiden julkisista rajapinnoista tai sivuilta. Noudata niiden käyttöehtoja.

## 📄 Lisenssi
[CC0 1.0 Universal](LICENSE). Vapaasti käytettävissä.

Muutoshistoria on tiedostossa [CHANGELOG.md](CHANGELOG.md).
