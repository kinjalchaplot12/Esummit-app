# EAS Update: change the app without a store update

With EAS Update you can send new app code (designs, text, screens, bug fixes) straight to phones that already have the app. No Play Store / App Store review. Users get it in the background and it starts the next time they open the app (or when they come back to it after 10+ minutes away).

## What it can and can't change

| Can change with an update | Needs a new build (store release) |
| :--- | :--- |
| Screens, layout, colours, text, icons | A new native package (anything installed with `npx expo install` that has native code: camera, media library, …) |
| App logic, bug fixes, new screens built from existing packages | Changes in `app.json` (permissions, icon, splash, plugins, app name) |
| Images and fonts bundled in the app | The app `version` in `app.json` |

**Rule:** after a native change, raise `version` in `app.json` (e.g. `1.0.0` → `1.0.1`) and make a new build. Updates only reach builds with the same `version` (`runtimeVersion` policy `appVersion`), so an update can never land on a build it doesn't fit.

Expo Go never receives updates. Only installed builds (`eas build`) do.

## One-time setup (you run these; they need your Expo account)

In the `esummit` folder:

```bash
npx eas-cli login              # sign in to expo.dev (use the E-Cell account)
npx eas-cli init               # creates the project on expo.dev, writes the real projectId into app.json
npx eas-cli update:configure   # adds the update URL to app.json
```

Then make the builds that will receive updates:

```bash
npx eas-cli build --profile preview --platform android      # test APK, uses the testing server
npx eas-cli build --profile production --platform android   # store build, uses the production server
```

Commit the `app.json` changes these commands make.

## Channels

| Build profile | Channel | Server | For |
| :--- | :--- | :--- | :--- |
| `development` | development | testing | dev client builds |
| `preview` | preview | testing (`dev.esummit…`) | the team's test phones |
| `production` | production | production | everyone (store) |

## Publishing an update

Always test on **preview** first, then send the same change to **production**:

```bash
npm run update:preview -- "Fixed the scanner count"
# check it on a preview build
npm run update:production -- "Fixed the scanner count"
```

Use these npm scripts, not plain `eas update`. The scripts always set the right server for the channel and turn mock data off. Plain `eas update` would take the values from your local `.env`, which points at the testing server, and send them to everyone.

## If an update is bad

Publish the previous code again (check out the last good commit and run the same command), or on expo.dev open the project → Updates → the channel and roll back. Phones pick it up the next time they check.

## During the summit (15–17 Jan)

- Publish only tested fixes, and avoid publishing during gate hours: the scanner keeps working, but phones restart into the update when reopened.
- No offline risk: if a phone can't reach the update server, it keeps the version it has.
