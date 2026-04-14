# 🚦 TrafficMonitoring Romania

A real-time traffic monitoring web application for Romania, built with **ASP.NET Core 9**, **SignalR**, and **Google Maps API**.

---

## Overview

TrafficMonitoring Romania is an interactive platform that displays live traffic conditions across Romania's major cities. Users can monitor active incidents on a dark-mode map, plan routes with real-time traffic-aware alternatives, and receive instant notifications about road blockages and congestion — all without manual page refreshes.

---

## Features

### Interactive Map
- Google Maps with a custom dark theme centered on Romania
- Animated SVG markers that pulse for critical and high-severity incidents
- Detailed info popup on marker click: incident type, location, description, and relative time

### Live Traffic Monitoring
- Incidents generated for **27 cities** across Romania
- Auto-updated every **12 seconds** via SignalR WebSocket
- Incidents expire automatically after **4 minutes**
- Four severity levels: Road Blocked / Congested / Heavy Traffic / Normal

### Route Planning
- Address search with **Google Places autocomplete** (restricted to Romania)
- **GPS location detection** for automatic origin fill
- Up to **3 alternative routes** calculated simultaneously
- Each route shows: estimated time, distance, live traffic incidents along the path, and estimated delay in minutes
- **Recommended** badge for the optimal route, **Heavy Traffic** badge for affected routes
- Expandable **turn-by-turn directions** for each route
- Routes are **automatically re-analysed** when new incidents arrive via SignalR

### Incidents Panel
- Animated counters (Total / Blocked / Congested / Heavy)
- Quick-filter buttons by severity
- Search by city or street name
- Incident list sorted by time with relative timestamps
- Toast notifications for incoming incidents

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | ASP.NET Core 9.0 |
| Real-time | SignalR |
| Frontend | HTML5 / CSS3 / JavaScript |
| Map | Google Maps JavaScript API |
| Routing | Google Directions API + Places API |
| Server | Kestrel / IIS |

---

## Project Structure

```
TrafficMonitoringApp/
├── Hubs/
│   └── TrafficHub.cs              # SignalR hub — sends data on connect
├── Models/
│   └── TrafficUpdate.cs           # Traffic incident model
├── Services/
│   ├── TrafficDataStore.cs        # Singleton — stores active incidents
│   └── TrafficUpdateService.cs    # Background service — generates incidents
├── wwwroot/
│   ├── index.html                 # Main SPA page
│   ├── css/
│   │   └── traffic.css            # All application styles
│   └── js/
│       └── traffic.js             # Map, SignalR, routing logic
├── Program.cs                     # App configuration
└── appsettings.json
```

---

## Getting Started

### Requirements
- [.NET 9 SDK](https://dotnet.microsoft.com/download/dotnet/9.0)
- Google Maps API key with **Directions API** and **Places API** enabled

### Run locally

```bash
# Clone the repository
git clone https://github.com/patrickkugelman/TrafficMonitoring.git
cd TrafficMonitoring

# Start the application
dotnet run

# Open in browser
# http://localhost:5282
```

---

## Cities Covered

Bucharest, Cluj-Napoca, Timișoara, Iași, Constanța, Brașov, Craiova, Galați, Ploiești, Oradea, Arad, Pitești, Sibiu, Bacău, Târgu Mureș, Baia Mare, Suceava, Buzău, Satu Mare, Focșani, Drobeta-Turnu Severin, Piatra Neamț, Râmnicu Vâlcea, Tulcea, Alexandria, Deva, Reșița

---

## Author

**Patrick Kugelman**
[github.com/patrickkugelman](https://github.com/patrickkugelman)
