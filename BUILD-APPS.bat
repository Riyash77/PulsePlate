@echo off
rem Builds both Android apps and copies the APKs to the downloads folder.
rem Needs Node.js, JAVA_HOME (JDK 21), ANDROID_HOME and the signing key described in MOBILE-APPS.md.
setlocal
cd /d "%~dp0"
call :build student Student || exit /b 1
call :build driver Driver || exit /b 1
echo Done. APKs are in the downloads folder.
exit /b 0

:build
echo === Building the %2 app ===
if "%1"=="student" if not exist student-portal\node_modules (call npm --prefix student-portal ci || exit /b 1)
pushd %1-app
if not exist node_modules (call npm ci || exit /b 1)
call npm run sync || exit /b 1
cd android
call gradlew.bat assembleRelease || exit /b 1
popd
if not exist downloads mkdir downloads
copy /y %1-app\android\app\build\outputs\apk\release\app-release.apk downloads\PulsePlate-%2.apk || exit /b 1
exit /b 0
