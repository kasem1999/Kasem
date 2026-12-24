# Getränke-Tracker

Trink-Tagebuch mit Konto, Tagesziel, Tagesansicht und Statistik. Eine Oberfläche, zwei Speicher:

- **Server-Version** (`server.js` + `public/`): Anmeldung mit E-Mail und Passwort, Daten in SQLite. Keine externen Pakete, Node 22.13 oder neuer.
- **Claude-Version**: dieselben Dateien aus `public/`, nur `store.js` kommt aus `claude/`. Anmeldung ist das Claude-Konto.

```
npm start    # http://localhost:3000, Konto auf der Startseite erstellen
npm test
```

| Variable | Bedeutung |
|---|---|
| `PORT` | Port, Standard 3000 |
| `DATA_DIR` | Ordner der Datenbank, Standard `./data`. Muss beim Hoster ein dauerhafter Speicher sein, sonst gehen Konten und Einträge bei jedem Neustart verloren. |
| `TRUST_PROXY=1` | Nur hinter einem HTTPS-Proxy setzen (bei den meisten Hostern nötig): schaltet Secure-Cookies und die echte IP für die Anmeldebremse ein. |

Es gibt kein voreingestelltes Konto und noch keine „Passwort vergessen“-Funktion, dafür wäre ein E-Mail-Dienst nötig.
