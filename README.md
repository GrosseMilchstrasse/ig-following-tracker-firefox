# Instagram Following Tracker (Firefox)

A Firefox WebExtension that tracks which profiles an Instagram account starts following or unfollows over time.

The extension saves snapshots of a user's following list on different days and compares the two most recent snapshots, showing newly followed and unfollowed accounts side by side.

## Features

- Track any public Instagram account (or a private account you already follow)
- Compare the two most recent snapshots to see **Started Following** and **Unfollowed** profiles
- Highlight accounts that were disabled or reactivated between loads
- Optional **Auto-update** per account: refresh on a new day when you open Instagram, with a clickable notification when changes are found
- Optional **History** per account (off by default): keep and browse past changes for 1–4 weeks below the Unfollowed list
- Light / dark theme with automatic detection and manual toggle
- All strings in English (`_locales/en/messages.json`)

## Requirements

- Firefox 140 or newer on desktop / Firefox for Android 142 or newer (Manifest V3, built-in data collection consent)
- An active Instagram login in the same Firefox profile

## Installation

### From a release (recommended)

1. Download the signed `.xpi` from the repository's Releases page.
2. Open the file in Firefox and confirm **Add** when prompted.

### Load temporarily for development

1. Clone or download this repository.
2. Open `about:debugging#/runtime/this-firefox` in Firefox.
3. Click **Load Temporary Add-on...** and select `manifest.json` in this folder.
4. The add-on stays loaded until Firefox is closed.

## Usage

1. Log in to Instagram on `https://www.instagram.com/`.
2. Click the extension icon in the Firefox toolbar while on Instagram (if you are on another page, clicking the icon opens Instagram for you).
3. Enter a username and click **Add** to load the first snapshot of their following list.
4. Load the same account again on a different day to compare snapshots.
5. Use the **Started Following** / **Unfollowed** tabs to view the differences.
6. Toggle **Auto on / Auto off** next to an account to enable daily automatic updates. When changes are detected, a toast appears in the top-right corner; click it to open the tracker for that account.
7. Choose **History: Off / 1 week / 2 weeks / 3 weeks / 4 weeks** next to an account to keep older snapshots. The latest update is always shown in the tabs; older changes appear below the Unfollowed list as collapsible date ranges. Turning history off keeps only the two most recent snapshots.
8. Use the sun/moon button in the header to switch between light and dark mode, and the **About** link for a short in-app guide.
9. Use the refresh icon to re-load an account immediately, or the trash icon to delete its stored data.

Snapshots are saved once per calendar day. Loading the same account again on the same day replaces that day's snapshot.

### Storage and history

Firefox `storage.local` has a default quota of about **10 MB** per extension. This add-on requests `unlimitedStorage`, which removes that fixed cap so storage is limited mainly by available disk space (Firefox stores it in its local storage database). With history enabled, each account keeps at most one snapshot per day for the chosen window (up to 29 snapshots for 4 weeks); a snapshot of 1,000 profiles is roughly 150–250 KB as JSON, so a few large accounts over 4 weeks use a few MB.

## Permissions

| Permission | Why it is needed |
| --- | --- |
| `scripting` | Injects the tracker UI into Instagram pages and runs the auto-update pass |
| `storage` | Saves tracked accounts, following-list snapshots, and theme preferences locally |
| `unlimitedStorage` | Allows storing large following lists for multiple accounts |
| `https://www.instagram.com/*` | Reads the logged-in session's following lists directly from Instagram |

All data stays in your browser's local storage. The extension does not send your data to any third-party server; it only talks to Instagram using your existing logged-in session. The manifest declares `data_collection_permissions.required: ["none"]` accordingly.

## Limitations and troubleshooting

- **Instagram login not detected:** make sure you are signed in on `https://www.instagram.com/` before opening the tracker.
- **Private or restricted accounts:** private accounts can only be loaded if your account follows them. Some accounts hide their following list; Instagram's restrictions cannot be bypassed.
- **Rate limits / blocking:** if Instagram blocks requests (`429`), wait a while and try again. The extension backs off and uses a fallback lookup when needed.
- **Single-page navigation:** Instagram navigates without full page loads. If the UI does not appear after moving to a new section, click the toolbar icon again to re-inject it.
- **Changes need two days:** at least two snapshots from different days are required before differences can be shown.
- **Auto-update did not run:** it is off by default per account — flip the **Auto** switch first. It runs only when you open Instagram on a day that account has not yet been updated; a progress toast in the top-right corner shows it running, followed by a result toast.

## Project structure

```
.
├── _locales/en/messages.json  English UI strings
├── about.html                 In-app About / help page
├── autoUpdate.js              Content script that triggers the daily auto-update
├── background.js              Service worker: injection, tab and message handling
├── contentScript.js           Tracker UI, Instagram API calls, snapshot comparison
├── contentScript.css          Tracker modal styles
├── toast.css                  Notification toast styles
├── manifest.json              Extension manifest (Manifest V3)
├── build.py                   Deterministic XPI packaging script
└── icon*.png                  Extension icons
```

## Building the XPI and source code submission

The shipped files are plain HTML, CSS, and JavaScript with **no build step, no minification, no bundler, and no external dependencies**. The files inside the XPI are byte-for-byte identical to the source files in this repository, so the repository itself (or the provided `-source.zip` archive) is the complete source code for AMO review.

To reproduce the exact `xpi-build/instagram-following-tracker-1.0.0.xpi` from the sources:

- Environment: any OS with Python 3 (standard library only); no Node.js, npm, or third-party tools required.
- Command (run from the repository root): `python3 build.py` (or `python build.py` on Windows).
- Output: `xpi-build/instagram-following-tracker-1.0.0.xpi`, containing the 11 files listed in `build.py` with fixed ZIP timestamps, so repeated builds produce identical bytes.

Optional lint check: `npx web-ext lint --source-dir .` (requires Node.js and network access to fetch `web-ext`; not needed to build the XPI).

## Localization

English is the only supported language. All user-visible strings are defined in `_locales/en/messages.json` and referenced from `manifest.json` (`__MSG_key__`) and `contentScript.js` (`browser.i18n.getMessage("key")`). To add a language, create `_locales/<locale>/messages.json` with the same keys and translated messages.

## Disclaimer

This project is an independent tool and is not affiliated with, endorsed by, or connected to Instagram or Meta. Use it responsibly and in accordance with Instagram's terms of service.
