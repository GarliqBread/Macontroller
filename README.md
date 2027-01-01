# macontroller

Use a game controller as a keyboard and mouse on macOS.

![macontroller window showing a controller and its mappings](docs/screenshot.png)

- Map buttons to keys, shortcuts, mouse clicks, media keys and macOS actions such as Mission Control.
- Map sticks to the pointer, scrolling, WASD, arrows or any four keys.
- Keep separate profiles for different games and apps.
- Adjust pointer speed, scroll speed and deadzone per profile.
- Runs from the menu bar with no Dock icon, and keeps working with the window closed.

The window has artwork and button names for the Mojhon Rainbow 3, Xbox, DualSense,
DualShock 4 and Switch Pro controllers. Other controllers that macOS recognizes work too,
and are shown as a Rainbow 3 unless you pick another model.

## Install

Download the `.dmg` from [Releases](https://github.com/GarliqBread/Macontroller/releases) and drag
macontroller to Applications. It runs on Apple Silicon and Intel Macs with macOS 11.3 or later.

The app isn't notarized by Apple, so macOS blocks it the first time. Open it once, then click
**Open Anyway** in **System Settings → Privacy & Security**.

## Build requirements

- Xcode Command Line Tools: `xcode-select --install`
- [Rust](https://rustup.rs), which installs the version in `rust-toolchain.toml` for you
- Node.js 24 and Yarn 1

## Build and run

```bash
yarn install
yarn tauri dev
yarn tauri build
```

`yarn tauri build` puts the app in `src-tauri/target/release/bundle`.

## Accessibility permission

macOS only lets an app send key presses and mouse events once you allow it. Click
**Grant Accessibility** in the app, then turn on macontroller in
**System Settings → Privacy & Security → Accessibility**.

macOS may ask for the permission again after an update or rebuild. If mappings stop working, remove
macontroller from that list and add it back.

## Settings

Profiles are saved in
`~/Library/Application Support/com.claudiosilva.macontroller/config.json`. If that file can't be
read, the app renames it to `config.invalid-<timestamp>.json` and starts with the defaults.

## Development

| Path | Purpose |
|---|---|
| `src/` | React interface |
| `src-tauri/src/engine.rs` | Reads the controller and tracks its state |
| `src-tauri/src/output.rs` | Sends keys, clicks, pointer movement and scrolling |
| `src-tauri/src/gc_bridge.m` | Bridge to Apple's GameController framework |
| `src-tauri/src/config.rs` | Profiles and saved settings |

Input comes from GameController, with [gilrs](https://gitlab.com/gilrs-project/gilrs) as a
fallback. Before opening a pull request, run:

```bash
yarn build && yarn test
cd src-tauri && cargo fmt --check && cargo clippy --all-targets -- -D warnings && cargo test
```

To publish a version, update it in `package.json`, `src-tauri/Cargo.toml` and
`src-tauri/tauri.conf.json`, then push a matching tag such as `v0.1.0`. GitHub Actions builds the
`.dmg` and attaches it to a draft release.

## License

[MIT](LICENSE)
