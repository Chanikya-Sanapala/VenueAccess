package com.venueaccess.launcher;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;
import androidx.browser.customtabs.CustomTabColorSchemeParams;
import androidx.browser.customtabs.CustomTabsIntent;

public final class LauncherActivity extends Activity {
    private int dp(int n) {
        return Math.round(n * getResources().getDisplayMetrics().density);
    }
    private GradientDrawable fill(int color, int radius) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(color);
        g.setCornerRadius(dp(radius));
        return g;
    }
    private TextView text(String value, int size, int color) {
        TextView view = new TextView(this);
        view.setText(value);
        view.setTextSize(size);
        view.setTextColor(color);
        view.setGravity(Gravity.CENTER);
        view.setLineSpacing(dp(2), 1f);
        return view;
    }
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        final String url = LaunchUrl.validate(BuildConfig.VENUE_ACCESS_URL, BuildConfig.DEBUG);
        ScrollView root = new ScrollView(this);
        root.setFillViewport(true);
        root.setBackground(new GradientDrawable(GradientDrawable.Orientation.TL_BR,
            new int[]{ Color.rgb(255,244,228), Color.rgb(250,186,143), Color.rgb(240,142,93) }));
        LinearLayout body = new LinearLayout(this);
        body.setOrientation(LinearLayout.VERTICAL);
        body.setGravity(Gravity.CENTER);
        body.setPadding(dp(22), dp(34), dp(22), dp(34));
        root.setOnApplyWindowInsetsListener((view, insets) -> {
            body.setPadding(dp(22)+insets.getSystemWindowInsetLeft(), dp(28)+insets.getSystemWindowInsetTop(),
                dp(22)+insets.getSystemWindowInsetRight(), dp(28)+insets.getSystemWindowInsetBottom());
            return insets;
        });
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setGravity(Gravity.CENTER);
        panel.setBackground(fill(Color.argb(233,255,252,247), 30));
        panel.setPadding(dp(22), dp(24), dp(22), dp(24));
        panel.setElevation(dp(6));

        TextView title = text("Venue Access", 38, Color.rgb(81,44,28));
        title.setTypeface(Typeface.create("serif", Typeface.ITALIC));
        panel.addView(title);
        TextView detail = text(url == null
            ? "Set the Venue Access server URL in Android Studio, then rebuild."
            : "Every event teaches the next one.", 16, Color.rgb(103,65,47));
        detail.setPadding(0, dp(12), 0, dp(16));
        panel.addView(detail);
        Button launch = new Button(this);
        launch.setText("Open workspace");
        launch.setAllCaps(false);
        launch.setEnabled(url != null);
        launch.setMinimumHeight(dp(50));
        launch.setTextColor(Color.rgb(92,45,24));
        launch.setBackgroundTintList(ColorStateList.valueOf(Color.rgb(255,217,188)));
        launch.setOnClickListener(v -> openWorkspace(url));
        panel.addView(launch, new LinearLayout.LayoutParams(-1, -2));
        if (url != null) {
            TextView host = text(Uri.parse(url).getHost(), 13, Color.rgb(103,65,47));
            host.setPadding(0, dp(10), 0, 0);
            panel.addView(host);
        }
        body.addView(panel, new LinearLayout.LayoutParams(-1, -2));
        root.addView(body);
        setContentView(root);
    }

    private void openWorkspace(String url) {
        if (url == null) return;
        Uri uri = Uri.parse(url);
        CustomTabColorSchemeParams colors = new CustomTabColorSchemeParams.Builder()
            .setToolbarColor(Color.rgb(255,238,224)).build();
        try {
            new CustomTabsIntent.Builder().setDefaultColorSchemeParams(colors)
                .setShowTitle(true).build().launchUrl(this, uri);
        } catch (ActivityNotFoundException first) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, uri).addCategory(Intent.CATEGORY_BROWSABLE));
            } catch (ActivityNotFoundException noBrowser) {
                Toast.makeText(this, "Install a browser to open Venue Access.", Toast.LENGTH_LONG).show();
            }
        }
    }
}
