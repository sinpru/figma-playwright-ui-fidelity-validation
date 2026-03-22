using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.FileProviders;

var builder = WebApplication.CreateBuilder(args);

// Allow CORS for Angular dev server (development only)
builder.Services.AddCors(options =>
{
    options.AddPolicy(
        "DevAngular",
        policy => policy.WithOrigins("http://localhost:4200").AllowAnyHeader().AllowAnyMethod()
    );
});

var app = builder.Build();

// ── Serve Angular static files from wwwroot ──────────────────────────────────
var wwwrootPath = Path.Combine(app.Environment.ContentRootPath, "wwwroot");

if (!Directory.Exists(wwwrootPath))
    Directory.CreateDirectory(wwwrootPath);

app.UseDefaultFiles(
    new DefaultFilesOptions
    {
        FileProvider = new PhysicalFileProvider(wwwrootPath),
        RequestPath = "",
    }
);

app.UseStaticFiles(
    new StaticFileOptions { FileProvider = new PhysicalFileProvider(wwwrootPath), RequestPath = "" }
);

app.UseCors("DevAngular");

// ── API: Hardcoded Login ─────────────────────────────────────────────────────
// POST /api/login   Body: { "username": "admin", "password": "admin" }
app.MapPost(
    "/api/login",
    ([FromBody] LoginRequest req) =>
    {
        const string validUser = "admin";
        const string validPass = "admin";

        if (req.Username == validUser && req.Password == validPass)
            return Results.Ok(new { success = true, message = "Login successful" });

        return Results.Unauthorized();
    }
);

// ── API: Health check ────────────────────────────────────────────────────────
app.MapGet("/api/health", () => Results.Ok(new { status = "ok", wwwroot = wwwrootPath }));

// ── Diagnostic: helpful message if wwwroot is empty ─────────────────────────
app.MapGet(
    "/api/setup-check",
    () =>
    {
        var indexPath = Path.Combine(wwwrootPath, "index.html");
        var hasIndex = File.Exists(indexPath);
        return Results.Ok(
            new
            {
                wwwroot = wwwrootPath,
                hasIndex,
                message = hasIndex
                    ? "OK - Angular app is deployed."
                    : "MISSING index.html. Run build-and-deploy.bat to copy Angular output into wwwroot.",
            }
        );
    }
);

// ── SPA fallback: all unmatched routes serve index.html ─────────────────────
app.MapFallback(async context =>
{
    var indexFile = Path.Combine(wwwrootPath, "index.html");
    if (File.Exists(indexFile))
    {
        context.Response.ContentType = "text/html";
        await context.Response.SendFileAsync(indexFile);
    }
    else
    {
        context.Response.StatusCode = 200;
        context.Response.ContentType = "text/html";
        await context.Response.WriteAsync(
            @"
<!DOCTYPE html>
<html>
<head><title>MediSearch - Setup Required</title>
<style>
  body { font-family: Segoe UI, sans-serif; background: #f0f5fb; display:flex;
         align-items:center; justify-content:center; min-height:100vh; margin:0; }
  .box { background: white; border-radius: 12px; padding: 40px 48px; max-width: 520px;
         box-shadow: 0 4px 24px rgba(26,111,196,0.12); text-align:center; }
  h1   { color: #1a6fc4; margin: 0 0 12px; }
  p    { color: #374151; line-height: 1.6; }
  code { background:#f0f5fb; border-radius:4px; padding:2px 7px;
         font-family: Cascadia Code, monospace; color:#1558a0; font-size:.95em; }
  .step { background:#e8f2fd; border-radius:8px; padding:12px 16px;
          margin: 12px 0; text-align:left; color:#0d1f3c; font-size:.92em; }
</style></head>
<body><div class='box'>
  <h1>&#9881; Setup Required</h1>
  <p>The Angular app has not been deployed yet. The <code>wwwroot</code> folder is empty.</p>
  <div class='step'>&#9312; Double-click <code>build-and-deploy.bat</code></div>
  <div class='step'>&#9313; Wait for it to finish (shows <strong>SUCCESS</strong>)</div>
  <div class='step'>&#9314; Restart the server, then refresh this page</div>
  <p style='color:#6b7e96; font-size:.85em; margin-top:20px;'>
    Or run manually:<br>
    <code>cd MediSearchApp &amp;&amp; ng build --configuration=production</code><br>
    then copy <code>dist\medi-search-app\browser\*</code> into <code>MediSearchServer\wwwroot\</code>
  </p>
</div></body></html>
"
        );
    }
});

app.Run();

// ── Request model ────────────────────────────────────────────────────────────
record LoginRequest(string Username, string Password);
