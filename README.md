<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="custom_components/mcterm/brand/dark_logo.png">
    <img src="custom_components/mcterm/brand/logo.png" alt="MCTerm">
  </picture>
</p>

# MC-Term for Home Assistant

Shows your MC-Term devices in Home Assistant: values, chat, map and settings. Home Assistant talks directly to the
device in your network, no cloud and no MQTT broker needed.

<p align="center">
  <a href="https://buymeacoffee.com/bmks"><img src="https://img.shields.io/badge/Buy%20me%20a%20coffee-Support%20MC%20Term-FFDD00?style=for-the-badge&logo=buymeacoffee&logoColor=black" alt="Buy me a coffee"></a>
</p>

![Chat with a channel](docs/images/chat.png)

## What you need

- [MC-Term](https://github.com/dabeani/meshcoreterm) v0.9.17 or later on the device, connected to WiFi.
- On the device: **Mgmt > WiFi > WebUI** Enabled and **Mgmt > UI > Home Assistant** Enabled (the default).
- The PIN you use for the WebUI.
- Home Assistant 2026.12 or later.

## Install

### With HACS (recommended)

[![Open this repository in HACS](https://my.home-assistant.io/badges/hacs_repository.svg)](https://my.home-assistant.io/redirect/hacs_repository/?owner=dabeani&repository=meshcoreterm-ha&category=integration)

1. Click the button above. Or by hand: **HACS > three dots at the top right > Custom repositories**, enter
   `https://github.com/dabeani/meshcoreterm-ha`, type **Integration**, **Add**.
2. Open **MC-Term** in HACS and choose **Download**.
3. Restart Home Assistant.

HACS then shows new versions like every other update.

### Without HACS

Copy the folder `custom_components/mcterm` into the `custom_components` folder of your Home Assistant configuration (create
that folder if it does not exist) and restart Home Assistant.

### Add your device

Open **Settings > Devices & services**. Your device appears under **Discovered**: choose **Add** and enter the PIN of its
WebUI.

![The device is found by itself](docs/images/discovered.png)

A device that does not appear, for example because it is in another network: **Add integration > MC-Term**, then enter its
address and PIN.

## What you get

### A page for every device

Connection, battery, unread messages, contacts, channels, duty cycle, GPS, radio settings and position, plus the values of
connected sensors. Buttons send an advert or mark everything as read. Only what your board has is shown.

![Device page](docs/images/device.png)

### MC-Term in the side bar

Chat, contacts, map, sensors, settings and the device's own WebUI on one page. With several devices you choose one at the top.

**Chat:** every name has its own colour, also where it is mentioned. Home Assistant remembers the colour as long as it keeps
one of that person's messages. A click on a picture with initials starts a reply.

**Contacts** with search and filter by type:

![Contact list](docs/images/contacts.png)

**Map** with every contact that shares its position. The map pictures come from OpenStreetMap, so your browser needs
internet access for them.

![Map](docs/images/map.png)

**Sensors:** the values of the sensors connected to the device and its battery, each with a curve over 3 hours, 24 hours or
7 days. The curves come from what Home Assistant recorded, so they start on the day you add the device.

![Sensors](docs/images/sensors.png)

**Channels and regions:** administrators add a channel with the **+** in the chat (open with #, or private with a new or a
shared key), choose its region and delete it again. The list of regions is in the settings. Keys of channels are never read
back from the device.

**Settings** for everyday use: display, sounds, GPS, adverts and message handling.

![Settings](docs/images/settings.png)

**WebUI:** the web interface of the device itself, complete with every page and setting. Home Assistant hands it on, so it
also works from outside your home network. Only administrators see it. With HA Access = Full you are logged in at once,
otherwise it asks for the PIN. It counts as a browser: small devices without extra memory pause the rest of the MC-Term
page while it is open.

![WebUI of the device](docs/images/webui.png)

**On the phone** the page adapts to the small screen:

<img src="docs/images/phone.png" alt="Direct messages on a phone" width="300">

*All names, messages and positions in the pictures are invented.*

### Who may use the page

At first only administrators see it. **MC-Term > Settings > Who may use this page** opens it for all users, to read only or
to read and write. This is set per device and includes direct messages. Settings of the device stay with administrators.

### On your own dashboard

The page is in the side bar, not in the list of dashboards. To have it on a dashboard: open the dashboard, **Edit > Add
card**, search for **MC-Term**. Device, first view (chat, contacts, map, sensors, settings, WebUI) and height can be chosen. Users see the
content only if the page is open for them, see above. In YAML:

```yaml
type: custom:mcterm-card
view: chat
height: 600
```

### Automations

Every new message fires the event `mcterm_message` and updates the "Message" entity. Send with the action
`mcterm.send_message` or with the notify entity of a channel. This example answers "ping" in the channel #test:

```yaml
automation:
  - alias: Answer a ping
    triggers:
      - trigger: event
        event_type: mcterm_message
        event_data:
          title: "#test"
          text: ping
    actions:
      - action: mcterm.send_message
        data:
          device_id: YOUR_DEVICE_ID
          channel: "#test"
          message: pong
```

Everything you send goes out over the air: keep automations short and rare, the duty cycle of your region applies.

## What Home Assistant may do

Choose it on the device under **Mgmt > UI > HA Access**:

| HA Access | See values and messages | Send messages, mark read | Change settings, channels and regions, send an advert |
|---|---|---|---|
| Read | yes | no | no |
| Chat | yes | yes | no |
| Full (default) | yes | yes | yes |

Radio settings, device name, passwords, keys, WiFi, backups and firmware updates are only in the WebUI, also when you open it
in Home Assistant.

## Good to know

- Home Assistant keeps the last 1000 messages per device; change it from 50 to 5000 under **MC-Term > Settings > Messages to
  keep**. The oldest go first. Messages that arrived while it was off are fetched when it reconnects, as far as the device still has them. Removing the device in Home Assistant deletes this history.
- It uses one connection of the WebUI. A board without extra memory (Cardputer-Adv, Heltec V3) has no room for both: while its
  WebUI is open in a browser, Home Assistant shows the device as not connected; it reconnects by itself about a minute later.
- The PIN and the messages travel unencrypted in your network, as with the WebUI. Use it only in a network you trust.
- **Not found or not connected?** Look at **Mgmt > UI > HA Status** on the device: "No WiFi", "WebUI is off",
  "Waiting", "Paused (WebUI open)" or "Connected" with the address of Home Assistant.

## Problems and ideas

Please open an [issue](https://github.com/dabeani/meshcoreterm-ha/issues). Problems with the device itself belong to
[MC-Term](https://github.com/dabeani/meshcoreterm/issues). Never post your PIN.

## License

[MIT](LICENSE). The map uses [Leaflet](https://leafletjs.com) (BSD 2-Clause, license in
`custom_components/mcterm/www/leaflet-LICENSE.txt`) and map data by OpenStreetMap contributors.
