import { File, Paths } from "expo-file-system";
import * as Sharing from "expo-sharing";
import { reportError } from "./analytics";

/* ------------------------------------------------------------------
 * shareImage — turns the ShareCard (an Svg ref) into a PNG and opens
 * the phone's share sheet: WhatsApp, Instagram (Stories / Feed / Chats),
 * Facebook (Stories / Feed), Messages... whatever the user has installed.
 *
 * Steps: Svg.toDataURL (react-native-svg renders the drawing at full
 * size) → write to the cache folder → Sharing.shareAsync.
 * Returns true when the sheet opened; never throws (logs + false).
 * ------------------------------------------------------------------ */

/** Svg ref → base64 PNG at width × height px */
function toPng(svg, width, height) {
    return new Promise((resolve, reject) => {
        if (!svg?.toDataURL) return reject(new Error("card not ready"));
        // A broken render never calls back: don't leave the button spinning forever
        const timer = setTimeout(() => reject(new Error("render timed out")), 8000);
        svg.toDataURL((base64) => {
            clearTimeout(timer);
            resolve(base64);
        }, { width, height });
    });
}

export async function shareCardImage(svg, width, height) {
    try {
        if (!(await Sharing.isAvailableAsync())) throw new Error("sharing not available on this device");
        const base64 = await toPng(svg, width, height);

        // Fixed name: each share replaces the last, so the cache never piles up
        const file = new File(Paths.cache, "surreal-weather-sky.png");
        if (file.exists) file.delete();
        file.create();
        file.write(base64, { encoding: "base64" });
        console.log("[share] image ready:", width, "×", height);

        await Sharing.shareAsync(file.uri, { mimeType: "image/png", dialogTitle: "Share your sky" });
        return true;
    } catch (err) {
        console.warn("[share] failed:", err.message);
        reportError(err, "[share] picture failed"); // non-fatal, shows in Crashlytics
        return false;
    }
}
