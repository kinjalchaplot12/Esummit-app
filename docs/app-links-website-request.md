# Website request: open shared event links in the app (two static files)

**From:** E-Summit mobile app team
**To:** E-Summit website developer
**Date:** December 14, 2026

---

## 0. Summary

People share events from the app as website links, e.g.
`https://esummit.ecellmnit.org.in/events/esummit27-genisys` (School Track events: `/schools/events/{slug}`).

We'd like those links to **open the E-Summit app** when it's installed (and the website as today when it isn't). Android and iOS only allow this if the website says it trusts the app, through **two static files** in `/.well-known/`.

**Please add two files. That's all:**

| # | File | For |
|---|---|---|
| 1 | `/.well-known/assetlinks.json` | Android (App Links) |
| 2 | `/.well-known/apple-app-site-association` | iPhone (Universal Links), once the Apple Team ID is known (§3) |

No database, API, page or route changes. Nothing on the website looks or behaves differently. The app already handles these links (it sends `/events/{slug}` and `/schools/events/{slug}` to its event screen).

---

## 1. Rules

1. Add only these two files. Don't change anything else on the website.
2. Serve them on the **production domain** `https://esummit.ecellmnit.org.in` (and the testing domain too if easy).
3. Each must return **HTTP 200** with `Content-Type: application/json`, **directly**: no redirect, no login, no HTML wrapper.
4. Nothing in them is secret: the fingerprint is public information in every copy of the app.

In a Next.js app the usual place is `public/.well-known/`. The iOS file has **no `.json` extension**, so it may need a header rule to send `Content-Type: application/json` (e.g. `headers()` in `next.config.js` for `/.well-known/apple-app-site-association`).

---

## 2. Android — `/.well-known/assetlinks.json`

```json
[
  {
    "relation": ["delegate_permission/common.handle_all_urls"],
    "target": {
      "namespace": "android_app",
      "package_name": "org.ecellmnit.esummit",
      "sha256_cert_fingerprints": [
        "DD:6B:9A:60:6F:FC:6F:7B:E3:39:B0:CB:F2:45:59:B7:1A:A5:D6:DE:31:F7:FF:2E:50:76:86:D4:F0:E3:E5:3E"
      ]
    }
  }
]
```

The fingerprint is the app's signing certificate (EAS-managed keystore, used for every Android build).

**Later, when the app goes on Google Play:** Play re-signs the app with its own key. The app team will send that second fingerprint (Play Console → App integrity → App signing key certificate → SHA-256) to add to the same list.

**Check:** `https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://esummit.ecellmnit.org.in&relation=delegate_permission/common.handle_all_urls` should list the app.

---

## 3. iPhone — `/.well-known/apple-app-site-association`

Needs the Apple Developer **Team ID**, which the app team will send when the iOS app is set up. Until then, skip this file. Contents (replace `TEAMID`):

```json
{
  "applinks": {
    "details": [
      {
        "appIDs": ["TEAMID.org.ecellmnit.esummit"],
        "components": [
          { "/": "/events/*" },
          { "/": "/schools/events/*" }
        ]
      }
    ]
  }
}
```

---

## 4. Acceptance checklist

- [ ] `https://esummit.ecellmnit.org.in/.well-known/assetlinks.json` returns 200, `application/json`, the JSON above, no redirect.
- [ ] The Google check URL in §2 lists `org.ecellmnit.esummit`.
- [ ] (When the Team ID is known) `https://esummit.ecellmnit.org.in/.well-known/apple-app-site-association` returns 200, `application/json`.
- [ ] Nothing else on the website changed.
