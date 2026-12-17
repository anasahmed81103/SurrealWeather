# Surreal Weather — project rules

A React Native (Expo) mobile weather app. Goal: a visually stunning, animated weather
experience in the spirit of the classic Android weather apps (HTC Sense / TouchWiz era),
built with simple, light code.

## Coding style (always follow)

- **Small, divided, componentized.** One job per file. Screens compose components;
  components don't fetch data. If a file grows past ~200 lines, split it.
- **Simple code, simple logic.** Prefer plain functions, lookup tables and small hooks over
  clever abstractions or new libraries. No state-management libraries.
- **Useful comments.** A short header comment on every file saying what it does; comment the
  *why* of anything non-obvious. Easy to read, easy to debug.
- **Debuggable.** Log key steps with tagged messages (`[init]`, `[weather]`, `[location]`...).
  Every async path must end in a visible state (data, fallback, or error) — never an
  endless loading screen. All network calls go through `services/http.js` (has timeouts).
- **Match existing patterns** before adding new ones. Look at neighbouring files first.

## Data & network (always follow)

- **Local-first.** Cities and cached weather live on the phone (`db/citiesDb.js`, SQLite on
  mobile, in-memory on web). Read the cache before hitting the network.
- **Efficient.** One weather request per city per cache window; request only the fields the
  UI shows. No polling.
- **Free APIs only, no API keys, no billing:**
  - Weather + city search: Open-Meteo (free for non-commercial use, <10k calls/day).
  - Coords → city name: native `expo-location` geocoder, BigDataCloud free client endpoint
    as fallback.
  - Never hardcode secrets in the app.

## Size & smoothness (don't regress — ~15 MB on Play, smooth on low-end phones)

Size:
- Release builds ship as an **app bundle** (`eas.json` production → `app-bundle`), so Play
  serves each phone only its own CPU/density slice.
- `expo-build-properties` in app.json: `enableMinifyInReleaseBuilds` + `enableShrinkResourcesInReleaseBuilds` (R8 strips unused Java/resources).
- Few native deps. Every new library adds native code to every install, so ask first
  (`expo-blur` was removed for this). Build with SVG and `expo-linear-gradient` before reaching
  for a new library.
- Scenes are drawn in SVG code, not images or Lottie files. Audio is short AAC `.m4a` (~3 MB
  in total). Icons are imported per family (see below).

Smoothness:
- Every scene animation runs on the **native driver** via one `useLoop` (0→1 forever),
  turned into motion with `interpolate`, so JS work (fetching, re-renders) never drops frames.
- SVG shapes are drawn once. Only the wrapping `Animated.View` transform/opacity moves.
  Never animate SVG props.
- `WeatherScene` is `memo()`'d, so clock ticks and other state changes don't redraw the sky.
- Particles get a random `offset` instead of a staggered start, so they don't all start together.
- Local-first: the cache paints instantly, with at most one small request per city every 10 min
  (fields trimmed). No polling. Sound pauses when the app is backgrounded (`AppState`).

## Project layout

```
App.js                  # providers only
screens/                # full screens (layout, no API calls)
hooks/                  # state + reusable logic (useCityWeather, suggestions, draggable sheet)
components/             # UI pieces (header, cards, picker) + theme.js (fonts, colours)
components/details/     # detail tiles (sun arc, wind, gauges, moon)
components/scene/       # animated weather background layers (SVG + Animated)
components/scene/skyline/ # landmark skylines on the horizon (one file per landmark)
notifications/          # 7:30 AM forecast notification (message text, tips, scheduling)
widgets/                # Android home-screen widgets (layouts, painted SVG sky, data, task handler, updateWidget)
modules/widget-clock/   # local native module: Clock & Weather widgets (Kotlin + XML, TextClock)
services/               # API calls (http, weatherApi, geocodingApi)
db/                     # local storage
utils/                  # pure helpers (weather codes, time, offline city search)
data/                   # bundled data — worldCities.js is GENERATED, don't edit by hand
scripts/                # dev scripts (buildWorldCities.js regenerates data/worldCities.js)
```

