# Profile photo uploads for the app


## Profile photos (API 1.26.0, pending deployment)

PUT /api/v1/users/me/photo accepts the user's Bearer token and raw JPEG bytes with Content-Type image/jpeg, at most 1 MiB. Crop on the device first, preferably to 512 by 512 pixels. Decoded images are limited to 16777216 pixels. The server validates, strips metadata and stores a 512 by 512 JPEG. The usual success envelope contains data.profilePhotoUrl (string).

DELETE /api/v1/users/me/photo removes the photo and returns data.profilePhotoUrl = null. Both operations allow 20 changes per hour per user. Errors include 400 (invalid image/type), 401 (authentication required), 413 (body too large), 429 (rate limit), and 503 (storage unavailable). Keep the previous image until saving succeeds. GET /api/v1/users/me returns the current URL. Session photo claims can be older, so use the profile response after editing.

The website accepts JPG, PNG and WebP source files up to 5 MB and crops them before encoding JPEG. Mobile should offer a picker, crop/zoom preview, Save, Cancel and Remove. Show initials when the URL is null. This photo belongs to the shared E-Cell/E-Summit account.
