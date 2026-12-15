# Schijfscan

Android-app (PWA + Capacitor) om schietkaarten te fotograferen, kogelgaten automatisch te herkennen,
de score te tellen en de stand in de interne competitie van SV Beilen bij te houden (beste 12 kaarten per discipline per jaar).

- `js/detect.js` – beeldherkenning: zwart richtvlak (rond of rechthoekig) + perspectief, kaarttype via ringprofiel of vorm, kogelgaten (licht én donker, overlappende gaten splitsen, ringcijfers negeren, twijfelgevallen)
- `js/targets.js` – schijfmaten uit het KNSA wedstrijdreglement (ISSF-kaarten, Woerden, BDS, KNSA 12m KK, precisie-/politiekaarten, Militair Pistool / Service Pistol ovaal), disciplines van SV Beilen en de KNSA, scoretelling met schotmaat, competitieberekening
- Militair Pistool (3 schijven) en Service Pistol licht/zwaar (2 schijven): per kaart worden meerdere schijven gescand; overtollige treffers (de hoogste) tellen niet mee.
- `js/advies.js` – schotbeeldanalyse en advies (pistol/rifle correction charts)
- `js/app.js` – schermen: Disciplines, Analyse, Heatmap, Kaarten, Kaart, Bewerken, Competitie, Schijven, Instellingen, Help
- Gegevens blijven lokaal op de telefoon (IndexedDB); back-up via Instellingen.

## Installeren
1. **Als web-app**: zet de map op een https-adres (bijv. GitHub Pages), open in Chrome op Android → menu → *Toevoegen aan startscherm*. Werkt daarna offline.
2. **Als APK**: bij elke push bouwt `.github/workflows/android.yml` de APK en zet hem bij de release *apk* (https://github.com/stephannnnn/schietscore/releases/tag/apk). De web-app komt op https://stephannnnn.github.io/schietscore/.

Lokaal testen: `python3 -m http.server` in deze map en open http://localhost:8000.
