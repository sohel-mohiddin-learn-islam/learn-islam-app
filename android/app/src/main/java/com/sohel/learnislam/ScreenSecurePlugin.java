package com.sohel.learnislam;

import android.view.WindowManager;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Blocks screenshots and screen recording while a view-once photo/video is open. */
@CapacitorPlugin(name = "ScreenSecure")
public class ScreenSecurePlugin extends Plugin {

    @PluginMethod
    public void enable(final PluginCall call) {
        getActivity().runOnUiThread(() -> {
            getActivity().getWindow().setFlags(WindowManager.LayoutParams.FLAG_SECURE, WindowManager.LayoutParams.FLAG_SECURE);
            call.resolve();
        });
    }

    @PluginMethod
    public void disable(final PluginCall call) {
        getActivity().runOnUiThread(() -> {
            getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_SECURE);
            call.resolve();
        });
    }
}
