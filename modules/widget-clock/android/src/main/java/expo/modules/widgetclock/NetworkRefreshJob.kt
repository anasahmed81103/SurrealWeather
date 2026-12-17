package expo.modules.widgetclock

import android.app.job.JobInfo
import android.app.job.JobParameters
import android.app.job.JobScheduler
import android.app.job.JobService
import android.appwidget.AppWidgetManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.util.Log

/* ------------------------------------------------------------------
 * NetworkRefreshJob — "refresh the widgets as soon as the internet is back".
 *
 * Android refreshes widgets only every 30 min and has no "internet came
 * back" event for apps that aren't open. So when a widget refresh finds
 * no internet, JS calls schedule(): a one-off JobScheduler job that waits
 * for a working network. When it runs, it sends APPWIDGET_UPDATE to every
 * widget of this app — the same signal as the 30-min timer, so
 * react-native-android-widget runs the normal widget task and fetches.
 *
 * Same job id each time → scheduling again just replaces it (never piles up).
 * MIN_DELAY_MS: if the internet is "on" but our fetch still failed
 * (server down), this stops it retrying more than once every 2 minutes.
 * Not persisted across reboots: after a reboot the 30-min timer takes over.
 * ------------------------------------------------------------------ */

class NetworkRefreshJob : JobService() {
    override fun onStartJob(params: JobParameters?): Boolean {
        refreshAllWidgets(applicationContext)
        return false // all done (the broadcasts start the widget task)
    }

    override fun onStopJob(params: JobParameters?) = false

    companion object {
        private const val TAG = "WidgetClock"
        private const val JOB_ID = 7301
        private const val MIN_DELAY_MS = 2 * 60 * 1000L

        fun schedule(context: Context): Boolean {
            val job = JobInfo.Builder(JOB_ID, ComponentName(context, NetworkRefreshJob::class.java))
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setMinimumLatency(MIN_DELAY_MS)
                .build()
            val scheduler = context.getSystemService(Context.JOB_SCHEDULER_SERVICE) as JobScheduler
            val ok = scheduler.schedule(job) == JobScheduler.RESULT_SUCCESS
            Log.i(TAG, "refresh-when-online job scheduled: $ok")
            return ok
        }

        private fun refreshAllWidgets(context: Context) {
            val manager = AppWidgetManager.getInstance(context)
            manager.installedProviders
                .filter { it.provider.packageName == context.packageName }
                .forEach { info ->
                    val ids = manager.getAppWidgetIds(info.provider)
                    if (ids.isEmpty()) return@forEach
                    Log.i(TAG, "internet is back → updating ${info.provider.shortClassName} ${ids.joinToString()}")
                    context.sendBroadcast(
                        Intent(AppWidgetManager.ACTION_APPWIDGET_UPDATE)
                            .setComponent(info.provider)
                            .putExtra(AppWidgetManager.EXTRA_APPWIDGET_IDS, ids)
                    )
                }
        }
    }
}
