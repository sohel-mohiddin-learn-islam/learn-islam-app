package com.sohel.learnislam;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Build;
import android.os.SystemClock;
import android.widget.RemoteViews;

import org.json.JSONArray;
import org.json.JSONObject;

import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;

/** Home-screen widget: next prayer name, its time and a live countdown. */
public class PrayerWidgetProvider extends AppWidgetProvider {
    static final String PREFS = "li_prayer_widget";

    @Override
    public void onUpdate(Context ctx, AppWidgetManager mgr, int[] ids) {
        for (int id : ids) mgr.updateAppWidget(id, build(ctx));
        scheduleNext(ctx);
    }

    @Override
    public void onReceive(Context ctx, Intent intent) {
        super.onReceive(ctx, intent);
        if ("com.sohel.learnislam.PRAYER_TICK".equals(intent.getAction())) refreshAll(ctx);
    }

    static void refreshAll(Context ctx) {
        AppWidgetManager mgr = AppWidgetManager.getInstance(ctx);
        int[] ids = mgr.getAppWidgetIds(new ComponentName(ctx, PrayerWidgetProvider.class));
        for (int id : ids) mgr.updateAppWidget(id, build(ctx));
        scheduleNext(ctx);
    }

    private static RemoteViews build(Context ctx) {
        RemoteViews v = new RemoteViews(ctx.getPackageName(), R.layout.widget_prayer);
        Intent open = new Intent(ctx, MainActivity.class);
        v.setOnClickPendingIntent(R.id.widget_root, PendingIntent.getActivity(ctx, 0, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        try {
            JSONArray a = new JSONArray(ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("times", "[]"));
            long now = System.currentTimeMillis();
            for (int i = 0; i < a.length(); i++) {
                JSONObject o = a.getJSONObject(i);
                long at = o.getLong("at");
                if (at > now) {
                    v.setTextViewText(R.id.widget_name, "Next: " + o.getString("name"));
                    v.setTextViewText(R.id.widget_time, new SimpleDateFormat("h:mm a", Locale.getDefault()).format(new Date(at)));
                    v.setChronometerCountDown(R.id.widget_count, true);
                    v.setChronometer(R.id.widget_count, SystemClock.elapsedRealtime() + (at - now), null, true);
                    return v;
                }
            }
        } catch (Exception ignored) { }
        v.setTextViewText(R.id.widget_name, "Open the app");
        v.setTextViewText(R.id.widget_time, "to load prayer times");
        v.setChronometer(R.id.widget_count, SystemClock.elapsedRealtime(), null, false);
        return v;
    }

    /** Wake up at the next prayer so the widget moves on to the following one. */
    private static void scheduleNext(Context ctx) {
        try {
            JSONArray a = new JSONArray(ctx.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString("times", "[]"));
            long now = System.currentTimeMillis();
            for (int i = 0; i < a.length(); i++) {
                long at = a.getJSONObject(i).getLong("at");
                if (at > now) {
                    Intent it = new Intent(ctx, PrayerWidgetProvider.class).setAction("com.sohel.learnislam.PRAYER_TICK");
                    PendingIntent pi = PendingIntent.getBroadcast(ctx, 1, it, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
                    AlarmManager am = (AlarmManager) ctx.getSystemService(Context.ALARM_SERVICE);
                    if (Build.VERSION.SDK_INT >= 23) am.setAndAllowWhileIdle(AlarmManager.RTC, at + 1000, pi);
                    else am.set(AlarmManager.RTC, at + 1000, pi);
                    return;
                }
            }
        } catch (Exception ignored) { }
    }
}
