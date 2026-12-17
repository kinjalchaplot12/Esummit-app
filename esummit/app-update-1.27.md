# App handover: event sections, profile photos and Founders' 10 questions

Updated December 17, 2026. This consolidates the app work for API versions 1.24–1.27. Deployment on the testing server must be verified before app acceptance testing. All paths below include `/api/v1`; authenticated requests use `Authorization: Bearer <accessToken>` and the standard mobile response envelope (`data` on success).

## Files to use

Read this file first. Use `mobile-api-v1.md` for the full endpoint contracts, `mobile-app-guide.md` for screen behavior and `openapi-v1.yaml` for the machine-readable API specification. These four files are the complete handover for this work. The older `app-update-1.26.md` is a photo-only note and is not needed separately.

## 1. Event categories and speaker session tags

Read `category` and `speakerSessionType` from `GET /api/v1/events` and `GET /api/v1/events/{slug}`. The organiser selects them in the website admin event editor; do not infer categories from titles.

| API category | Events screen section |
| --- | --- |
| `FLAGSHIP` | Flagship events |
| `SPEAKER_SESSION` | Speaker Sessions |
| `FUN` | Fun events |
| `null` or missing | Other events |

Preserve the API order inside each section and hide empty sections. Keep existing track and eligibility behavior. For an unrecognised future category, use Other events rather than dropping the event.

Inside Speaker Sessions, `speakerSessionType` is `PANELISTS`, `SPEAKER`, or `null`. Display the corresponding **Panelists** or **Speaker** tag. Both types stay in Speaker Sessions. Null/missing means no tag; never default it to Speaker. Ignore the tag outside `SPEAKER_SESSION`. These fields classify events, not the separate `/speakers` directory.

Example event fields:

```json
{ "category": "SPEAKER_SESSION", "speakerSessionType": "PANELISTS" }
```

## 2. Users can change their profile photo in the app

Show `profilePhotoUrl` beside the profile name; use initials when null. Put Choose/change photo and Remove in Edit profile. Offer the device photo picker, a square crop with zoom, preview, Save and Cancel. Handle denied photo access and picker cancellation without changing the saved photo.

- Read the saved URL from `GET /api/v1/users/me`.
- Crop and encode JPEG on the device, preferably 512 × 512 pixels, at most 1 MiB (1,048,576 bytes).
- `PUT /api/v1/users/me/photo`: send **raw JPEG bytes** with `Content-Type: image/jpeg`. Do not send multipart, JSON or base64. Success returns `data.profilePhotoUrl` as a string.
- `DELETE /api/v1/users/me/photo`: success returns `data.profilePhotoUrl: null`.

The server validates the image, strips metadata and stores a 512 × 512 JPEG. Decoded input is limited to 16,777,216 pixels. Both changes allow 20 requests per hour per user. Handle 400 invalid image/type, 401 authentication, 413 too large, 429 rate limit and 503 storage unavailable. Keep the previous photo if saving fails. Refresh profile state and image caches after success; old token/session claims may still contain the previous URL. This is the shared account photo, so website edits must appear in the app too.

## 3. Founders' 10 questions before PPT submission

This feature needs an app screen even if the app already supports startup registration and PPT uploads. After registration/startup details, call authenticated `GET /api/v1/events/{slug}/participation` and read `data.questions`. Do not hard-code question text, options, IDs or the event slug.

```json
{
  "items": [
    { "id": "q1", "prompt": "Describe your startup", "kind": "TEXT", "options": [], "required": true, "answer": null },
    { "id": "q2", "prompt": "Stage", "kind": "SINGLE_CHOICE", "options": ["Idea", "Operating"], "required": true, "answer": { "text": null, "options": ["Idea"] } }
  ],
  "complete": false,
  "canAnswer": true
}
```

`questions: null` means no questions UI is needed. Otherwise show a compact **Answer questions**, **Continue answers** or **Review answers** button and progress, rather than every question in the registration card. Open a modal or dedicated screen with one question at a time, progress, Back and Next, then Submit answers on the final step. Prefill saved answers and keep question order from the API.

Only `canAnswer: true` users (solo entrant or team leader) can edit. Team members get a read-only View team answers action. Render `TEXT` as text input (maximum 2,000 characters), `SINGLE_CHOICE` as one selection, and `MULTI_CHOICE` as multiple selections. Use the exact option strings returned by the server. Mark required questions; optional questions may be left blank.

**Mobile save behavior:** the current mobile endpoint checks all required answers together (including previously saved answers). Unlike the website endpoint, it cannot save the first required answer while later required answers are still blank. Keep draft answers locally while moving between questions, and submit the full set on the final step. Do not label Next as server-saved. Scope any persisted draft to the signed-in account and event/entry, clear it on logout and after successful submission, and reconcile it with freshly fetched questions when reopening.

Send `PUT /api/v1/events/{slug}/answers`, `Content-Type: application/json`:

```json
{
  "answers": [
    { "questionId": "q1", "text": "Our startup builds..." },
    { "questionId": "q2", "options": ["Idea"] }
  ]
}
```

Success returns `data.questions` in the same shape. Replace local saved state with this response; show success only after the request succeeds. Allow later edits through the same flow. On failure retain the draft and offer retry. `VALIDATION_ERROR` covers missing required answers, stale questions and invalid options; refresh changed questions and let the user correct them. `NOT_REGISTERED` requires registration; `NOT_TEAM_LEADER` means the user cannot save for the team.

Enable PPT/file or link submission only once `questions.complete` is true (or questions is null), while also respecting existing leader permissions, team size, round status and submission deadlines. The server enforces this: submission init/link can return `403 QUESTIONS_REQUIRED`; refresh participation and open the questions flow. Completing questions alone does not override other submission rules.

## Acceptance checks for the app developer

1. Each event appears once in the correct section; Panelists and Speaker remain under Speaker Sessions. Test null tags, unclassified events and empty sections.
2. Pick, crop, cancel, upload, replace and remove a photo. Test upload failure, oversized JPEG, permissions denied, and website-to-app photo refresh.
3. Test all three question kinds, required validation and optional blanks. Back/Next retain drafts. A failed final save retains answers; successful save survives reopening.
4. A leader/solo entrant can answer; a regular team member can only view. Incomplete required answers block PPT/link submission; after successful completion, existing submission eligibility rules still apply.
5. Check changed/removed admin questions, no questions, and edits to existing answers. Verify against the deployed testing API; these notes do not mean the mobile UI has already been implemented.
