package com.venueaccess.launcher;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;

/** Validate the build-configured destination before giving it to a browser. */
public final class LaunchUrl {
    private LaunchUrl() {}

    public static String validate(String value, boolean debug) {
        if (value == null || value.trim().isEmpty()) return null;
        try {
            URI uri = new URI(value.trim());
            if (uri.isOpaque() || uri.getHost() == null || uri.getHost().isEmpty()
                    || uri.getRawUserInfo() != null || uri.getRawFragment() != null
                    || uri.getRawQuery() != null || uri.getPort() < -1 || uri.getPort() > 65535) return null;
            String path = uri.getRawPath();
            if (path != null && !path.isEmpty() && !"/".equals(path)) return null;
            String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
            String host = uri.getHost().toLowerCase(Locale.ROOT);
            boolean loopback = "localhost".equals(host) || "127.0.0.1".equals(host) || "[::1]".equals(host);
            if (!"https".equals(scheme) && !(debug && loopback && "http".equals(scheme))) return null;
            return scheme + "://" + host + (uri.getPort() >= 0 ? ":" + uri.getPort() : "") + "/";
        } catch (URISyntaxException ignored) {
            return null;
        }
    }
}
