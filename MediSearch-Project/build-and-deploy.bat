@echo off
echo ============================================
echo  MediSearch - Build and Deploy Script
echo ============================================

echo.
echo [1/3] Installing Angular dependencies...
cd MediSearchApp
call npm install
if %errorlevel% neq 0 (
    echo ERROR: npm install failed.
    pause
    exit /b 1
)

echo.
echo [2/3] Building Angular app (production)...
call npx ng build --configuration=production
if %errorlevel% neq 0 (
    echo ERROR: Angular build failed.
    pause
    exit /b 1
)

echo.
echo [3/3] Copying build output to ASP.NET Core wwwroot...
cd ..
if not exist "MediSearchServer\wwwroot" mkdir "MediSearchServer\wwwroot"

REM Angular 17 outputs into dist\<app>\browser\
xcopy /E /Y /I "MediSearchApp\dist\medi-search-app\browser\*" "MediSearchServer\wwwroot\"
if %errorlevel% neq 0 (
    echo ERROR: xcopy failed. Check that the build output exists.
    pause
    exit /b 1
)

echo.
echo ============================================
echo  SUCCESS! App is ready.
echo ============================================
echo.
echo Next steps:
echo   Option A (Command line):
echo     cd MediSearchServer
echo     dotnet run
echo.
echo   Option B (Visual Studio 2022):
echo     Open MediSearch.sln, press F5
echo.
echo Then open: http://localhost:5000
echo Login with: admin / admin
echo.
pause
