using TrafficMonitoringApp.Hubs;
using TrafficMonitoringApp.Services;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddSignalR();
builder.Services.AddSingleton<TrafficDataStore>();
builder.Services.AddHostedService<TrafficUpdateService>();

var app = builder.Build();

app.UseDefaultFiles();
app.UseStaticFiles();

app.MapHub<TrafficHub>("/trafficHub");

app.Run();
