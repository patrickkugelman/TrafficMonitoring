# 🚦 TrafficMonitoring România

O aplicație web de monitorizare a traficului în timp real pentru România, construită cu **ASP.NET Core 9**, **SignalR** și **Google Maps API**.

---

## Descriere

TrafficMonitoring România oferă o platformă interactivă care afișează în timp real starea traficului din principalele orașe ale României. Utilizatorii pot vedea incidente active pe hartă, pot planifica rute cu alternative și primesc notificări automate despre blocaje sau congestionări — totul fără refresh manual.

---

## Funcționalități

### Hartă interactivă
- Hartă Google Maps cu temă dark-mode centrată pe România
- Markeri SVG animați (pulsanți pentru incidente critice)
- Popup detaliat la click pe marker: tip incident, locație, descriere, timp relativ

### Monitorizare trafic live
- Incidente generate automat pentru **27 de orașe** din toată România
- Actualizare la fiecare **12 secunde** via SignalR WebSocket
- Incidentele expiră automat după **4 minute**
- 4 niveluri de severitate: Drum blocat / Congestionat / Trafic intens / Trafic normal

### Planificare rute
- Căutare adrese cu **autocomplete** restricționat la România
- Detectare **locație GPS** automată
- Până la **3 rute alternative** calculate simultan
- Fiecare rută afișează: timp estimat, distanță, incidente de pe traseu din datele live, întârziere estimată în minute
- Badge **Recomandat** pentru ruta optimă, **Trafic greu** pentru rute afectate
- **Indicații de conducere** turn-by-turn expandabile pentru fiecare rută
- Reanalizare automată a rutelor când sosesc incidente noi

### Panou incidente
- Statistici animate (Total / Blocate / Congestionate / Intens)
- Filtre rapide pe severitate
- Căutare după oraș sau stradă
- Lista incidentelor sortată după timp cu timpi relativi (acum, 3min, 1h)
- Toast notifications pentru incidente noi

---

## Tehnologii folosite

| Categorie | Tehnologie |
|-----------|-----------|
| Backend | ASP.NET Core 9.0 |
| Real-time | SignalR |
| Frontend | HTML5 / CSS3 / JavaScript vanilla |
| Hartă | Google Maps JavaScript API |
| Rute | Google Directions API + Places API |
| Hosting | Kestrel / IIS |

---

## Structura proiectului

```
TrafficMonitoringApp/
├── Hubs/
│   └── TrafficHub.cs          # SignalR hub — trimite date la conectare
├── Models/
│   └── TrafficUpdate.cs       # Modelul unui incident de trafic
├── Services/
│   ├── TrafficDataStore.cs    # Singleton — stochează incidentele active
│   └── TrafficUpdateService.cs# Background service — generează incidente
├── wwwroot/
│   └── index.html             # Frontend SPA
├── Program.cs                 # Configurare aplicație
└── appsettings.json
```

---

## Instalare și rulare

### Cerințe
- [.NET 9 SDK](https://dotnet.microsoft.com/download/dotnet/9.0)
- Cheie API Google Maps (cu Directions API și Places API activate)

### Pași

```bash
# 1. Clonează repo-ul
git clone https://github.com/patrickkugelman/TrafficMonitoring.git
cd TrafficMonitoring

# 2. Rulează aplicația
dotnet run

# 3. Deschide în browser
# http://localhost:5282
```

---

## Orașe acoperite

București, Cluj-Napoca, Timișoara, Iași, Constanța, Brașov, Craiova, Galați, Ploiești, Oradea, Arad, Pitești, Sibiu, Bacău, Târgu Mureș, Baia Mare, Suceava, Buzău, Satu Mare, Focșani, Drobeta-Turnu Severin, Piatra Neamț, Râmnicu Vâlcea, Tulcea, Alexandria, Deva, Reșița

---

## Autor

**Patrick Kugelman**
GitHub: [@patrickkugelman](https://github.com/patrickkugelman)
