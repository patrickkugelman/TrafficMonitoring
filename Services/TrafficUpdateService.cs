using Microsoft.AspNetCore.SignalR;
using TrafficMonitoringApp.Hubs;
using TrafficMonitoringApp.Models;

namespace TrafficMonitoringApp.Services;

public class TrafficUpdateService : BackgroundService
{
    private readonly IHubContext<TrafficHub> _hub;
    private readonly TrafficDataStore _store;
    private readonly Random _rng = new();

    private static readonly (string Name, double Lat, double Lng)[] Locations =
    [
        // București
        ("Piața Victoriei, București", 44.4507, 26.0797),
        ("Piața Unirii, București", 44.4268, 26.1025),
        ("Bulevardul Magheru, București", 44.4432, 26.0983),
        ("Calea Floreasca, București", 44.4670, 26.1028),
        ("Bulevardul Titulescu, București", 44.4508, 26.0838),
        ("Piața Obor, București", 44.4488, 26.1307),

        // Cluj-Napoca
        ("Piața Unirii, Cluj-Napoca", 46.7712, 23.5900),
        ("Bulevardul Eroilor, Cluj-Napoca", 46.7687, 23.5906),
        ("Calea Turzii, Cluj-Napoca", 46.7575, 23.5908),
        ("Strada Memorandumului, Cluj-Napoca", 46.7699, 23.5883),

        // Timișoara
        ("Piața Victoriei, Timișoara", 45.7575, 21.2301),
        ("Bulevardul Revoluției, Timișoara", 45.7528, 21.2251),
        ("Calea Șagului, Timișoara", 45.7351, 21.2422),
        ("Bulevardul Take Ionescu, Timișoara", 45.7489, 21.2087),

        // Iași
        ("Piața Unirii, Iași", 47.1585, 27.5902),
        ("Bulevardul Ștefan cel Mare, Iași", 47.1571, 27.5887),
        ("Calea Chișinăului, Iași", 47.1693, 27.5956),
        ("Strada Palat, Iași", 47.1558, 27.5876),

        // Constanța
        ("Bulevardul Tomis, Constanța", 44.1725, 28.6396),
        ("Strada Mircea cel Bătrân, Constanța", 44.1598, 28.6348),
        ("Bulevardul Alexandru Lăpușneanu, Constanța", 44.1795, 28.6347),
        ("Piața Ovidiu, Constanța", 44.1740, 28.6524),

        // Brașov
        ("Piața Sfatului, Brașov", 45.6427, 25.5887),
        ("Bulevardul Eroilor, Brașov", 45.6516, 25.5990),
        ("Calea București, Brașov", 45.6321, 25.6149),
        ("Strada Lungă, Brașov", 45.6579, 25.6012),

        // Craiova
        ("Calea București, Craiova", 44.3302, 23.7949),
        ("Bulevardul Nicolae Titulescu, Craiova", 44.3181, 23.7966),
        ("Piața Centrală, Craiova", 44.3183, 23.7964),
        ("Calea Severinului, Craiova", 44.3383, 23.7812),

        // Galați
        ("Bulevardul Brăilei, Galați", 45.4353, 28.0499),
        ("Strada Domnească, Galați", 45.4430, 28.0492),
        ("Bulevardul Coșbuc, Galați", 45.4476, 28.0375),

        // Ploiești
        ("Bulevardul Republicii, Ploiești", 44.9459, 26.0390),
        ("Calea Câmpinei, Ploiești", 44.9616, 26.0182),
        ("Strada Gheorghe Doja, Ploiești", 44.9348, 26.0276),

        // Oradea
        ("Piața Unirii, Oradea", 47.0658, 21.9390),
        ("Calea Republicii, Oradea", 47.0722, 21.9217),
        ("Bulevardul Dacia, Oradea", 47.0589, 21.9322),

        // Arad
        ("Bulevardul Revoluției, Arad", 46.1866, 21.3123),
        ("Calea Aurel Vlaicu, Arad", 46.1745, 21.3203),
        ("Strada Mihai Eminescu, Arad", 46.1826, 21.3129),

        // Pitești
        ("Bulevardul Republicii, Pitești", 44.8565, 24.8692),
        ("Calea București, Pitești", 44.8487, 24.8729),
        ("Strada Victoriei, Pitești", 44.8613, 24.8631),

        // Sibiu
        ("Piața Mare, Sibiu", 45.7983, 24.1256),
        ("Bulevardul Victoriei, Sibiu", 45.7942, 24.1388),
        ("Calea Dumbrăvii, Sibiu", 45.7785, 24.1356),

        // Bacău
        ("Calea Mărășești, Bacău", 46.5670, 26.9146),
        ("Bulevardul Unirii, Bacău", 46.5748, 26.9068),
        ("Strada Mihai Viteazu, Bacău", 46.5598, 26.9159),

        // Târgu Mureș
        ("Piața Trandafirilor, Târgu Mureș", 46.5386, 24.5576),
        ("Bulevardul 1 Decembrie 1918, Târgu Mureș", 46.5461, 24.5681),
        ("Calea Sighișoarei, Târgu Mureș", 46.5291, 24.5762),

        // Baia Mare
        ("Piața Libertății, Baia Mare", 47.6567, 23.5701),
        ("Bulevardul Unirii, Baia Mare", 47.6624, 23.5794),
        ("Strada George Coșbuc, Baia Mare", 47.6512, 23.5668),

        // Suceava
        ("Bulevardul Ana Ipătescu, Suceava", 47.6514, 26.2556),
        ("Calea Unirii, Suceava", 47.6453, 26.2479),
        ("Strada Curtea Domnească, Suceava", 47.6588, 26.2607),

        // Buzău
        ("Bulevardul Nicolae Bălcescu, Buzău", 45.1500, 26.8167),
        ("Calea București, Buzău", 45.1438, 26.8089),
        ("Strada Unirii, Buzău", 45.1551, 26.8218),

        // Satu Mare
        ("Piața Libertății, Satu Mare", 47.7921, 22.8858),
        ("Bulevardul Vasile Lucaciu, Satu Mare", 47.7986, 22.8831),
        ("Calea Traian, Satu Mare", 47.7843, 22.8902),

        // Focșani
        ("Bulevardul Unirii, Focșani", 45.6950, 27.1839),
        ("Calea Munteniei, Focșani", 45.6885, 27.1892),

        // Drobeta-Turnu Severin
        ("Bulevardul Carol I, Drobeta-Turnu Severin", 44.6286, 22.6566),
        ("Calea Timișoarei, Drobeta-Turnu Severin", 44.6348, 22.6483),

        // Piatra Neamț
        ("Piața Petrodava, Piatra Neamț", 46.9228, 26.3715),
        ("Bulevardul Decebal, Piatra Neamț", 46.9174, 26.3783),

        // Râmnicu Vâlcea
        ("Calea lui Traian, Râmnicu Vâlcea", 45.1045, 24.3697),
        ("Bulevardul Nicolae Bălcescu, Râmnicu Vâlcea", 45.0986, 24.3751),

        // Tulcea
        ("Strada Păcii, Tulcea", 45.1790, 28.8025),
        ("Bulevardul Republicii, Tulcea", 45.1847, 28.7963),

        // Alexandria
        ("Teleormanului, Alexandria", 43.9762, 25.3353),
        ("Bulevardul Dunării, Alexandria", 43.9698, 25.3421),

        // Deva
        ("Bulevardul Iuliu Maniu, Deva", 45.8793, 22.9107),
        ("Calea Zarandului, Deva", 45.8841, 22.9023),

        // Reșița
        ("Piața 1 Decembrie 1918, Reșița", 45.2966, 21.8889),
        ("Bulevardul Republicii, Reșița", 45.3012, 21.8834),
    ];

