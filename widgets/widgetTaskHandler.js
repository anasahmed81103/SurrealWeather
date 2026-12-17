import React from "react";
import { WeatherWidget } from "./WeatherWidget";
import { getHomeWeather } from "./homeWeather";
import { scheduleWeatherAlerts } from "../notifications/scheduleAlerts";
import { CLOCK_WIDGETS, drawClockWidget } from "./clockWidget";
import { track, trackWidgetDaily } from "../utils/analytics";

/* ------------------------------------------------------------------
 * widgetTaskHandler — Android calls this (even when the app is closed)
 * when a widget is added, resized, or its 30-minute refresh is due.
 *
 *   Weather                         → drawn here by the library (renderWidget)
 *   ClockWeather, ClockWeatherClear → drawn by our native module (clockWidget.js),
 *                                     renderWidget is not called for them
 *
 * Clicks are handled natively (open the app), nothing to do here.
 *
 * Analytics: added / removed / resized are reported as they happen; the
 * 30-min refresh only as one "widget_active" a day per widget type.
 * ------------------------------------------------------------------ */

const WIDGET_EVENTS = {
    WIDGET_ADDED: "widget_added",
    WIDGET_DELETED: "widget_removed",
    WIDGET_RESIZED: "widget_resized",
};

export async function widgetTaskHandler({ widgetAction, widgetInfo, renderWidget }) {
    console.log("[widget]", widgetInfo.widgetName, widgetAction);
    const widget = widgetInfo.widgetName;
    // Awaited (both are quick, local) — the task may end right after a WIDGET_DELETED
    if (WIDGET_EVENTS[widgetAction]) await track(WIDGET_EVENTS[widgetAction], { widget });
    if (widgetAction === "WIDGET_UPDATE") await trackWidgetDaily(widget);
    if (widgetAction === "WIDGET_DELETED" || widgetAction === "WIDGET_CLICK") return;

    const data = await getHomeWeather(); // never throws
    // The 30-min refresh is also our only background chance to warn about rain (never throws)
    if (data.weather) await scheduleWeatherAlerts(data.city, data.weather);

    if (CLOCK_WIDGETS[widgetInfo.widgetName]) {
        await drawClockWidget(widgetInfo, data);
        return;
    }
    renderWidget(<WeatherWidget {...data} width={widgetInfo.width} height={widgetInfo.height} />);
}
