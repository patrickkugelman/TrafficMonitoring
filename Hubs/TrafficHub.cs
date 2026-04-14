using Microsoft.AspNetCore.SignalR;
using TrafficMonitoringApp.Services;

namespace TrafficMonitoringApp.Hubs;

public class TrafficHub : Hub
{
    private readonly TrafficDataStore _store;

    public TrafficHub(TrafficDataStore store)
    {
        _store = store;
    }

    public override async Task OnConnectedAsync()
    {
        var incidents = _store.GetAll();
        await Clients.Caller.SendAsync("InitialData", incidents);
        await base.OnConnectedAsync();
    }
}
