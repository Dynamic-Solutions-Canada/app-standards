# Tray

How a resident Windows app lives in the notification area: its icon, clicks, menu, flyout, host window, and how it starts and exits. TRAY-13 covers the menu bar on macOS.

These rules apply to the 5 resident WinUI apps (displayswitchr, tray-control-for-wsl, little-launcher, immich-drive, and persistent's desktop app), and counts are out of those 5 unless a rule says otherwise. repilot is deliberately not resident (its key press is handled by a separate short-lived process), so it has no tray icon and only TRAY-9 applies to it. Android's nearest equivalent, the foreground-service notification, is not covered here.

The mechanics are provided by winui-app-kit and documented in [its README](https://github.com/Dynamic-Solutions-Canada/winui-app-kit) (local copy: `tray-control-for-wsl/external/winui-app-kit/README.md`). This file says what every app must do with them; it does not describe the kit's API. Which apps must be on the kit is KIT-2 in [shared-kits.md](shared-kits.md).

## Overview

| Concern | Kit type | Rule |
| --- | --- | --- |
| Icon, GUID, Explorer-restart recovery, click events | `TrayIcon` | TRAY-1 to TRAY-4 |
| Right-click menu | `TrayMenu` | TRAY-5 |
| Flyout window | `FlyoutController` | TRAY-6 |
| Host window, exit | `AppBootstrap`, `HostWindow` | TRAY-7, TRAY-8 |
| One running copy | `SingleInstance` | TRAY-9 |
| Start with Windows | `StartupRegistration`, `StartupStatus` | TRAY-10 |

## Rules

### TRAY-1: Use the kit's tray types

- **Status:** Existing (2 of 5: displayswitchr, tray-control-for-wsl; the other three call `Shell_NotifyIcon` directly)
- **Applies to:** Windows
- **Reference:** `tray-control-for-wsl/WslMonitor/MainWindow.xaml.cs`; displayswitchr commit `af41968` for migrating an existing app
- **Why:** Three menu implementations and three icon implementations are in use for the same behaviour, and the hand-written ones are the ones missing a GUID, dark-mode menus and light-taskbar support.

A resident app creates its icon with the kit's `TrayIcon` and its menu with `TrayMenu`. It does not call `Shell_NotifyIcon` itself and does not add a tray library (H.NotifyIcon is being removed). little-launcher is the one exception until the kit supports several icons per host window, because it shows one icon per launcher. An app that needs behaviour the kit lacks adds a general option to the kit (KIT-8).

### TRAY-2: Icon source and states

- **Status:** Decided (D-071). Existing (3 of 5 draw the icon in code and follow the taskbar's light or dark colour: displayswitchr, tray-control-for-wsl, little-launcher; 2 of 5 load `.ico` variants: immich-drive, persistent)
- **Applies to:** Windows
- **Reference:** `tray-control-for-wsl/WslMonitor/Classes/TrayIconRenderer.cs`
- **Why:** A dark glyph on a dark taskbar, or a 32 px frame scaled down, is the most visible quality difference between the apps.

Either source is allowed (D-071):

- **Drawn in code** at the exact tray pixel size for the current scaling (sharpest; the shared rasteriser is a kit candidate, KIT-9), or
- **`.ico` files** with one variant per state, where brand artwork matters more.

Either way the icon must be legible on both light and dark taskbars and switch when the taskbar colour changes. If the app has a state the user cares about (active or paused, running, offline), the icon shows it with a small, consistent change such as a dot or a muted variant, and the tooltip is the app name followed by the current state (3 of 5; persistent shows the name only). The form is `<App> – <state>` (D-071), with a spaced en dash, as displayswitchr and tray-control-for-wsl write it. Tray artwork comes from the same master as the app icon; see [assets.md](assets.md).

### TRAY-3: Stable GUID, and the icon always comes back

- **Status:** Decided (D-071) for the GUID (3 of 5: displayswitchr, tray-control-for-wsl, little-launcher). Existing (5 of 5) for re-adding after Explorer restarts
- **Applies to:** Windows
- **Reference:** winui-app-kit `Tray/TrayIcon.cs`
- **Why:** Windows remembers the user's "show this icon" choice by GUID. Without one, the choice is lost whenever the executable path changes, which for a packaged app is every update.

- Each app has one fixed tray GUID, generated once and never changed. It is a permanent identifier: it survives a move to the kit unchanged (as displayswitchr's did) and is recorded in the identifier registry (BRAND-10 in [branding.md](branding.md)). little-launcher uses one stable GUID per launcher.
- The icon is re-added when Explorer restarts.
- If the icon cannot be added, the app logs a warning and opens its main surface, so it is never running with no visible way in (persistent does this today).

### TRAY-4: Clicks

- **Status:** Existing (5 of 5) for left click. Decided (D-071) for double click (3 of 5 open the flyout: displayswitchr, tray-control-for-wsl, persistent)
- **Applies to:** Windows
- **Reference:** `tray-control-for-wsl/WslMonitor/MainWindow.xaml.cs`
- **Why:** Users click tray icons without reading; the same gesture must do the same thing in every app.

| Gesture | Action |
| --- | --- |
| Left click | Toggle the flyout (open it, or close it if it is open) |
| Double click | The same as a single click (D-071). It does not open Settings and is not left unhandled |
| Right click | Open the menu (TRAY-5) |

### TRAY-5: Menu items and order

- **Status:** Decided (D-071). Existing (little-launcher and immich-drive now match the order, rechecked 2026-11-25; recount pending)
- **Applies to:** Windows
- **Reference:** `tray-control-for-wsl/WslMonitor/MainWindow.xaml.cs`
- **Why:** The bottom of the menu is muscle memory. Settings and Exit must be where the user's hand already goes.

The order, top to bottom:

1. **App actions:** whatever the app does from the tray (an "Open <App>" item, a status line, per-item choices, pause or resume). Separators may group them.
2. **Settings:** labelled "Settings", not "App Settings". It opens the settings window on its Settings page.
3. **Open logs folder:** the same action as on the About page (LOG-8 in [logging.md](logging.md)).
4. A separator.
5. **Exit:** always last. It is the only way to quit the app (TRAY-8).

Menu text is localized with the rest of the app, uses sentence case, and the menu follows dark mode (the kit's `TrayMenu` does; the hand-built menus in 3 of 5 do not).

### TRAY-6: Flyout

- **Status:** Existing (2 of 5 use the kit's `FlyoutController`: displayswitchr, tray-control-for-wsl; immich-drive has its own equivalent)
- **Applies to:** Windows
- **Reference:** `displayswitchr/HubDisplaySwitch/Windows/SwitcherWindow.xaml.cs` (builds content only; the kit does the rest)
- **Why:** The flyout is the surface users see most. Placement, dismissal and how fast it opens should not differ between apps.

A tray flyout is a window handed to the kit's `FlyoutController`: desktop acrylic, rounded corners, placed by the taskbar, dismissed on focus loss or Esc, and parked off-screen so it reopens instantly. The app's flyout class only builds content. Two flyouts are outside this rule as they stand: persistent's resizable web view and little-launcher's launcher panel, which is its product surface. Confirmation inside a flyout follows UI-6 in [ui.md](ui.md).

### TRAY-7: Hidden host window and exit

- **Status:** Existing (5 of 5) for the host window. Decided (D-074) for how it is hidden and how the app exits (displayswitchr, tray-control-for-wsl and immich-drive use the decided host; little-launcher does not, rechecked 2026-11-25; recount pending)
- **Applies to:** Windows
- **Reference:** `tray-control-for-wsl/WslMonitor/MainWindow.xaml.cs`
- **Why:** The tray icon needs a window that outlives every visible one, and exit must not leave the icon, a connection or a notification registration behind.

- `MainWindow` is a hidden host titled "<App> Host". It owns the tray icon, is styled as a tool window so it never appears in the taskbar or Alt+Tab, and cancels its own close.
- **Host and exit (D-074):** the host is winui-app-kit's `HostWindow`, started by `AppBootstrap.Launch`: a 1x1 window moved off-screen and shown without taking the foreground (kit v2.4.0). Teardown (saving settings, closing a connection, unregistering notifications, removing the tray icon) is added as exit steps; `HostWindow.Exit` runs them, then shuts WinUI down in order, with a 5-second backstop. No app skips teardown to exit faster.
- **Session end:** the host runs the same exit steps when Windows shuts down, restarts, signs out or closes the app for an update (kit v2.4.0). Exit steps must be quick, because they run on the UI thread and Windows waits only a few seconds. An app does not handle `WM_ENDSESSION` itself.
- **Windows the app keeps open:** every window the app creates itself and keeps for its lifetime without activating it (an on-screen popup, for example) is registered with `HostWindow.CloseOnExit`. WinUI cannot finish shutting down while such a window is open, so an unregistered one makes every exit wait for the backstop. The kit registers its own tray flyout and settings windows.
- An app with its own hidden host instead of the kit's (little-launcher, persistent) keeps the same behaviour by hand until it migrates (KIT-2): exit steps, closing every hidden window, then `Application.Exit` with a backstop.

### TRAY-8: Closing a window never exits

- **Status:** Existing (5 of 5)
- **Applies to:** Windows
- **Reference:** any resident app
- **Why:** A resident app that quits when its settings window closes stops doing its job without telling the user.

Closing the settings window or the flyout closes only that window; the host keeps the app running. The only way out is "Exit" in the tray menu. There is no "minimise to tray" or "exit on close" setting, because there is nothing to choose between.

### TRAY-9: One running copy

- **Status:** Existing (6 of 6 WinUI apps use a named mutex, repilot included; 3 of 5 resident apps exit quietly on a silent second launch; 2 of 6 use the kit's `SingleInstance`)
- **Applies to:** Windows
- **Reference:** winui-app-kit `SingleInstance.cs`; `displayswitchr/HubDisplaySwitch/App.xaml.cs` (checks before settings load)
- **Why:** Two copies means two tray icons and two writers to one settings file.

- The app takes a named mutex at startup, before it loads settings, through the kit's `SingleInstance`. The mutex name is fixed for the life of the product and is kept when an app moves to the kit.
- A second launch by the user asks the first copy to show its main surface (settings window or flyout), then exits.
- A second launch with `--silent` (startup, or a restart after an update) exits without showing anything.

### TRAY-10: Start with Windows

- **Status:** Existing (3 of 5 have the full mechanics: displayswitchr, tray-control-for-wsl, little-launcher). Where the state lives is Decided (D-073) (2 of 5 follow it). The label is Decided (D-072)
- **Applies to:** Windows
- **Reference:** winui-app-kit `Startup/StartupRegistration.cs`; `tray-control-for-wsl/WslMonitor/Pages/GeneralPage.xaml.cs`
- **Why:** Windows, the user (in Task Manager or Settings) and group policy can all change startup behind the app's back. A switch that shows a stored copy can disagree with what will actually happen at sign-in.

Mechanics, all provided by the kit's `StartupRegistration`:

- A manifest startup task, enabled by default, launching with `--silent`. The task id is fixed for the life of the product.
- A Run-key fallback with `--silent` when the app runs unpackaged, and removal of stale Run entries when it runs packaged.
- The app never re-enables startup that the user disabled in Windows.
- `RegisterApplicationRestart("--silent")` at startup, so a restart after an update comes back quietly.

State (D-073): the switch shows the live `StartupStatus` read from Windows and is disabled, with the reason, when Windows Settings or a policy decides. Any copy kept in `settings.json` is overwritten with the live state and never competes with it, and "reset settings" leaves the startup task alone (see CONF-4 in [settings-config.md](settings-config.md)).

The switch is labelled "Start with Windows" (D-072) and sits on the Settings page (UI-4 in [ui.md](ui.md)). A non-resident app has no startup switch and no startup setting.

### TRAY-11: Global keyboard shortcuts

- **Status:** Decided (D-135). Existing (2 of 6: chatmixr with its own code; displayswitchr through the kit from 1.3.0). ChatMixr moves to the kit's types at its next kit bump
- **Applies to:** Windows
- **Reference:** winui-app-kit README "Keyboard shortcuts" (`Shortcuts/GlobalShortcuts.cs`, `Shortcuts/Shortcut.cs`, `Xaml/Settings/ShortcutRecorder.xaml`); `displayswitchr/HubDisplaySwitch/Services/SetupShortcuts.cs`
- **Why:** A global shortcut takes its keys from every other app while it is registered, so how apps offer them, choose defaults and show them must be the same everywhere, and each app writing its own registration and recorder drifts.

An app that offers global keyboard shortcuts uses the kit's `GlobalShortcuts`, `Shortcut` and `ShortcutRecorder`, and:

- **Off by default.** One switch on the Settings page turns all of the app's shortcuts on; nothing is registered while it is off. Its caption says what they do and that other apps don't get these keys while it is on.
- **Defaults use three modifiers.** Ctrl+Shift with a key, or Ctrl+Alt+Shift when Ctrl+Shift combinations are common in other apps (Excel uses Ctrl+Shift+digits). Never Ctrl+Alt alone, which is AltGr on many European keyboards, and avoid combinations a widely used app already binds (VS Code's column selection is Ctrl+Alt+Shift+arrows) and Windows' own Win combinations. Check a proposed default against common apps before shipping it.
- **A modifier and a real key, never repeated within the app.** `Shortcut.Problem` enforces it; a default that would repeat a shortcut the user recorded is dropped, not registered twice.
- **Recorded, not typed,** with the kit's recorder: click, press the keys, Esc or clicking away cancels; an arrow restores the default and, where a shortcut is optional on its own, a cross removes it. The app suspends its shortcuts while one is recorded.
- **Saved as `{Modifiers, Key}`** in `settings.json`. Where a default can change (one that follows a list position), save null for "the default" and `{0, 0}` for "removed", so the two stay apart.
- **Taken is said, not hidden.** When another app holds a combination, the Settings page says so beside it, and the log names it.
- **A press acts like the same action from the tray,** including the on-screen popup, and is logged with its own reason.

### TRAY-12: Home Assistant control over the ESPHome API

- **Status:** Decided (D-136). Existing (1 of 6: displayswitchr, with its own copy of the code on port 6053). The shared module is in progress for winui-app-kit 3.2.0; displayswitchr moves to it and to port 6720 in one change, then tray-control-for-wsl and chatmixr adopt it
- **Applies to:** Windows
- **Reference:** `displayswitchr/docs/home-assistant.md` for the user's side; `displayswitchr/HubDisplaySwitch/Services/HomeAssistant/HomeAssistantBridge.cs` for an app's entities and policy, until the kit module is released
- **Why:** Home Assistant's built-in ESPHome integration finds and controls a device with no add-on or broker, but several of our apps can run on one PC, and each must get its own port without colliding with each other or with other tools that copy ESPHome.

An app that lets Home Assistant control it presents the PC as an ESPHome device through the kit's shared module, never its own copy of the protocol, encryption or discovery code. Each app keeps only its own entities and the rules for acting on them.

- **Off by default.** A Settings switch turns it on; nothing listens or is announced while it is off. The card shows the encryption key to copy, a New key action, whether Home Assistant is connected, "Listening on port N", and a warning while a network Home Assistant could use is Public.
- **Encrypted, with a stored key.** Every connection uses ESPHome's Noise encryption. The key and the device id are kept in the protected store (SEC-1), never in `settings.json`, so they survive Reset and are not copied to another PC. The device id never changes, because Home Assistant keys the device on it.
- **Entity names are fixed English** and never translated, because Home Assistant builds each entity's unique id from its name. Entity keys come from something stable (a fixed constant, or a distro's or setup's own id), never a list position.
- **One preferred port per app, from the family's block below.** On first start the app tries its preferred port; if another program has it, the app lets Windows pick a free one. Either way it saves the port it got, reuses it on later starts, and picks and saves a new one only if that port is taken, then announces the change over mDNS. Home Assistant follows a discovered device to its new port by itself; a device added by hand needs the new port typed in, which is why the card shows it. The app never stops with "port in use". It listens with exclusive address use, so no other program can share the port.
- **No app prefers 6053,** ESPHome's own default, or a neighbour such as 6054: other PC tools that copy ESPHome take those.
- **The firewall rule is in the package.** The MSIX manifest's `desktop2:FirewallRules` allows inbound TCP for the app's own executable only, on private and domain networks only, for the family's block and Windows' dynamic range 49152 to 65535 (where a fallback port lands), so Windows never prompts and the port stays closed on Public networks.

| Port | App |
| --- | --- |
| 6720 | displayswitchr |
| 6721 | tray-control-for-wsl |
| 6722 | chatmixr |
| 6723 to 6729 | Unassigned: the next app takes the lowest free one and adds it here in the same change |

The block 6720 to 6729 sits inside 6717 to 6766, which IANA listed as unassigned when it was chosen (2026-12-06). A port here is a preference, not a permanent identifier, so it is not in the BRAND-10 registry: an app that changes it loses nothing, because the saved port and Home Assistant's rediscovery carry installs across.

### TRAY-13: The macOS menu bar

- **Status:** Decided (D-142). Existing (1 of 1: persistent)
- **Applies to:** Apple (macOS menu-bar apps)
- **Reference:** `persistent/apps/electron-desktop/src/platform/macos.ts`
- **Why:** The behaviour should match the family's tray apps, but the words and system mechanics must be the Mac's own, or the app feels like a port.

| Concern | On macOS |
| --- | --- |
| Presence | A menu-bar icon with no Dock icon (`LSUIElement`), even while a window is open |
| Click | Opens or closes the window under the icon, as TRAY-4 |
| Right-click or Control-click | Opens the menu, in the order of TRAY-5. The last item is "Quit", not "Exit". persistent's menu lacks "Open logs folder", which is parity work |
| Closing a window | Never quits (TRAY-8). Quit in the menu and Cmd+Q are the two ways out |
| Standard shortcuts | An application menu exists although it is never shown, because Cmd+C, Cmd+V and Cmd+Q work only through it |
| Starting at sign-in | The system's own login item. It is off until the user turns it on, as App Review requires. The switch shows the state read from macOS, never a stored copy (the D-073 principle) |
| Icon states | The menu bar may also show short text, for example the title of a ringing reminder, when the state matters more than the space |
