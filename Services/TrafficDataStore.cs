using TrafficMonitoringApp.Models;

namespace TrafficMonitoringApp.Services;

public class TrafficDataStore
{
    private readonly List<TrafficUpdate> _incidents = new();
    private readonly Lock _lock = new();
    private const int MaxIncidents = 15;

    public void AddOrUpdate(TrafficUpdate update)
    {
        lock (_lock)
        {
            var existing = _incidents.FirstOrDefault(i => i.Id == update.Id);
            if (existing != null)
                _incidents.Remove(existing);

            _incidents.Add(update);

            while (_incidents.Count > MaxIncidents)
                _incidents.RemoveAt(0);
        }
    }

    public string? RemoveExpired(TimeSpan maxAge)
    {
        lock (_lock)
        {
            var expired = _incidents
                .FirstOrDefault(i => DateTime.Now - i.Timestamp > maxAge);

            if (expired != null)
            {
                _incidents.Remove(expired);
                return expired.Id;
            }

            return null;
        }
    }

    public List<TrafficUpdate> GetAll()
    {
        lock (_lock)
            return _incidents.ToList();
    }
}
