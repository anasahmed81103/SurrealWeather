import React, { useEffect, useMemo, useRef, useState } from "react";
import { Animated, RefreshControl, StyleSheet, Text, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";

import useCityWeather from "../hooks/useCityWeather";
import useMinuteTick from "../hooks/useMinuteTick";
import useSoundSetting from "../hooks/useSoundSetting";
import useAmbientSound from "../hooks/useAmbientSound";
import useClimateHistory from "../hooks/useClimateHistory";
import useDailyNotes from "../hooks/useDailyNotes";
import useUnits from "../hooks/useUnits";
import useFirstRunOffers from "../hooks/useFirstRunOffers";
import useUsageTracking from "../hooks/useUsageTracking";
import useAnalyticsSetting from "../hooks/useAnalyticsSetting";
import { track } from "../utils/analytics";
import { canPinWidget, pinWidget } from "../widgets/pinWidget";
import { cityNow, deviceOffsetSeconds, getDayPhase, parseCityTime } from "../utils/time";
import { getAmbience, getMusic } from "../utils/ambience";
import { getMoonPhase } from "../utils/moonPhase";
import { getWeatherInfo } from "../utils/weatherCodes";

import WeatherScene from "../components/scene/WeatherScene";
import { pickLandmark } from "../components/scene/skyline";
import CityHeader from "../components/CityHeader";
import CityPicker from "../components/CityPicker";
import ClimateScreen from "./ClimateScreen";
import CurrentWeather from "../components/CurrentWeather";
import HourlyChart from "../components/HourlyChart";
import DailyForecast from "../components/DailyForecast";
import WeatherDetails from "../components/WeatherDetails";
import HistoryCard from "../components/details/HistoryCard";
import OfferCard from "../components/OfferCard";
import SettingsSheet from "../components/SettingsSheet";
import ShareSheet from "../components/ShareSheet";
import StatusMessage from "../components/StatusMessage";
import FadeIn from "../components/FadeIn";
import ResponsiveColumns from "../components/ResponsiveColumns";
import { colors, fonts } from "../components/theme";

/* ------------------------------------------------------------------
 * WeatherScreen — the main (and only) screen. Layout only:
 *
 *   [animated WeatherScene, full screen, drifts up slightly on scroll]
 *   CityHeader          (right under the status bar)
 *   ScrollView          (pull down to refresh)
 *     CurrentWeather → HourlyChart → DailyForecast → (OfferCard: sound / widget, once each)
 *       → HistoryCard → WeatherDetails
 *     (most-used first: now, next hours, the week; then the 10-year story;
 *      then the detail tiles and the sun/moon arcs)
 *     (cards fade in one after another; on tablets, unfolded foldables and
 *      in landscape the deeper cards move into a second column — ResponsiveColumns)
 *   CityPicker          (bottom sheet)
 *   SettingsSheet       (units, sound, morning note, widget — ⚙ in the header)
 *   ShareSheet          ("Share your sky" picture, from the hero)
 *   ClimateScreen       (full-screen outlook, from "Explore the year")
 *
 * All data/state comes from useCityWeather().
 * ------------------------------------------------------------------ */

// DEV ONLY: preview any scene regardless of the real weather, e.g.
//   { code: 95, phase: "night" }   (codes: utils/weatherCodes.js)
//   { code: 0, phase: "dusk", landmark: "eiffelTower" }   (ids: LANDMARKS / REGIONS in components/scene/skyline/index.js)
// Keep this null in normal use.
const DEBUG_SCENE = null;

const STAGGER_MS = 110; // delay between each card's entrance
const PARALLAX = 80; // how far (px) the sky drifts while scrolling

export default function WeatherScreen() {
    const insets = useSafeAreaInsets();
    const nowMs = useMinuteTick();
    const [pickerOpen, setPickerOpen] = useState(false);
    const [outlookOpen, setOutlookOpen] = useState(false);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [shareOpen, setShareOpen] = useState(false);
    const { city, isHome, cities, weather, status, refreshing, refresh, selectCity, addPlace, removeCity, makeHome } =
        useCityWeather();

    // °C/°F etc. — "auto" follows the HOME city's country (not the city being viewed)
    const home = cities.find((c) => c.isDefault);
    const { units, ready: unitsReady, change: changeUnits } = useUnits(home);

    const ready = status === "ready" && weather && unitsReady;
    const sidePad = 32 + insets.left + insets.right; // total horizontal padding around the cards // wait for units, so °C never flashes before °F

    // City-local time drives the clock and the sky (dawn / day / dusk / night)
    const localTime = cityNow(weather?.utc_offset_seconds ?? deviceOffsetSeconds(), nowMs);
    const phase = weather
        ? getDayPhase(localTime, parseCityTime(weather.daily.sunrise[0]), parseCityTime(weather.daily.sunset[0]))
        : "night";
    const sceneCode = DEBUG_SCENE?.code ?? weather?.current.weather_code ?? 3; // overcast while nothing is loaded
    const scenePhase = DEBUG_SCENE?.phase ?? phase;
    const southern = (weather?.latitude ?? 0) < 0;
    // Landmark on the horizon (Faisal Mosque, Eiffel Tower...) — picked offline from the coordinates
    const landmark = useMemo(
        () => (DEBUG_SCENE?.landmark ? { id: DEBUG_SCENE.landmark, seed: 7 } : pickLandmark(city?.lat, city?.lng)),
        [city?.lat, city?.lng]
    );
    // 10-year "on this day" history — loads after the forecast, hidden until ready
    const { history, status: historyStatus } = useClimateHistory(city?.lat, city?.lng, weather?.daily.time[0]);
    const moonPhase = useMemo(() => getMoonPhase(new Date(nowMs)), [Math.floor(nowMs / 3600000)]); // hourly is plenty

    // A short ambient "sound moment" each time new weather loads
    // (app open, city change, pull-to-refresh) — `weather` is the trigger
    const [soundOn, toggleSound, setSound] = useSoundSetting();
    useAmbientSound(
        ready ? getAmbience(sceneCode, scenePhase) : null,
        ready ? getMusic(sceneCode, scenePhase, localTime.getUTCHours()) : null, // soft tune in serene moments
        soundOn,
        ready ? weather : null
    );

    // 7:30 AM forecast notification (home city only): on by default, permission asked once on first launch
    const notes = useDailyNotes(city?.name, weather, isHome, units);

    // Nudges: one-time cards (try sound → add a widget) + a sound bubble now and then
    const offers = useFirstRunOffers(soundOn);

    // Usage stats (Google Analytics via Firebase): screens + weather shown here, taps in the handlers below
    const stats = useAnalyticsSetting();
    useUsageTracking({
        open: { picker: pickerOpen, settings: settingsOpen, share: shareOpen, outlook: outlookOpen },
        cityName: city?.name,
        isHome,
        weatherTime: ready ? weather.current.time : null,
        sky: getWeatherInfo(sceneCode).kind,
        phase: scenePhase,
        soundOn,
        tempUnit: unitsReady ? units.temp : null,
        notesOn: notes.notesOn,
    });

    // Scroll position drives the hero fade and the sky parallax (all on the native thread)
    const scrollY = useRef(new Animated.Value(0)).current;
    const onScroll = Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true });
    const skyShift = scrollY.interpolate({ inputRange: [0, 600], outputRange: [0, -PARALLAX], extrapolate: "clamp" });
    useEffect(() => scrollY.setValue(0), [city?.name]); // new city → content remounts at the top

    // Small haptic "ticks" make actions feel physical
    const tap = () => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const onRefresh = () => { tap(); refresh(); track("refresh"); };
    const onToggleSound = (from) => { tap(); toggleSound(); track("sound_toggle", { value: soundOn ? "off" : "on", from }); };
    const openPicker = () => { tap(); setPickerOpen(true); };
    const openOutlook = () => { tap(); setOutlookOpen(true); track("outlook_open"); };
    const onToggleNotes = () => { tap(); notes.toggle(); track("morning_note_toggle", { value: notes.notesOn ? "off" : "on" }); };
    const openSettings = () => { tap(); setSettingsOpen(true); };
    const openShare = (from) => { tap(); setShareOpen(true); track("share_open", { from }); };
    const onAddWidget = () => { tap(); pinWidget(); track("widget_pin_request", { from: "settings" }); };
    const onUnits = (kind, value) => { changeUnits(kind, value); track("units_change", { kind, value }); };
    // City picker actions (no city names are sent)
    const onSelectCity = (name) => { track("city_switch"); return selectCity(name); };
    const onAddPlace = (place) => { track("city_add"); return addPlace(place); };
    const onRemoveCity = (name) => { track("city_remove"); return removeCity(name); };
    const onMakeHome = (name) => { track("city_make_home"); return makeHome(name); };
    const offerActions = {
        sound: { accept: () => { setSound(true); offers.done("sound"); }, dismiss: () => offers.done("sound") },
        widget: {
            accept: () => { pinWidget(); offers.done("widget"); track("widget_pin_request", { from: "offer" }); },
            dismiss: () => offers.done("widget"),
        },
    };

    return (
        <View style={styles.screen}>
            <Animated.View style={[styles.sky, { transform: [{ translateY: skyShift }] }]}>
                <WeatherScene
                    code={sceneCode}
                    phase={scenePhase}
                    wind={weather?.current.wind_speed_10m}
                    moonPhase={moonPhase}
                    southern={southern}
                    landmark={landmark}
                    groundOffset={PARALLAX}
                />
            </Animated.View>

            <CityHeader
                cityName={city?.name ?? "Locating…"}
                isHome={isHome}
                localTime={localTime}
                onPress={openPicker}
                soundOn={soundOn}
                onToggleSound={() => onToggleSound("header")}
                onOpenSettings={openSettings}
                onShare={ready ? () => openShare("header") : null}
                nudge={
                    ready && offers.soundNudge
                        ? {
                            ambienceKey: getAmbience(sceneCode, scenePhase)?.key,
                            onPlay: () => { tap(); setSound(true); offers.hideNudge(false); track("sound_toggle", { value: "on", from: "nudge" }); },
                            onNever: () => { tap(); offers.hideNudge(true); track("sound_nudge_never"); },
                            onTimeout: () => offers.hideNudge(false),
                        }
                        : null
                }
                scrollY={ready ? scrollY : null}
                temp={weather?.current.temperature_2m}
                label={weather ? getWeatherInfo(weather.current.weather_code).label : ""}
            />

            {ready ? (
                <Animated.ScrollView
                    key={city?.name} // remount per city → fresh entrance animation, scrolled to top
                    contentContainerStyle={[
                        styles.content,
                        // landscape: the camera cutout / nav bar can sit on the left or right
                        { paddingLeft: 16 + insets.left, paddingRight: 16 + insets.right, paddingBottom: insets.bottom + 24 },
                    ]}
                    showsVerticalScrollIndicator={false}
                    onScroll={onScroll}
                    scrollEventThrottle={16}
                    refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#fff" />}
                >
                    <ResponsiveColumns
                        sidePadding={sidePad}
                        main={
                            <>
                                <FadeIn delay={0}>
                                    <CurrentWeather weather={weather} scrollY={scrollY} onShare={() => openShare("hero")} />
                                </FadeIn>
                                <FadeIn delay={STAGGER_MS * 1}>
                                    <HourlyChart hourly={weather.hourly} />
                                </FadeIn>
                                <FadeIn delay={STAGGER_MS * 2}>
                                    <DailyForecast daily={weather.daily} currentTemp={weather.current.temperature_2m} />
                                </FadeIn>
                                {offers.offer && (
                                    <FadeIn key={offers.offer} delay={STAGGER_MS * 3}>
                                        <OfferCard
                                            offer={offers.offer}
                                            onAccept={() => { tap(); offerActions[offers.offer].accept(); track("offer_accept", { offer: offers.offer }); }}
                                            onDismiss={() => { tap(); offerActions[offers.offer].dismiss(); track("offer_dismiss", { offer: offers.offer }); }}
                                        />
                                    </FadeIn>
                                )}
                            </>
                        }
                        side={
                            <>
                                {historyStatus !== "none" && (
                                    <FadeIn delay={STAGGER_MS * 3}>
                                        <HistoryCard history={history} daily={weather.daily} onExplore={openOutlook} />
                                    </FadeIn>
                                )}
                                <FadeIn delay={STAGGER_MS * 4}>
                                    <WeatherDetails weather={weather} localTime={localTime} southern={southern} />
                                </FadeIn>
                            </>
                        }
                    />

                    {/* Attribution required by the free licences (CC BY 4.0) */}
                    <Text style={styles.credit}>Weather data by Open-Meteo.com · City data by GeoNames</Text>
                </Animated.ScrollView>
            ) : (
                <StatusMessage status={status} onRetry={onRefresh} />
            )}

            <CityPicker
                visible={pickerOpen}
                cities={cities}
                currentCity={city?.name}
                onClose={() => setPickerOpen(false)}
                onSelect={onSelectCity}
                onAddPlace={onAddPlace}
                onRemove={onRemoveCity}
                onMakeHome={onMakeHome}
            />

            <SettingsSheet
                visible={settingsOpen}
                onClose={() => setSettingsOpen(false)}
                units={units}
                onUnits={onUnits}
                soundOn={soundOn}
                onToggleSound={() => onToggleSound("settings")}
                notesOn={notes.notesOn}
                onToggleNotes={onToggleNotes}
                onAddWidget={canPinWidget ? onAddWidget : null}
                statsOn={stats.available ? stats.statsOn : null}
                onToggleStats={stats.toggleStats}
            />

            {/* The share picture is a still of the same scene: same sky, skyline and moon */}
            <ShareSheet
                visible={shareOpen}
                onClose={() => setShareOpen(false)}
                scene={{
                    city: city?.name,
                    weather,
                    localTime,
                    kind: getWeatherInfo(sceneCode).kind,
                    phase: scenePhase,
                    landmark,
                    moonPhase,
                }}
            />

            <ClimateScreen visible={outlookOpen} city={city} cities={cities} onClose={() => setOutlookOpen(false)} />

            <StatusBar style="light" />
        </View>
    );
}

const styles = StyleSheet.create({
    screen: { flex: 1, backgroundColor: "#0B1838" },
    // Taller than the screen so the parallax drift never shows an edge
    sky: { position: "absolute", top: 0, left: 0, right: 0, bottom: -PARALLAX },
    content: {},
    credit: {
        marginTop: 8,
        textAlign: "center",
        fontFamily: fonts.light,
        fontSize: 12,
        color: colors.textFaint,
    },
});