    private static readonly (string Status, string Severity, string[] Descriptions)[] IncidentTypes =
    [
        ("Drum blocat",   "critical", ["Accident grav — circulație oprită", "Lucrări de urgență — drum închis", "Inundație carosabil — drum blocat"]),
        ("Congestionat",  "high",     ["Accident minor — circulație îngreunată", "Vehicul în pană pe bandă", "Semafoare defecte — agenți de circulație"]),
        ("Trafic intens", "medium",   ["Ore de vârf — coloană de mașini", "Eveniment în zonă — trafic sporit", "Lucrări rutiere — bandă închisă"]),
        ("Trafic normal", "low",      ["Condiții normale de circulație", "Trafic fluid", "Circulație în parametri normali"]),
    ];

    public TrafficUpdateService(IHubContext<TrafficHub> hub, TrafficDataStore store)
    {
        _hub   = hub;
        _store = store;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        // Seed initial incidents spread across the country
        for (int i = 0; i < 8; i++)
            GenerateAndStore();

        using var newIncidentTimer = new PeriodicTimer(TimeSpan.FromSeconds(12));
        using var cleanupTimer     = new PeriodicTimer(TimeSpan.FromSeconds(30));

        var newIncidentTask = RunNewIncidentLoop(newIncidentTimer, stoppingToken);
        var cleanupTask     = RunCleanupLoop(cleanupTimer, stoppingToken);

        await Task.WhenAll(newIncidentTask, cleanupTask);
    }

    private async Task RunNewIncidentLoop(PeriodicTimer timer, CancellationToken ct)
    {
        while (await timer.WaitForNextTickAsync(ct))
        {
            var incident = GenerateAndStore();
            await _hub.Clients.All.SendAsync("TrafficUpdate", incident, ct);
        }
    }

    private async Task RunCleanupLoop(PeriodicTimer timer, CancellationToken ct)
    {
        while (await timer.WaitForNextTickAsync(ct))
        {
            var expiredId = _store.RemoveExpired(TimeSpan.FromMinutes(4));
            if (expiredId != null)
                await _hub.Clients.All.SendAsync("RemoveIncident", expiredId, ct);
        }
    }

    private TrafficUpdate GenerateAndStore()
    {
        var (locName, lat, lng) = Locations[_rng.Next(Locations.Length)];
        var (status, severity, descriptions) = IncidentTypes[_rng.Next(IncidentTypes.Length)];

        lat += (_rng.NextDouble() - 0.5) * 0.001;
        lng += (_rng.NextDouble() - 0.5) * 0.001;

        var incident = new TrafficUpdate
        {
            Location    = locName,
            Latitude    = Math.Round(lat, 6),
            Longitude   = Math.Round(lng, 6),
            Status      = status,
            Severity    = severity,
            Description = descriptions[_rng.Next(descriptions.Length)],
            Timestamp   = DateTime.Now
        };

        _store.AddOrUpdate(incident);
        return incident;
    }
}