Sounds: CC0 loops in `assets/sounds/` (credits in `CREDITS.md`, ~50 s, AAC, loudness-matched).
`utils/ambience.js` picks the sound (and a soft tune from `assets/music/` in serene moments:
rain, dawn, dusk, late night), `hooks/useAmbientSound.js` plays both as one short moment using
two `hooks/useFadingPlayer.js` players. Audio format: AAC `.m4a`, loudness-matched to -20 LUFS.
Original audio files go in `raw-audio/` (git-ignored). Keep the expo-audio
plugin's microphone/background options OFF in app.json — the app never records.

"On this day" history: `hooks/useClimateHistory.js` downloads 10 years of daily high/low/rain
(Open-Meteo archive API, ~110 KB, one request per place) **once a year**, cached in
`db/climateDb.js` keyed by rounded coordinates (~47 KB per place). Loads only after the forecast;
fails silently (card hidden). Maths in `utils/climateStats.js`. The same cached history drives
the climate outlook (`screens/ClimateScreen.js`, "Explore the year" on that card): typical weather
for any of the next 12 months, maths in `utils/climateOutlook.js`. It's climate, not a forecast —
keep saying so in the UI. Use `cloud_cover_mean` for sky type, not the archive's `weather_code`
(the server builds that from hourly data: 2–25 s instead of ~10 ms). Moon rise/set are computed
on the phone (`utils/moonTimes.js`), no API.

Skyline: each place gets a skyline on the horizon (`components/scene/skyline/`), picked offline
from the coordinates (`utils/countryAt.js`: nearest bundled city → country). In `skyline/index.js`:
a country landmark (`BY_COUNTRY`, one file each), else its region's style (`regions/regionOf.js` →
`regions/*.js`, built from a seed of the coordinates so each city's town differs), else soft hills
(open sea). Pieces: `shapes.js` (buildings, rows, windows), `ornaments.js` (domes, minarets, spires,
pagodas...), `nature.js` (trees, palms). All plain SVG paths in a 400×300 box, clockwise (holes run
the other way), no images. Colours are never fixed: `skylineColors.js` mixes the sky's horizon colour
with dark ink per time of day + weather. Only the lights animate (opacity, native driver);
floodlights come on fully only at night, so sunsets stay a dark silhouette. Preview with
`DEBUG_SCENE = { code: 0, phase: "dusk", landmark: "eiffelTower" }` (or a region id, e.g. "europeTown").

Morning notification (`expo-notifications`, local only, no push): while the setting is on,
each home-city forecast reschedules one 7:30 note per day of the 7-day forecast plus a "come back"
note the morning after it ends (`notifications/scheduleDaily.js`). No background task, no extra
network. Text in `notifications/dailyMessage.js`; feature tips (`notifications/tips.js`) ride on the
2nd and 5th notes, each shown once, widget tips skipped if a widget is placed. ON by default: the
permission popup shows once, ~1.5 s after the first home forecast is on screen; refused → "off" and we
never ask by ourselves again (the Settings switch can; only a user tap may open system settings)
(`hooks/useDailyNotes.js`). Status-bar icon: `scripts/buildNotificationIcon.py`.

Rain & storm alerts (local notifications, no server): `utils/weatherAlerts.js` finds the next wet spell in the
hourly forecast we already have (code drizzle/rain/snow/storm AND chance ≥ 40 %; kind = worst inside; hour
precision) → `notifications/scheduleAlerts.js` schedules a note 45 min before each of the next two spells
within 12 h (channel "alerts", HIGH; ids "alert-…"; "alertsSent" stops repeats). Rescheduled on each home
forecast (`hooks/useWeatherAlerts.js`) and on the widget's 30-min background refresh (`widgetTaskHandler`).
Setting "weatherAlerts" ON by default, shares the morning note's permission. scheduleDaily cancels only
non-"alert-" notes — never `cancelAllScheduledNotificationsAsync` again. On screen: `WeatherAlertCard` under
the hero when a spell starts within 6 h or is on now (any city).

