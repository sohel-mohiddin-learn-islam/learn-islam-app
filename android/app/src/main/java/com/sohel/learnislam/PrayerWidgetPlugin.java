package com.sohel.learnislam;

import android.content.Context;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Lets the web app hand the upcoming prayer times to the home-screen widget. */
@CapacitorPlugin(name = "PrayerWidget")
public class PrayerWidgetPlugin extends Plugin {
    @PluginMethod
    public void save(PluginCall call) {
        try {
            JSArray times = call.getArray("times"); // [{name, at(ms)}...]
            getContext().getSharedPreferences(PrayerWidgetProvider.PREFS, Context.MODE_PRIVATE)
                .edit().putString("times", times.toString()).apply();
            PrayerWidgetProvider.refreshAll(getContext());
            call.resolve(new JSObject());
        } catch (Exception e) {
            call.reject(e.getMessage());
        }
    }
}
