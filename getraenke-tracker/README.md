# Getränke-Tracker

Trink-Tagebuch mit Konto, Tagesziel, Tagesansicht und Statistik. Eine Oberfläche, drei Speicher:

- **Firebase-Version** (`firebase/`): die Version zum Teilen. Konten mit E-Mail und Passwort, „Passwort vergessen“, Konto löschen, Daten auf allen Geräten gleich, auch offline nutzbar.
- **Server-Version** (`server.js` + `public/`): Anmeldung mit E-Mail und Passwort, Daten in SQLite. Keine externen Pakete, Node 22.13 oder neuer.
- **Claude-Version**: dieselben Dateien aus `public/`, nur `store.js` kommt aus `claude/`. Anmeldung ist das Claude-Konto.

```
npm start    # http://localhost:3000, Konto auf der Startseite erstellen
npm test
```

Sprachen: Deutsch, Englisch und Arabisch (von rechts nach links). Alle Übersetzungen stehen in `public/i18n.js`, der deutsche Text ist der Schlüssel; `npm test` meldet fehlende. Ohne Auswahl gilt die Sprache des Geräts.

| Variable | Bedeutung |
|---|---|
| `PORT` | Port, Standard 3000 |
| `DATA_DIR` | Ordner der Datenbank, Standard `./data`. Muss beim Hoster ein dauerhafter Speicher sein, sonst gehen Konten und Einträge bei jedem Neustart verloren. |
| `TRUST_PROXY=1` | Nur hinter einem HTTPS-Proxy setzen (bei den meisten Hostern nötig): schaltet Secure-Cookies und die echte IP für die Anmeldebremse ein. |

Es gibt kein voreingestelltes Konto. „Passwort vergessen“ gibt es nur in der Firebase-Version.

## Mit Firebase veröffentlichen

1. In der [Firebase-Konsole](https://console.firebase.google.com) ein Projekt anlegen und öffnen (Spark-Tarif, ohne Zahlungsdaten).
2. Dort oben rechts die Cloud Shell öffnen und eingeben:

```
git clone -b claude/blissful-meitner-if5d9q https://github.com/kasem1999/Kasem.git; bash Kasem/getraenke-tracker/firebase/deploy.sh
```

Das Skript schaltet die Anmeldung ein, legt die Datenbank in Frankfurt an (`europe-west3`, später nicht änderbar), richtet die Zugriffsregeln ein und veröffentlicht die App unter `https://PROJEKT-ID.web.app`. Für eine neue Fassung: `git -C Kasem pull`, dann das Skript erneut starten.

Automatisch veröffentlichen: einmal `firebase/autodeploy-setup.sh` in der Cloud Shell ausführen, danach übernimmt `.github/workflows/getraenke-tracker.yml`. Änderungen an `firestore.rules` gehen weiterhin nur über die Cloud Shell (`firebase/limits-setup.sh`), denn das Dienstkonto darf ausschließlich Hosting bearbeiten.

Mengengrenzen je Konto: nur gültige Getränke-Einträge, höchstens 1000 je Monat, Monate ab 2020. Konten unter `unlimited/{uid}` sind davon ausgenommen; `limits-setup.sh` trägt das Konto der betreibenden Person dort ein.

Jede Person sieht nur ihre eigenen Einträge (`firebase/firestore.rules`). Wer das Firebase-Projekt verwaltet, kann technisch alle Daten einsehen.
