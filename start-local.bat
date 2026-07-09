@echo off
REM Souline - run the site locally in your browser.
cd /d "%~dp0"
set PORT=8000
echo.
echo   Souline is starting at  http://localhost:%PORT%
echo   (leave this window open; close it to stop)
echo.
start "" "http://localhost:%PORT%"
python -m http.server %PORT% 2>nul || py -m http.server %PORT% 2>nul || npx --yes serve -l %PORT% .
echo.
echo If nothing opened, install Python 3 from python.org (tick "Add to PATH"), then run this again.
pause
