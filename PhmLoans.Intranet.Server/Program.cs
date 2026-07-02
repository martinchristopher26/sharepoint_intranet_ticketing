using PhmLoans.Intranet.Server.Handler;
using PhmLoans.Intranet.Server.Services;

var builder = WebApplication.CreateBuilder(args);

// Configure logging to be more verbose
builder.Logging.ClearProviders();
builder.Logging.AddConsole();
builder.Logging.AddDebug();
builder.Logging.SetMinimumLevel(LogLevel.Debug);

// Add services to the container.
builder.Services.AddControllers();
builder.Services.AddMemoryCache(); // Add memory cache for requestor caching
builder.Services.AddHttpClient<FreshWorksClient>();
builder.Services.AddScoped<TicketingService>();
builder.Services.AddSingleton<JWTTokenHandler>();

var app = builder.Build();

// Log all requests
app.Use(async (context, next) =>
{
    var logger = context.RequestServices.GetRequiredService<ILogger<Program>>();
    logger.LogInformation("Request: {Method} {Path}", context.Request.Method, context.Request.Path);

    try
    {
        await next();
        logger.LogInformation("Response: {StatusCode}", context.Response.StatusCode);
    }
    catch (Exception ex)
    {
        // SET BREAKPOINT HERE - catches exceptions during request processing
        logger.LogError(ex, "Exception during request processing: {Method} {Path}", context.Request.Method, context.Request.Path);
        throw;
    }
});

app.UseDefaultFiles();
app.UseStaticFiles();

// Configure the HTTP request pipeline.

// Global Exception Handling Middleware
app.UseExceptionHandler(errorApp =>
{
    errorApp.Run(async context =>
    {
        var exceptionHandlerPathFeature = context.Features.Get<Microsoft.AspNetCore.Diagnostics.IExceptionHandlerPathFeature>();
        var exception = exceptionHandlerPathFeature?.Error;

        // SET BREAKPOINT HERE to catch all unhandled exceptions
        var logger = context.RequestServices.GetRequiredService<ILogger<Program>>();
        logger.LogError(exception, "Unhandled exception occurred. Path: {Path}, Method: {Method}",
            context.Request.Path, context.Request.Method);

        context.Response.StatusCode = StatusCodes.Status500InternalServerError;
        context.Response.ContentType = "application/json";

        var response = new
        {
            error = "An error occurred processing your request.",
            details = app.Environment.IsDevelopment() ? exception?.Message : null,
            innerException = app.Environment.IsDevelopment() ? exception?.InnerException?.Message : null,
            stackTrace = app.Environment.IsDevelopment() ? exception?.StackTrace : null,
            path = context.Request.Path.Value,
            method = context.Request.Method
        };

        await context.Response.WriteAsJsonAsync(response);
    });
});

app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

app.MapFallbackToFile("/index.html");

app.Run();