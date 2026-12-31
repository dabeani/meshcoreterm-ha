<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="custom_components/mcterm/brand/dark_logo.png">
    <img src="custom_components/mcterm/brand/logo.png" alt="MCTerm">
  </picture>
</p>

# MC-Term for Home Assistant

Shows your MC-Term devices in Home Assistant: contacts, chat, map, sensors and settings. Home Assistant talks directly to the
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

The page looks and works like the web interface of MC-Term: contacts, messages, map and management, with the same rows,
badges and buttons. It shows what Home Assistant has stored, so it opens at once and stays readable while the device is
off. With several devices you choose one at the top left.

**Contacts** with search, type filter and six ways to sort. Home Assistant keeps its own contact list next to the one of the
device: every node the device hears is noted there, also when the list of the device is full. All are in one
list: the badge **HA** at the right marks those only Home Assistant has, all others are on the device.

![Contact list](docs/images/contacts.png)

**Last heard** is the last sign of life of any kind: an advert, a message, an answer, and for repeaters and rooms also a message
they passed on. A repeater or room that was not heard at all for the time set on the device (**Repeater Online**) turns red. If several
of your repeaters fit the short ID in a path, none of them is counted.

A click opens a contact with its key, path, position and distance. From here you write to it, mark it as a favourite, block
or delete it. A contact that is only in Home Assistant must go onto the device before you can exchange messages; the page
asks first and tells you what happens if the list of the device is full.

Contacts can sit in folders: choose **Folder** in a contact, or fill a whole folder in **Mgmt > Contacts > Folders**. The search looks
through all of them, takes several words (name, folder, type, key, `fav`, `online`) and shows the folder of a hit. **Path tools**
trace the way to a contact, ping it or find a new path; these go out over the air. All this needs the current MC-Term firmware.

![One contact](docs/images/contact.png)

