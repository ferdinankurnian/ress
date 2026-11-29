<p align="center">
  <img src="docs/images/ress-icon-rounded.png" alt="Ress icon" width="96" height="96" />
</p>

<h1 align="center">Ress</h1>

<p align="center">A place to actually read RSS feeds</p>

![Ress app thumbnail](docs/images/ress-thumbnail.png)

Ress keeps the sites you follow in one place. Add your feeds, read the latest posts, and save the ones you want to come back to.

## Reading

- Follow RSS and Atom feeds in a newest-first timeline.
- Keep bookmarks in a searchable saved list and read cached feed text offline.
- Choose Web page or Reading mode as the default in **Settings → Reading**.
- Pick a reading text size and use a light, dark, or device theme.
- Share an article or open it in your device's browser.

## Your sources

Add feed URLs individually or import an OPML file from another reader. You can edit source names and icons, drag sources into your preferred order, and swipe to remove them.

OPML export includes feed titles and categories, so you can take your subscriptions elsewhere. It doesn't include bookmarks or reading history. By default, exports are saved to the Download folder.

## The widget

The widget shows latest 10 posts on your home screen with a resizable widget. Each widget can have its own source and unread filters option. Tap a headline to read it in Ress.

Add it through **Settings → Widget → Add widget to home screen**, or your widget picker. Refreshes are scheduled every 30 minutes, though Android's battery restrictions may can delay them.

## Build and run

Ress uses native Android modules (widgets and direct downloads), so use its development build instead of Expo Go.

Install dependencies once:

```sh
bun install
```

For local development, connect your Android device over USB and run:

```sh
bun run android
```

This generates the development Android project, builds and installs the dev app, and starts Metro. After the dev app is installed, start Metro separately with:

```sh
bun run start
```

### Local release APKs

Build a Preview APK or the normal Ress APK locally:

```sh
bun run android:preview:apk
bun run android:production:apk
```

Both commands write `android/app/build/outputs/apk/release/app-release.apk`; save or rename one before building the other if you want to keep both files. The app variants have separate Android IDs, so they can be installed alongside each other.

### EAS builds

Submit Android builds to EAS with:

```sh
bun run eas:development
bun run eas:preview
bun run eas:production
```

The Preview profile creates an internal APK. The production profile is for the normal store build. EAS runs the Android prebuild hook to apply the selected variant to the checked-in native project.

The variants are named **Ress Dev**, **Ress Preview**, and **Ress**, with Android application IDs `dev.iydheko.ress.dev`, `dev.iydheko.ress.preview`, and `dev.iydheko.ress` respectively.

To build and install a release variant directly on a connected device, use `bun run android:preview` or `bun run android:production`.

After modifying the reader extraction script or updating Readability, rebuild its bundle:

```sh
bun scripts/build-reader.ts
```

## Checks

```sh
bun run typecheck
bun test
```
