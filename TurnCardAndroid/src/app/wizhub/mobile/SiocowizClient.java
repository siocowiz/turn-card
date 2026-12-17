package com.siocowiz.core;

import java.io.UnsupportedEncodingException;
import java.net.URI;
import java.net.URLDecoder;
import java.net.URLEncoder;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.Collections;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;
import static java.nio.charset.StandardCharsets.UTF_8;

/**
 * Android 8+ request builder. Open the authorization URL in the system browser.
 * Execute requests with the host's HTTP stack, with redirects and logging off.
 */
public final class SiocowizClient {
    private final String project, key, clientId, redirect;
    private final SecureRandom random = new SecureRandom();

    public SiocowizClient(String projectRef, String publishableKey, UUID clientId, String redirect) {
        URI callback = URI.create(redirect);
        if (!projectRef.matches("[a-z0-9-]+") || !publishableKey.startsWith("sb_publishable_")
                || !"https".equals(callback.getScheme()) || callback.getHost() == null
                || callback.getUserInfo() != null || callback.getQuery() != null || callback.getFragment() != null) {
            throw new IllegalArgumentException("Check project settings and Android App Link");
        }
        this.project = "https://" + projectRef + ".supabase.co";
        this.key = publishableKey;
        this.clientId = clientId.toString();
        this.redirect = redirect;
    }

    public static final class Request {
        public final String url, method, body;
        public final Map<String, String> headers;

        private Request(String url, String method, String body, Map<String, String> headers) {
            this.url = url;
            this.method = method;
            this.body = body;
            this.headers = Collections.unmodifiableMap(headers);
        }
    }

    private static String base64(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private String nonce() {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        return base64(bytes);
    }

    private static String encode(String value) {
        try { return URLEncoder.encode(value, "UTF-8"); }
        catch (UnsupportedEncodingException impossible) { throw new AssertionError(impossible); }
    }

    private static String decode(String value) {
        try { return URLDecoder.decode(value, "UTF-8"); }
        catch (UnsupportedEncodingException impossible) { throw new AssertionError(impossible); }
    }

    public final class Login {
        private final String state = nonce(), verifier = nonce();
        private final long started = System.nanoTime();
        private boolean consumed;

        private Login() {}

        public String authorizationUrl() {
            try {
                byte[] hash = MessageDigest.getInstance("SHA-256").digest(verifier.getBytes(UTF_8));
                return project + "/auth/v1/oauth/authorize?response_type=code&scope=openid&client_id="
                        + clientId + "&redirect_uri=" + encode(redirect) + "&state=" + state
                        + "&code_challenge_method=S256&code_challenge=" + base64(hash);
            } catch (NoSuchAlgorithmException impossible) {
                throw new AssertionError(impossible);
            }
        }

        public synchronized Request exchange(String callback) {
            if (consumed || System.nanoTime() - started > 600_000_000_000L
                    || !callback.startsWith(redirect + "?") || callback.contains("#")) {
                throw new IllegalArgumentException("Invalid or expired callback");
            }
            Map<String, String> fields = new HashMap<>();
            for (String pair : callback.substring(redirect.length() + 1).split("&")) {
                String[] parts = pair.split("=", 2);
                if (parts.length != 2 || fields.put(decode(parts[0]), decode(parts[1])) != null)
                    throw new IllegalArgumentException("Invalid callback field");
            }
            String code = fields.get("code");
            if (!state.equals(fields.get("state")) || fields.containsKey("error") || code == null || code.isEmpty())
                throw new IllegalArgumentException("Authorization canceled or invalid");
            consumed = true;
            return token("grant_type=authorization_code&code=" + encode(code)
                    + "&redirect_uri=" + encode(redirect) + "&code_verifier=" + verifier);
        }
    }

    public Login start() { return new Login(); }

    private Request token(String body) {
        Map<String, String> headers = new HashMap<>();
        headers.put("apikey", key);
        headers.put("Content-Type", "application/x-www-form-urlencoded");
        return new Request(project + "/auth/v1/oauth/token", "POST", body + "&client_id=" + clientId, headers);
    }

    public Request refresh(String refreshToken) {
        return token("grant_type=refresh_token&refresh_token=" + encode(refreshToken));
    }

    private Request data(String token, String method, String path, String body) {
        Map<String, String> headers = new HashMap<>();
        headers.put("apikey", key);
        headers.put("Authorization", "Bearer " + token);
        if (body != null) {
            headers.put("Content-Type", "application/json");
            headers.put("Prefer", "return=representation");
        }
        return new Request(project + "/rest/v1/" + path, method, body, headers);
    }

    public Request access(String token) {
        return data(token, "GET", "core_access?select=client_id&client_id=eq." + clientId + "&enabled=is.true", null);
    }

    public Request load(String token) {
        return data(token, "GET", "core_snapshots?select=payload,revision,updated_at&client_id=eq." + clientId, null);
    }

    /** Supply the complete JSON request object, with exactly one field named payload. */
    public Request save(String token, UUID revision, String body) {
        return revision == null
                ? data(token, "POST", "core_snapshots", body)
                : data(token, "PATCH", "core_snapshots?revision=eq." + revision, body);
    }
}