**Msgs:** channels, direct messages and rooms. Every name keeps its colour as long as Home Assistant has a message of that
person. **RPL** answers somebody, **Scope** sets the region of a channel. Administrators add channels with **+ Add** (open with
#, or private with a new or a shared key) and delete them again.

Channels can sit in folders and in your own order: tap a folder to open or close it, and arrange them in **Mgmt > Channels >
Folders**. This needs a firmware with folders; until then the section is not shown.

The newest message stands at the bottom. **Mgmt > Messages > Newest Messages** puts it at the top. With the current MC-Term firmware the setting
is stored on the device and also applies there; with an older one it applies in Home Assistant only.

**Several LoRa SFs** (Wio-LR2021 Dev Kit): if the radio listens on more than one spreading factor, a choice in the header of a
channel sets where your messages go out, and the field for the text shows it. A reply uses the SF of the message it answers.
With the 2.4 GHz mesh switched on (**Mgmt > Radio**, a second mesh the board listens to), **2.4 GHz** is one more choice there.
**Mgmt > Radio** adds, changes and removes the SFs, **Mgmt > Advert** sets the one for your adverts. The choice per channel needs
the current MC-Term firmware.

The detail of a received message shows **Frequency offset** (the sender's frequency against that of your device) and
**Receiver gain** (Wio-LR2021 Dev Kit): 13 of 13 is normal, a lower value means a strong signal nearby made the receiver less sensitive.

**Paths and repeats:** behind the name of a message stands its way in short, for example `[3H 2r]`: over 3 hops, 2 repeats
heard. The badges and buttons at the right are those of the device: region, route, **Del**, **RPL**, and **Q1**/**Q2** for
your quick replies. A click on the message opens its details: delivery and route with every repeater of the path, repeats, signal,
**Show Path On Map**, and the raw data. A contact shows its path and the path its last advert took; **Clear Path** forgets the stored path, and the next message looks for a new one.

![Details of a message](docs/images/message.png)

Repeaters send only the first 1 to 3 bytes of their key. If several of your contacts fit, a click asks which one you mean; if
none fits you see the bytes.

![Path of a message on the map](docs/images/path.png)

The light at the top left blinks as on the device: green when it receives, red when it sends.

**Map** with every contact that shares its position. The map pictures come from OpenStreetMap, so your browser needs
internet access for them.

![Map](docs/images/map.png)

**Mgmt** (administrators) has the pages of the device: name, display, sound, alarm, radio, adverts, messages, GPS, time,
contacts, channels and more. Only what your device has is shown. Change what you want on a page, then **Save**.

![Mgmt](docs/images/mgmt.png)

![Radio settings](docs/images/settings.png)

**Mgmt > Sensors:** the values of connected sensors and the battery, each with a curve over 3 hours, 24 hours or 7 days. The
curves come from what Home Assistant recorded, so they start on the day you add the device.

![Sensors](docs/images/sensors.png)

**Mgmt > Home Assistant** holds the settings of Home Assistant itself: size and rules of its contact list, messages to keep,
what goes into the activity log and who may use the page.

![Settings of Home Assistant](docs/images/homeassistant.png)

**Mgmt > Home Assistant > Alarm** turns a message into an alarm of Home Assistant, see [Alarms](#alarms).

**On the phone** the page adapts to the small screen:

<img src="docs/images/phone.png" alt="Direct messages on a phone" width="300">

*All names, messages and positions in the pictures are invented.*

### Who may use the page

At first only administrators see it. **MC-Term > Mgmt > Home Assistant > Who may use this page** opens it for all users, to read only or
to read and write. This is set per device and includes direct messages. Settings of the device stay with administrators.
This choice is for the page only: like every entity, "Message" can be seen by all users of Home Assistant, with the text of the
last message, direct messages included. Disable the entity if you do not want that.

### On your own dashboard

The page is in the side bar, not in the list of dashboards. To have it on a dashboard: open the dashboard, **Edit > Add
card**, search for **MC-Term**. Device, first view (contacts, messages, map, Mgmt, sensors) and height can be chosen. Users see the
content only if the page is open for them, see above. In YAML:

```yaml
type: custom:mcterm-card
view: msgs
height: 600
```

### Automations

The easy way: **Settings > Automations > Create automation > Add trigger > Device**, choose your MC-Term device and what
should start the automation:

| Trigger | Starts when |
|---|---|
| Message in a channel, Direct message received, Post in a room | a message arrives; you can limit it to a channel, room, sender or a part of the text |
| Message that mentions this device | somebody names your device in a channel |
| Alarm | an alarm of the page starts, see [Alarms](#alarms) |
| New node heard, Contact added, Contact removed | the list of nodes changes |
| Repeater or room is online again, is offline | it was heard again, or not for the time set under **Repeater Online** |
| Own direct message delivered, not delivered | your message arrived, or did not |
| Own channel message passed on by a repeater | a repeater repeated your message |

Sensors, battery and settings are normal entities: use them with the triggers **State** and **Numeric state**, for example
"battery below 20 %".

For automations in YAML every new message fires the event `mcterm_message`. Send with the action `mcterm.send_message` or with
the notify entity of a channel. This example answers "ping" in the channel #test:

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

### Activity log

By default a device writes only its messages into the activity log of Home Assistant: direct, room and channel messages. Short
dropouts of up to two minutes and a restart of Home Assistant leave no entries for every single entity any more; the entity for
the connection still shows them.

Choose what you want to see under **Mgmt > Home Assistant** (or **Settings > Devices & services > MC-Term > Configure**), for each device:
direct messages, room messages, channel messages, mesh news (nodes, repeaters, delivery), every GPS change, every dropout.
Automations with the triggers above and the MC-Term page get everything, whatever you choose here.

### Alarms

An alarm starts something in Home Assistant when a certain message arrives, like a pager. Set it up under **Mgmt > Home
Assistant > Alarm**. The page has the same triggers as **Mgmt > Alarm** of the device: one for direct messages and one for
channels, each with phrase, match and senders. It works with every device, also with one that has no speaker, and while the
device itself stays silent.

![Alarms](docs/images/alarm.png)

While it runs, the entity **Alarm** of the device is on and the page shows a red line with **Stop**. It ends after the **Alarm
Seconds** (0 = no alarm), with **Stop** or with the button entity **Stop alarm**. Every alarm also fires the event `mcterm_alarm`:

```yaml
automation:
  - alias: Pager
    triggers:
      - trigger: event
        event_type: mcterm_alarm
        event_data:
          trigger: channel  # or dm
    actions:
      - action: light.turn_on
        target:
          entity_id: light.hall
        data:
          flash: long
      - action: notify.notify
        data:
          message: "{{ trigger.event.data.sender }}: {{ trigger.event.data.text }}"
```

The event also has `board`, `channel`, `extra` (the text after the phrase with "Starts with", otherwise the whole message)
and `delay`: messages that arrived while Home Assistant was off are reported when it is back, `delay` says how many
seconds late.

In a channel everybody can use any name. For something important, like opening a door, use direct messages and tick the allowed
senders: those are checked by their key. The page **Mgmt > Alarm** is something else, it lets the device itself ring.

Everything you send goes out over the air: keep automations short and rare, the duty cycle of your region applies.

## What Home Assistant may do

Choose it on the device under **Mgmt > UI > HA Access**:

| HA Access | See values and messages | Send messages, mark read | Change settings, contacts and channels, send an advert, restart |
|---|---|---|---|
| Read | yes | no | no |
| Chat | yes | yes | no |
| Full (default) | yes | yes | yes |

These stay on the device and in its own WebUI, on purpose: passwords, PINs and keys (Home Assistant neither stores nor shows
them), WiFi networks, broker logins, files, pictures and voice messages, the backup slots on the SD card, installing a firmware
by hand, and logging in to rooms and repeaters.

**Mgmt > Backup** exports and imports the password-protected backup file of the device (parts of your choice, among them the
identity). It is there for administrators with HA Access = Full, when the firmware on the device offers it to Home Assistant. An
import replaces data on the device and restarts it.

Home Assistant only offers what the firmware on the device supports. Functions of a newer firmware, such as folders for
contacts and channels or sounds per channel, appear by themselves after the device is updated.

## Good to know

- **Device off:** everything stays readable, with a note at the top. Sending and changing wait until it is back; nothing is
  queued.
- Home Assistant keeps the last 1000 messages per device (50 to 5000). The oldest go first. Messages that arrived while it
  was off are fetched when it reconnects, as far as the device still has them.
- Its contact list holds 2000 nodes per device (100 to 20000). You choose the types, the largest distance in hops and how long
  a silent node stays.
- Removing the device in Home Assistant deletes its messages and contacts there.
- It uses one connection of the WebUI. A board without extra memory (Cardputer-Adv, Heltec V3) has no room for both: while its
  WebUI is open in a browser, Home Assistant shows the device as not connected; it reconnects by itself about a minute later.
- A device serves one Home Assistant at a time. A second one is told "Another Home Assistant is connected" and gets in when the
  first one has disconnected (firmware from v0.9.18).
- The PIN and the messages travel unencrypted in your network, as with the WebUI. Use it only in a network you trust.
- **Not found or not connected?** Look at **Mgmt > UI > HA Status** on the device: "No WiFi", "WebUI is off",
  "Waiting", "Paused (WebUI open)" or "Connected" with the address of Home Assistant.

## Problems and ideas

Please open an [issue](https://github.com/dabeani/meshcoreterm-ha/issues). Problems with the device itself belong to
[MC-Term](https://github.com/dabeani/meshcoreterm/issues). Never post your PIN.

## License

[MIT](LICENSE). The map uses [Leaflet](https://leafletjs.com) (BSD 2-Clause, license in
`custom_components/mcterm/www/leaflet-LICENSE.txt`) and map data by OpenStreetMap contributors.
