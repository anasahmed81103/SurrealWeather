<div align="center">

<img src="store/graphics/feature-graphic-1024x500.png" alt="Surreal Weather — weather that feels alive" width="100%" />

# Surreal Weather

**Weather that feels alive.**
Animated skies, your city's own skyline on the horizon, and soft ambient sounds,
in the spirit of the classic HTC Sense era weather apps.

<a href="https://play.google.com/store/apps/details?id=com.anas.surrealweather&hl=en">
  <img alt="Get it on Google Play" src="https://play.google.com/intl/en_us/badges/static/images/badges/en_badge_web_generic.png" height="80" />
</a>

![Android](https://img.shields.io/badge/Android-free%20%C2%B7%20no%20ads-3DDC84?logo=android&logoColor=white)
![Expo](https://img.shields.io/badge/Expo%20SDK-57-000020?logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React%20Native-0.86-61DAFB?logo=react&logoColor=black)
![Size](https://img.shields.io/badge/download-~15%20MB-7DD3FC)

</div>

---

## See it in motion

<table>
  <tr>
    <td align="center" width="33%"><img src="docs/media/live-storm.gif" alt="A live thunderstorm with rain and lightning over São Paulo" width="250" /></td>
    <td align="center" width="33%"><img src="docs/media/cities.gif" alt="Switching cities: Tokyo at sunrise, Hamburg in fog, Islamabad at night, sunny Mexico City" width="250" /></td>
    <td align="center" width="33%"><img src="docs/media/scroll.gif" alt="Scrolling through a sunny Sydney forecast, history and details" width="250" /></td>
  </tr>
  <tr>
    <td align="center"><b>A living sky</b><br/><sub>A real thunderstorm over São Paulo ⛈️</sub></td>
    <td align="center"><b>Every city, its own sky</b><br/><sub>Tokyo 🌅 → Hamburg 🌫️ → Islamabad 🌙 → Mexico City ☀️</sub></td>
    <td align="center"><b>Everything at a glance</b><br/><sub>A sunny Sydney morning: forecast, history, details</sub></td>
  </tr>
</table>

<sub>Recorded on an Android emulator with real, live weather data.</sub>

## Features

<table>
  <tr>
    <td align="center"><img src="store/screenshots/01-alive.png" width="180" alt="Animated skies" /></td>
    <td align="center"><img src="store/screenshots/02-golden-hour.png" width="180" alt="Golden hour" /></td>
    <td align="center"><img src="store/screenshots/03-rain.png" width="180" alt="Rain with ambient sound" /></td>
    <td align="center"><img src="store/screenshots/04-forecast.png" width="180" alt="Weekly forecast" /></td>
  </tr>
  <tr>
    <td align="center"><img src="store/screenshots/08-skyline.png" width="180" alt="Landmark skylines" /></td>
    <td align="center"><img src="store/screenshots/09-night.png" width="180" alt="City lights at night" /></td>
    <td align="center"><img src="store/screenshots/10-world.png" width="180" alt="Skylines around the world" /></td>
    <td align="center"><img src="store/screenshots/11-moon.png" width="180" alt="Moonrise and moonset" /></td>
  </tr>
  <tr>
    <td align="center"><img src="store/screenshots/12-history.png" width="180" alt="10 years of history" /></td>
    <td align="center"><img src="store/screenshots/13-outlook.png" width="180" alt="Climate outlook" /></td>
    <td align="center"><img src="store/screenshots/14-widgets.png" width="180" alt="Clock and weather widgets" /></td>
    <td align="center"><img src="store/screenshots/07-search.png" width="180" alt="City search" /></td>
  </tr>
</table>

- 🌦️ **Skies that feel alive:** sun, rain, snow, storms, fog and starry nights, each one animated, following your city's real sunrise and sunset.
- 🏙️ **Your city on the horizon:** 14 hand-drawn landmarks (Eiffel Tower, Taj Mahal, Faisal Mosque, Opera House, Christ the Redeemer…) and 8 regional town styles, so every city gets its own skyline. Windows glow and beacons blink at night.
- 🔊 **Rain you can hear:** a few calm seconds of soft rain, wind, birdsong or crickets, matched to the sky.
- 📈 **Your week at a glance:** a 24-hour temperature curve and a clear 7-day forecast.
- 🕰️ **10 years of history:** how today compares with this exact date over the last decade.
- 📅 **Plan up to a year ahead:** typical weather for any of the next 12 months, anywhere.
- 🌙 **Every detail:** sun path, moonrise and moonset, moon phase, wind, humidity and UV.
- 🏠 **Home-screen widgets:** a weather widget plus Clock & Weather widgets with a live clock on your own sky.
- 🔎 **Any city, in seconds:** typo-tolerant search over 11,500+ cities, fully offline.
- 📸 **Share your sky:** turn the current scene into a Story or Post picture.
- ⏰ **Morning forecast:** one gentle note at 7:30 with the day ahead.
- 📱 **Phones, tablets, foldables and landscape.**

## How it's built

A small, carefully structured React Native (Expo) codebase where design and performance come first.

| | |
|---|---|
| **Scenes in code, not video** | Every sky, cloud, raindrop and skyline is plain SVG drawn once. Only the wrapping views move, all on the **native driver** through one shared loop, so animation stays smooth on low-end phones even while data loads. |
| **Skyline engine** | The skyline is picked offline from the coordinates (nearest city → country → landmark, else a regional town generated from a seed of the location). Its colours are mixed from the sky's horizon for each time of day and weather. |
| **Local-first** | Cities, weather and history live in SQLite on the phone. The cache paints instantly, with at most one small request per city every 10 minutes. No polling. |
| **Free and key-less APIs** | Weather and search from [Open-Meteo](https://open-meteo.com); 10 years of daily history fetched once a year per place; moon rise/set computed on the phone. |
| **Native widgets** | A picture widget drawn from the same SVG sky, plus a small Kotlin module that uses Android's `TextClock` for the live clock widgets. |
| **Light by design** | About 15 MB on Google Play: R8 shrinking, per-device app bundles, short AAC audio, icons imported per family, few native dependencies. |
| **Privacy-minded analytics** | Anonymous usage stats and crash reports (Firebase), with a switch in Settings. No location, no city names, no advertising ID. |

```
screens/       full screens (layout only)
components/    UI pieces; scene/ = animated sky layers, scene/skyline/ = landmarks and towns
hooks/         state and reusable logic
widgets/       Android home-screen widgets
modules/       local native module (Kotlin) for the clock widgets
services/      network calls (all with timeouts)
db/            on-device SQLite storage
utils/         pure helpers (weather codes, time, units, climate maths)
```

## Credits

- Weather data by [Open-Meteo.com](https://open-meteo.com) (CC BY 4.0)
- City data by [GeoNames](https://www.geonames.org) (CC BY 4.0)
- Ambient sounds and music: CC0 recordings, listed in [`assets/sounds/CREDITS.md`](assets/sounds/CREDITS.md) and [`assets/music/CREDITS.md`](assets/music/CREDITS.md)

## A small, kind request 🙏

Surreal Weather is a **free app** with no ads, made with a lot of care.
This code is public so others can **read it, learn from it and use it for study or research**,
and to show how the app is built.

Please **don't republish, rebrand or upload copies of this app** (or its artwork, scenes and skylines)
to any app store or website. If you like it, the best support is to
**[download it on Google Play](https://play.google.com/store/apps/details?id=com.anas.surrealweather&hl=en)**,
leave a review, and tell a friend. 💙

Want to use part of it for something? Just ask: **contact@shahkings.com**.

<div align="center">
<sub>© 2026 ShahKings · All rights reserved · see <a href="LICENSE">LICENSE</a></sub>
</div>