Nudges (`hooks/useFirstRunOffers.js`): ONE card at a time in the list (`components/OfferCard.js`) —
try ambient sound → add a widget (Android, from the 2nd open, skipped if a widget is placed;
`widgets/pinWidget.js` uses the library's `requestPinWidget`). Sound is OFF by default; once the card
was answered, a small bubble under 🔊 (`components/SoundNudge.js`) invites again every 4th open while
sound is off — "No thanks" stops it for good. Header buttons: share (tinted) · sound · settings.
Settings sheet (`components/SettingsSheet.js`, ⚙ in the header): units, sound, morning note, widget.

Units (`utils/units.js`): data and logic stay metric (°C, km/h, mm) everywhere — colours, rules,
climate maths, notification advice. Only shown numbers go through `temp()`, `tempDelta()`,
`wind()`/`windUnit()`, `rainText()`. "Auto" (default) follows the HOME city's country
(`countryAt`), else the phone's region: US → °F + mph + inches, UK → °C + mph. Module state, so
widgets and notifications use it too: call `loadUnits()` before drawing outside the app
(`widgets/homeWeather.js` does). Never print `Math.round(x)°` directly.

App icons (icon, adaptive foreground, splash, favicon) are generated from `assets/brand/logo2.png`
by `python scripts/buildAppIcons.py .` — don't edit them by hand. Brand navy `#131C3D` (the logo's
background) is used for the adaptive-icon background, splash and notification colour in app.json.

Share your sky (header share button + hero pill → `components/ShareSheet.js`): a still picture of the scene drawn in SVG
(`components/share/`: `CardSky` sky + weather, `CardSkyline` the city's real skyline, `MiniLogo` vector
app logo, `ShareCard` layout). Story 1080×1920 / Post 1080×1350. `utils/shareImage.js`: Svg
`toDataURL` → PNG in the cache folder → `expo-sharing` (the phone's share sheet lists WhatsApp,
Instagram/Facebook Stories etc.). No screenshot library. Story text/logo stay inside the
Instagram/Facebook overlay insets (`SAFE` in ShareCard). `expo-sharing`'s config plugin is left OUT
of app.json on purpose: it only adds "receive shares" intent filters we don't want.

Screen sizes (tablets, foldables, landscape — app.json `orientation: "default"`): everything reads the
live window via `useWindowDimensions` (never `Dimensions.get` once), so rotating / unfolding just works.
Cards: `hooks/useLayout.js` + `components/ResponsiveColumns.js` — one capped, centred column on
phones; two columns (now | history + details) from 720 dp. Sheets are capped (~560 dp) and centred.
Content pads by the left/right safe-area insets (camera cutout in landscape). Skyline on wide windows:
the landmark keeps phone size in the middle and the country's regional town (`filler` from
`pickLandmark`) extends the horizon. Rain / snow / stars scale with width via `count()` in useLoop.js (≤ 2×).

Analytics (Google Analytics for Firebase + Crashlytics, Android only): the app ONLY calls
`utils/analytics.js` (`track`, `trackScreen`, `setUserProperty`, `reportError`, `trackWidgetDaily`); the
event list lives in its header comment — add new events there. `services/firebase.android.js` is the only
file that imports Firebase; `services/firebase.js` is the no-op Metro picks on web/iOS (keeps Firebase out
of the web bundle; Expo Go turns itself off). Screens/sheets → `hooks/useUsageTracking.js`; widget
add/remove/resize + one `widget_active` a day in `widgets/widgetTaskHandler.js`. "Usage stats" switch in
Settings (`hooks/useAnalyticsSetting.js`), ON by default, setting "analytics"; off = no events at all, also
at startup. NEVER send coordinates, city names or typed text — the privacy page promises it. Ad ID / SSAID
collection is off (`firebase.json`) and `AD_ID` is a blocked permission: keep it that way.
`google-services.json` (from the GA4 Android data stream) is a public client config, not a secret.

