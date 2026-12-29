# Insole Heaters

A web page for controlling a pair of DIY Bluetooth heated-insole packs: set the heat on both packs at once, and see each pack's battery and charging state.

**Open it:** https://mikemarmar.github.io/insole-heater-web/ · [demo with pretend packs](https://mikemarmar.github.io/insole-heater-web/?demo)

## Where it works

- **iPhone:** in the free **Bluefy** browser from the App Store. Safari can't use Bluetooth devices.
- **Android, Mac, Windows:** in Chrome or Edge.
- **Without signal:** open the page while you still have it. A service worker caches the page for offline use. This has worked in desktop Chrome; in Bluefy it hasn't been tested yet.

## Using it

1. Press a pack's button to wake it.
2. Tap **Connect a pack** and pick it from the list. Do the same for the second pack.
3. In ⚙︎ Settings, mark each pack **Left** or **Right**. This renames the pack, so it's remembered on the pack itself.
4. Set the heat with **High / Medium / Low / Off**. The highlighted button is the level the packs have confirmed. A dashed outline means the change is still being sent.

The controls are big, so they work with gloves and a wet screen. There are no sliders or swipes, and the screen follows the phone's light or dark setting.

## Things to know

- **No pairing:** anyone nearby with this page could change the heat. Firmware updates are different: they need a press of the pack's own button, or USB power.
- **One connection at a time:** close other apps that are connected to a pack before using this page.
- **Firmware updates:** this page can't send firmware.
  1. Tap **Prepare firmware update** in Settings and press the pack's button.
  2. Then, within 2 minutes, use Nordic's free **nRF Connect** app to send `firmware/insole-heater-<version>.zip`.

## Development

There's no build step: `index.html` and `protocol.js` are the whole app.

- **Run it locally:** run `python3 -m http.server`, then open http://localhost:8000/?demo.
- **Tests:** run `node --test tests/*.test.mjs`. They check the byte layouts against the same records the firmware and the iOS app test.
- **The protocol:**
  - Custom service `42980001-6475-45ed-87d0-2ae71e64053a`.
  - Characteristics `…0002` level (1 byte, 0–10), `…0003` status (13 bytes, notify), `…0004` settings (8 bytes), `…0005` name and `…0006` command.
  - See `protocol.js` for the byte layouts.
