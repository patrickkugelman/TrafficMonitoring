namespace TrafficMonitoringApp.Models;

public class TrafficUpdate
{
    public string Id { get; set; } = Guid.NewGuid().ToString();
    public string Location { get; set; } = string.Empty;
    public double Latitude { get; set; }
    public double Longitude { get; set; }
    public string Status { get; set; } = string.Empty;
    public string Severity { get; set; } = string.Empty; // critical, high, medium, low
    public string Description { get; set; } = string.Empty;
    public DateTime Timestamp { get; set; } = DateTime.Now;
}