Feedback Hub (ShahKings, feed.shahkings.com/api/v1; guide saved OUTSIDE the repo at
`../feedback-hub-integration.md`): `services/feedbackHubApi.js` = plain calls (register, sync, answers,
conversations, promotions); `services/feedbackHub.js` = state: token + userGuid in `expo-secure-store`
(token is returned ONCE — saved immediately; 401 → register again once), everything else in the SQLite
setting "hub" (cursor, questions, answered/dismissed ids, local inbox of sent messages + team replies).
`hooks/useFeedbackHub.js` syncs ~2.5 s after start and on resume (≥ 5 min apart), no polling.
Question types (hub has six): `utils/hubQuestions.js` normalises answerType in any spelling → text, longtext,
single, multi, rating, yesno; unknown types (or choices without options) are skipped. Answers sent as
string / string / option value / array of values / number / boolean.
UI: `components/hub/` — QuestionCard (main page, own slot right after the OfferCard so offers never hide
it; "Not now" hides the card, the question stays in Settings), MoreAppsCard (bottom of the main page, app
tiles; hidden until loaded), FeedbackSheet (questions, "Write to us", inbox), MoreAppsSheet (Settings).
Promotions via `hooks/useMoreApps.js`: the sheet fetches on each open, the main page once per start (4 s
after). Registration is single-flight (`registerOnce`) — startup sync + apps list never register twice.
Shared sheet look: `components/SheetFrame.js`.
Settings → "ShahKings" section; ⚙ gets a dot when the team replied. Android/iOS only (`hubAvailable`).
clientRequestId stays the same across retries of one submission (safe retries, no duplicates).

App updates (Android): `hooks/useAppUpdate.js` asks Google Play (In-App Updates, `expo-in-app-updates`)
once, 5 s after start; if Play has a newer version, an OfferCard "update" shows under the hero, wrapped in
`components/AttentionCard.js` (hop + light sweep + glowing border + pulsing badge, one useLoop, native
driver; still when the phone's reduce-motion setting is on). "Update" →
Play's own flow (priority from the Play Console: 0–3 flexible, 4–5 full-screen; the library restarts the app
once downloaded). "Not now" → hidden until a newer versionCode (setting "updateSkipped"). Only works for
installs from Play — dev / sideloaded / emulator builds just log "[update] check skipped".

City search: offline list first (`utils/citySearch.js`, typo-tolerant), Open-Meteo online search
only as a debounced backup for small towns.

## Running

`npx expo start` → scan the QR code with Expo Go (SDK 57). `npx expo start -c` clears cache.
Check config/deps with `npx expo-doctor`.

Android widget (`react-native-android-widget`, config in app.json) needs a development build
(`npx expo run:android` or EAS) — Expo Go skips it silently. It always shows the **home city**,
reads the same SQLite cache as the app, and the app calls `updateWidget()` after saving weather.
The home city follows the phone: `hooks/homeLocation.js` re-checks location on each open
(no permission popup after the first launch).

Three widgets, all registered in app.json (so the library handles add / resize / 30-min refresh):
- **Weather**: drawn by the library as one picture (`widgets/WeatherWidget.js`).
- **ClockWeather / ClockWeatherClear**: a picture can't show a live clock (redrawn at most every
  30 min), so these use a native layout with Android's `TextClock` (it keeps time by itself).
  JS prepares the weather (`widgets/clockWidget.js`), the local Expo module
  `modules/widget-clock` (Kotlin, autolinked) draws it. The task handler must NOT call
  `renderWidget` for them. Sky art for the clock uses `CLOCK_ART_PLACE` (smaller, higher).
- `android/` is generated (git-ignored): native code lives only in `modules/`.
- Internet back → instant refresh: when the widget task can't fetch (`widgets/homeWeather.js`), it calls
  `refreshWhenOnline()` → `NetworkRefreshJob.kt` (JobScheduler, network required, ≥ 2 min later, same id so it
  never piles up) sends APPWIDGET_UPDATE to all our widgets once the network returns.
- Widget picker previews (`assets/widget-preview-*.png`) are rendered from `widgets/widgetSky.js`.

- Use `react-native-safe-area-context` (not React Native's deprecated `SafeAreaView`).
- Animations: React Native `Animated` with `useNativeDriver: true` (see `components/scene/useLoop.js`).
  Draw shapes with `react-native-svg`, but only animate the wrapping `Animated.View` (transform/opacity).
- UI motion outside the scene follows the same rule: buttons use `components/PressableScale.js`
  (spring press), temperatures are coloured with `utils/tempColor.js` (hourly curve, 7-day bars).
- Fonts/colours come from `components/theme.js`. Use `fontFamily` (Outfit weights), never `fontWeight`.
- Icons: `import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons"`
  (importing from "@expo/vector-icons" bundles every icon font, ~4 MB).
- Preview any scene with `DEBUG_SCENE` in `screens/WeatherScreen.js` (keep it null when done).
