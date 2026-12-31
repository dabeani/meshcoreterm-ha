"""The Mgmt pages: every setting of the device that Home Assistant shows and may change. One table for the page, for
the check of a new value and for what is kept of the settings a device sends (passwords, PINs and keys are not in it).

No Home Assistant imports here.
"""

from __future__ import annotations

import math
from typing import Any

Row = dict[str, Any]


def head(text: str, needs: str = "") -> Row:
    """Section title."""
    return {"t": "head", "l": text, "n": needs}


def hint(text: str, needs: str = "") -> Row:
    """Explanation."""
    return {"t": "hint", "l": text, "n": needs}


def info(label: str, value: str, needs: str = "") -> Row:
    """A value to read: "status.x", "node.x" or "ui.x"."""
    return {"t": "info", "l": label, "v": value, "n": needs}


def note(label: str, text: str, needs: str = "") -> Row:
    """Explanation with a title."""
    return {"t": "note", "l": label, "x": text, "n": needs}


def warn(text: str, needs: str) -> Row:
    """Something that needs attention."""
    return {"t": "warn", "l": text, "n": needs}


def link(label: str, text: str, url: str) -> Row:
    """A web page."""
    return {"t": "link", "l": label, "x": text, "h": url, "n": ""}


def act(label: str, *buttons: list[Any], needs: str = "") -> Row:
    """Buttons: [text, action, value, style, question]."""
    return {"t": "act", "l": label, "b": list(buttons), "n": needs}


def _row(kind: str, path: str, label: str, needs: str, unit: str, **more: Any) -> Row:
    group, key = path.split(".")
    return {"t": kind, "g": group, "k": key, "l": label, "n": needs, "u": unit, **more}


def sw(path: str, label: str, needs: str = "", unit: str = "") -> Row:
    """Enabled / Disabled."""
    return _row("sel", path, label, needs, unit, o=[[0, "Disabled"], [1, "Enabled"]])


def play(path: str, label: str, needs: str = "") -> Row:
    """The switch of a sound with a Play button beside it."""
    return {**sw(path, label, needs), "play": path.rpartition("_")[2]}


def sel(path: str, label: str, options: list[list[Any]], needs: str = "", unit: str = "") -> Row:
    """One of a list."""
    return _row("sel", path, label, needs, unit, o=options)


def num(path: str, label: str, low: float, high: float, step: float = 1, unit: str = "", needs: str = "") -> Row:
    """A number."""
    return _row("num", path, label, needs, unit, lo=low, hi=high, st=step)


def pct(path: str, label: str, needs: str = "", low: int = 0) -> Row:
    """A slider in percent."""
    return _row("pct", path, label, needs, "%", lo=low, hi=100, st=1)


def text(path: str, label: str, size: int = 63, needs: str = "", unit: str = "", kind: str = "text", place: str = "") -> Row:
    """Text. kind: text, area, time (HH:MM), hops, or a list the page fills (presets, channel, chan24, person, people, names, chans)."""
    return _row(kind, path, label, needs, unit, max=size, p=place)


TRACK = "node.gps_available"
MATCH = [[0, "Starts with"], [1, "Contains"], [2, "Ends with"], [3, "Exact"], [4, "Whole word"]]
BLINK = [[200, "200ms"], [500, "500ms"], [1000, "1s"], [2000, "2s"], [3000, "3s"], [4000, "4s"], [5000, "5s"]]
CLOCK = [[0, "Disabled"], [1, "NTP"], [2, "GPS"], [3, "Message"]]
TELE = [[0, "Disabled"], [1, "On request"], [2, "Broadcast"]]
LEVEL = [[1, "High"], [0, "Low"]]
SCREEN = "ui.scr_w"
NEW = "?ui.ct_folder_view"  # firmware that lets Home Assistant use contact folders, path tools and the online update
LOCATION = [[0, "Disabled"], [1, "GPS"], [2, "Manual"]]


def _triggers(group: str) -> list[Row]:
    """What starts an alarm: the same rows for the device (ui) and for Home Assistant (ha)."""
    p = f"{group}.alarm_"
    return [
        head("DM Trigger"),
        sw(p + "dm_enabled", "Trigger: DM"),
        text(p + "dm_phrase", "DM Phrase", 23, place="trigger text, case-insensitive"),
        sel(p + "dm_match", "DM Match", MATCH),
        sel(p + "dm_any", "DM Senders", [[1, "Any sender"], [0, "Specific senders"]]),
        text(p + "dm_senders", "Senders", 600, p + "dm_any=0", kind="people"),
        hint("At most 8 entries", p + "dm_any=0"),
        head("Channel Trigger"),
        sw(p + "ch_enabled", "Trigger: Channel"),
        text(p + "ch_phrase", "Ch Phrase", 23, place="trigger text, case-insensitive"),
        sel(p + "ch_match", "Ch Match", MATCH),
        sel(p + "ch_all", "Channels", [[1, "All channels"], [0, "Specific channels"]]),
        text(p + "ch_mask", "Which channels", 20, p + "ch_all=0", kind="chans"),
        sel(p + "ch_sender_any", "Ch Senders", [[1, "Any sender"], [0, "Specific senders"]]),
        text(p + "ch_senders", "Senders", 400, p + "ch_sender_any=0", kind="names"),
        hint("At most 8 entries", p + "ch_sender_any=0"),
    ]


def _tracking(needs: str) -> list[Row]:
    return [
        hint("Sends your position again each time you have moved the set distance.", needs),
        sw("node.tracking_enabled", "Position Tracking", needs),
        sel("node.tracking_mode", "Tracking sends", [[0, "Flood"], [1, "0-Hop"], [2, "Discover"]], needs),
        num("node.tracking_distance_m", "Send tracking every", 1, 999, unit="m", needs=needs),
        sel("node.tracking_discover_min", "Discover at most every", [[1, "1 min"], [2, "2 min"], [5, "5 min"]], needs),
        warn("Tracking is enabled but Advert Location is not GPS — no location will be sent.", f"{needs} node.tracking_enabled !node.advert_loc_policy=1 !node.tracking_mode=2".strip()),
    ]


# Page: id, title, subtitle, group, needs, rows
PAGES: list[dict[str, Any]] = [
    {"id": "global", "title": "Global", "sub": "Identities catalog, retention, role, pin", "group": "Device", "n": "", "rows": [
        text("node.node_name", "Name", 31),
        head("MCTerm Firmware"),
        info("Firmware", "status.firmwareMod"), info("MeshCore", "status.firmware"), info("Build Date", "status.buildDate"),
        info("Build", "status.fwGit"), info("Built", "status.fwBuilt"), info("FW Hash", "status.fwHash"),
        info("Image", "status.fwImage"), info("Target", "status.target"),
        head("Status"),
        info("IP", "status.ip"), info("Transport", "status.transport"), info("WiFi chip link", "ui.c6_link", "ui.c6_link"), info("Contacts", "status.contactCount"),
        info("Channels", "status.channelCount"), info("Messages", "status.msgCount"), info("DM Threads", "status.dmThreadCount"),
        head("Identity"),
        info("Device ID", "status.device_id"), info("Public Key", "status.pubKey"),
        info("SD card", "status.sd_card", "status.sd_card"), info("Primary Disk", "status.disk"), info("Storage", "status.storage"),
        info("Settings Memory", "status.settings_memory", "status.settings_memory"),
        hint("Private key, identities, Primary Disk and Format SD: on the device or in its own WebUI."),
        head("Actions"),
        act("System", ["Reboot", "reboot", "", "r", "Reboot now?"],
            ["Shutdown", "shutdown", "", "r", "Save everything and power off? Wake it with the reset button or the power switch."]),
    ]},
    {"id": "ui", "title": "UI", "sub": "Brightness, timeout, zoom", "group": "Device", "n": "", "rows": [
        pct("ui.brightness", "Brightness", SCREEN),
        hint("0 % = backlight off; only the WebUI can set 0 %, the device slider stops at 1 %.", SCREEN),
        sel("ui.screen_timeout_s", "Disp. Timeout", [[0, "Disabled"], [15, "15s"], [30, "30s"], [60, "1m"], [120, "2m"], [300, "5m"]], SCREEN),
        sel("ui.ui_screen_saver", "Screen Saver", [[0, "Disabled (dark)"], [1, "Clock (dimmed)"], [2, "Lock screen (dimmed)"]], SCREEN),
        sel("ui.ui_light_mode", "Color Scheme", [[0, "Dark"], [1, "Light (sunlight)"]], SCREEN),
        sel("ui.ui_zoom_pct", "UI Zoom", [[100, "100%"], [133, "133%"], [167, "167%"], [200, "200%"]], "ui.ui_zoom_available"),
        sel("ui.ui_rotation", "Rotation (deg)", [[0, "0°"], [2, "180°"]], "ui.ui_rotation_available ui.ui_rotation_step=2"),
        sel("ui.ui_rotation", "Rotation (deg)", [[0, "0°"], [1, "90°"], [2, "180°"], [3, "270°"]], "ui.ui_rotation_available !ui.ui_rotation_step=2"),
        sw("ui.ui_quick_help", "Quick Help"),
        sw("ui.ui_key_focus", "Key Focus", "ui.ui_key_focus_available"),
        sw("ui.ui_batt_pct", "Battery %", SCREEN),
        num("ui.batt_full_mv", "Battery 100%", 3500, 4500, 10, "mV"),
        num("node.adc_multiplier", "Battery Factor", 0, 10, 0.001, needs="node.adc_multiplier"),
        sw("ui.ui_haptic", "Vibration", "ui.ui_haptic_available"),
        sel("ui.kb_layout", "KB Language", [[0, "EN"], [1, "BG phonetic"], [2, "DE QWERTZ"]], SCREEN),
        num("ui.webui_zoom_pct", "WebUI Zoom", 100, 200, 5, "%"),
        sw("ui.usb_companion", "USB Companion"),
        note("USB Companion", "On: the MeshCore app or meshcore-cli connects over the USB cable; the USB port then carries no debug log or CLI. Applies immediately.", "?ui.usb_companion"),
        head("Home Assistant"),
        info("HA Access", "ui.ha_access_text"), info("HA Status", "status.ha_state", "status.ha_state"),
        hint("Change it on the device: Mgmt > UI > HA Access."),
    ]},
    {"id": "light", "title": "Light", "sub": "Keyboard and display blink", "group": "Device", "n": SCREEN, "rows": [
        pct("ui.kb_brightness_pct", "KB Light", "ui.kb_available"),
        sw("ui.kb_blink_on_msg", "KB Blink", "ui.kb_available"),
        sel("ui.kb_blink_on_ms", "KB Blink Time", [[v, f"{v}ms"] for v in (60, 100, 120, 140, 200, 300, 500)], "ui.kb_available"),
        num("ui.kb_timeout_s", "KB Timeout", 0, 3600, unit="s", needs="ui.kb_available"),
        sw("ui.disp_blink_on_msg", "Disp Blink"),
        pct("ui.disp_blink_brightness_pct", "Disp Blink Bright", low=1),
        num("ui.disp_blink_on_ms", "Disp Blink Time", 40, 30000, 10, "ms"),
    ]},
    {"id": "lock", "title": "Lock", "sub": "Autolock timer", "group": "Device", "n": SCREEN, "rows": [
        info("Security Lock", "status.lock"), act("Lock Now", ["Lock device", "lock", "", ""]),
        sw("ui.ui_autolock_enabled", "Autolock"),
        num("ui.ui_autolock_s", "Autolock Timer", 5, 3600, unit="s"),
        sel("ui.ui_lock_bg", "Lock Background", [[0, "None"], [1, "Picture"], [2, "Channel"], [3, "Sensors"]]),
        text("ui.ui_lock_channel", "Lock Channel", 3, "ui.ui_lock_bg=2", kind="channel"),
        text("ui.ui_lock_picture_path", "Picture PNG", 95, "ui.ui_lock_bg=1", place="/MCTerm/lockscreen.png"),
        sel("ui.ui_lock_text_color", "Lock Text Color", [[0, "White"], [1, "Blue"], [2, "Green"], [3, "Yellow"], [4, "Orange"], [5, "Red"]]),
        sw("ui.ui_lock_unread", "Lock Unread"), act("Lock Preview", ["Show on device", "lock_preview", "", ""], needs=NEW),
        hint("The PIN or pattern is set on the device or in its own WebUI."),
    ]},
    {"id": "sound", "title": "Sound", "sub": "Alerts and volume", "group": "Device", "n": "ui.sound_available", "rows": [
        sw("ui.buzzer_enabled", "All Sounds"),
        sw("ui.sound_when_connected", "When Connected"),
        sel("ui.sound_vol", "Volume", [[1, "Low"], [2, "Med"], [3, "High"]]),
        play("ui.sound_boot", "Boot Sound"), play("ui.sound_dm", "New DM"), play("ui.sound_ch", "New Channel"),
        sel("ui.sound_ch_all", "Channels", [[1, "All channels"], [0, "Specific channels"]]),
        text("ui.sound_ch_mask", "Which channels", 20, "ui.sound_ch_all=0", kind="chans"),
        sw("ui.sound_mention", "@Me Mention"),
        text("ui.sound_quiet_start_h", "Quiet Start", 5, kind="time"), text("ui.sound_quiet_end_h", "Quiet End", 5, kind="time"),
        play("ui.sound_ack", "Ack"),
        play("ui.sound_sfx", "Sound Effects", "ui.sfx_available"),
        sw("ui.voice_autoplay", "Voice Autoplay", "ui.voice_available"),
    ]},
    {"id": "camera", "title": "Camera and voice", "sub": "Pictures and voice messages", "group": "Device", "n": "ui.pic_available", "rows": [
        note("What it does", "Takes pictures with the Media HAT camera and records voice messages with its microphone and sends them to one contact. They go over 2.4 GHz: both boards need a dual-band radio (sub-GHz + 2.4 GHz) and must be within 2.4 GHz range. Both go back to their mesh radio settings afterwards."),
        note("BOOT button", "tap = take a picture and send it after a 2 s countdown (tap again to cancel), hold = record a voice message (release sends it), press twice = play the newest unheard voice message", "ui.voice_available"),
        head("Settings"),
        sw("ui.pic_camera", "BOOT button takes pictures"),
        sw("ui.voice_on", "Voice messages", "ui.voice_available"),
        sel("ui.voice_kbps", "Voice quality", [[8, "8 kbit/s (about 15 KB for 15 s)"], [12, "12 kbit/s (about 22 KB)"], [16, "16 kbit/s (about 30 KB)"]], "ui.voice_available"),
        sel("ui.voice_gain", "Microphone gain", [[0, "0 dB"], [6, "6 dB"], [12, "12 dB (speaking close)"], [15, "15 dB"], [18, "18 dB"], [21, "21 dB (default)"], [24, "24 dB"], [27, "27 dB"], [30, "30 dB (far away)"], [33, "33 dB"]], "ui.voice_available"),
        note("Voice length", "at most 15 s per message", "ui.voice_available"),
        text("ui.pic_target", "Send pictures and voice to", 12, kind="person"),
        sel("ui.pic_res", "Picture size", [[0, "160x120"], [1, "320x240"], [2, "640x480"]]),
        sel("ui.pic_quality", "Quality", [[1, "Low"], [2, "Medium"], [3, "High"]]),
        sel("ui.pic_receive", "Receive pictures and voice", [[0, "Off"], [1, "From favourites"]]),
        note("2.4 GHz radio", "power, channel and modulation of the transfer: Mgmt > Radio"),
        sel("ui.pic_range", "Answer distance measurements", [[0, "Off"], [1, "From favourites"]]),
        note("Distance", "Measure distance in a contact's detail asks that board over the mesh; both measure a few seconds on 2.4 GHz. The other board must allow it here.", "?ui.pic_range"),
        hint("The pictures and recordings themselves are on the device: take, send and open them there or in its own WebUI."),
    ]},
    {"id": "alarm", "title": "Alarm", "sub": "Remote alarm triggers and blink", "group": "Device", "n": "ui.alarm_available", "rows": [
        num("ui.alarm_duration_s", "Alarm Seconds", 0, 999),
        sel("ui.alarm_style", "Alarm Sound", [[0, "Wail"], [1, "Police"], [2, "Fire"], [3, "Ambulance"]]),
        *_triggers("ui"),
        head("Display", SCREEN),
        sw("ui.alarm_blink_enabled", "Blink on Alarm", SCREEN),
        sel("ui.alarm_blink_ms", "Blink Interval", BLINK, SCREEN),
        head("Keyboard", "ui.alarm_kb_blink_available"),
        sw("ui.alarm_kb_blink_enabled", "Blink on Alarm", "ui.alarm_kb_blink_available"),
        sel("ui.alarm_kb_blink_ms", "Blink Interval", BLINK, "ui.alarm_kb_blink_available"),
    ]},
    {"id": "radio", "title": "Radio", "sub": "Frequency, SF/BW/CR, power", "group": "Radio", "n": "", "rows": [
        text("node.radio_preset", "Preset", 3, kind="presets"),
        num("node.freq", "Freq", 400, 2500, 0.001, "MHz", "!node.radio_dual_band"), num("node.freq", "Freq", 400, 2500, 0.001, "MHz: 400-960 or 2400-2500", "node.radio_dual_band"),
        num("node.bw", "BW", 7.8, 1000, 0.0001, "kHz", "!node.radio_dual_band"), _row("steps", "node.bw", "BW", "node.radio_dual_band", "kHz", lo=7.8, hi=1000, st=0.0001,
            o=[[31.25, 0], [41.67, 0], [62.5, 0], [83.34, 0], [101.5625, 0], [125, 0], [203.125, 1], [250, 0], [406.25, 1], [500, 0], [812.5, 1], [1000, 1]]),
        num("node.sf", "SF", 5, 12), num("node.cr", "CR", 5, 8), num("node.tx_power_dbm", "Power", -9, 30, unit="dBm"),
        info("Band", "status.band", "node.radio_dual_band"), info("TX Power now", "status.tx_now", "node.radio_dual_band"),
        hint("With other radio values the device no longer hears its network. Check them before you save."),
        num("node.duty_cycle_pct", "Duty Cycle", 10, 100, 0.1, "%"), num("node.rx_delay_base", "RX Delay", 0, 10, 0.01),
        sw("node.rx_boosted_gain", "RX Boost", "node.rx_boost_available"), sw("node.fem_rxgain", "FEM RX Gain", "node.fem_rxgain_available"),
        head("LoRa SFs in use", "ui.msf_available"),
        {"t": "msf", "l": "", "n": "ui.msf_available"},  # one card per SF; the page draws them from the hidden rows below
        *[{**row, "hide": 1} for i in (1, 2, 3) for row in (
            sw(f"ui.msf_on{i}", f"Extra SF {i}", "ui.msf_available"),
            num(f"ui.msf_sf{i}", f"SF {i}", 5, 12, needs="ui.msf_available"), num(f"ui.msf_cr{i}", f"CR {i}", 5, 8, needs="ui.msf_available"))],
        head("2.4 GHz mesh", "?ui.msf_b2_on"),
        sw("ui.msf_b2_on", "Listen on 2.4 GHz too", "?ui.msf_b2_on"), {"t": "band2", "l": "Status", "n": "?ui.msf_b2_on"},
        text("ui.msf_b2_ch", "Frequency", 12, "?ui.msf_b2_on", kind="chan24"),
        sel("ui.msf_b2_sf", "SF", [[v, f"SF{v}"] for v in range(5, 13)], "?ui.msf_b2_on"), sel("ui.msf_b2_bw", "BW", [["203.125", "203.125 kHz"], ["406.25", "406.25 kHz"]], "?ui.msf_b2_on"),
        sel("ui.msf_b2_cr", "CR", [[v, f"CR{v}"] for v in range(5, 9)], "?ui.msf_b2_on"),
        note("How it works", "Every device you want to reach there needs the same values. Contacts are answered on the band they were heard on; a channel uses 2.4 GHz when you choose it in its header. Nothing is passed on from one band to the other. While a packet comes in on one band the other one is not heard. Power: as set above, at most 12 dBm on 2.4 GHz.", "?ui.msf_b2_on"),
        head("2.4 GHz transfer", "ui.pic_available"),
        num("ui.pic_power", "2.4 GHz power", -17, 12, unit="dBm", needs="ui.pic_available"),
        note("Legal limit (EU)", "10 mW e.i.r.p. on 2.4 GHz: 8 dBm with a 2 dBi antenna. The receiving board uses the lower of both settings.", "ui.pic_available"),
        text("ui.pic_channel", "2.4 GHz channel", 12, "ui.pic_available", kind="chan24"),
        sel("ui.pic_modem", "Transfer modulation", [["lora", "LoRa (longest range)"], ["flrc260", "FLRC 260 kbit/s"], ["flrc650", "FLRC 650 kbit/s"],
            ["flrc1300", "FLRC 1300 kbit/s"], ["fsk250", "FSK 250 kbit/s"], ["fsk1000", "FSK 1000 kbit/s"], ["oqpsk250", "O-QPSK 250 kbit/s"]], "ui.pic_available !ui.pic_flrc2600"),
        sel("ui.pic_modem", "Transfer modulation", [["lora", "LoRa (longest range)"], ["flrc260", "FLRC 260 kbit/s"], ["flrc650", "FLRC 650 kbit/s"],
            ["flrc1300", "FLRC 1300 kbit/s"], ["flrc2600", "FLRC 2600 kbit/s"], ["fsk250", "FSK 250 kbit/s"], ["fsk1000", "FSK 1000 kbit/s"], ["oqpsk250", "O-QPSK 250 kbit/s"]],
            "ui.pic_available ui.pic_flrc2600"),
        note("FLRC, FSK, O-QPSK", "Faster than LoRa with less range. Choose one on both boards; the sending board decides which. Otherwise, and when it does not get through, LoRa is used.", "ui.pic_available"),
        sel("ui.pic_sf", "LoRa SF", [["auto", "Auto (SF5, then SF7, SF9)"], ["5", "SF5 (fastest)"], ["6", "SF6"], ["7", "SF7"], ["8", "SF8"], ["9", "SF9 (longest range)"]], "ui.pic_available"),
        sel("ui.pic_bw", "LoRa bandwidth", [["auto", "Auto (406.25 kHz)"], ["406.25", "406.25 kHz"], ["203.125", "203.125 kHz (more range, half speed)"]], "ui.pic_available"),
        num("ui.pic_limit", "Longest transfer", 20, 120, unit="s", needs="ui.pic_available"),
        note("SF and limit", "Auto tries the next slower SF when there is no connection and remembers per contact what worked. A fixed SF is used for every LoRa transfer from this board; the other board follows SF and bandwidth. While a transfer runs, neither board hears the mesh.", "ui.pic_available"),
        head("Advanced"),
        sw("node.cad_enabled", "CAD (LBT)"), num("node.int_thresh", "Int. Thresh", 0, 255, unit="dB, 0 = disabled"),
        num("node.agc_reset_s", "AGC Reset", 0, 1020, 4, "s (x4), 0 = disabled"),
        num("node.tx_delay_factor", "Flood TX Dly", 0, 2, 0.01), num("node.direct_tx_delay_factor", "Direct TX Dly", 0, 2, 0.01),
        head("Duty Cycle"),
        info("Live TX Airtime", "status.dutyLabel"), info("TX Budget", "status.tx_budget"), info("Airtime Factor", "node.airtime_factor"),
    ]},
    {"id": "advert", "title": "Advert", "sub": "Beacon cadence and policies", "group": "Radio", "n": "", "rows": [
        num("node.auto_advert_zerohop_hours", "Auto Advert 0-Hop", 0, 255, unit="h"),
        num("node.auto_advert_flood_hours", "Auto Advert Flood", 0, 255, unit="h"),
        sel("node.advert_loc_policy", "Advert Location", LOCATION),
        sel("node.path_hash_mode", "Path Hash Mode", [[0, "1-byte"], [1, "2-byte"], [2, "3-byte"]]),
        _row("advsf", "ui.msf_advert", "Advert on SF", "ui.msf_available", "", lo=0, hi=13, st=1),
        *_tracking(""),
        act("Send Advert", ["0-Hop", "advert", "zero", "y"], ["Flood", "advert", "flood", "p"]),
    ]},
    {"id": "messages", "title": "Messages", "sub": "Quick replies and behavior", "group": "Radio", "n": "", "rows": [
        text("node.quick_send_text", "Custom QuickSend", 127, kind="area"), text("node.quick_reply1_text", "Custom QuickR1", 127, kind="area"),
        text("node.quick_reply2_text", "Custom QuickR2", 127, kind="area"),
        sw("node.msg_auto_retry", "Auto Retry"), sw("node.msg_auto_reset_path", "Auto Reset Path"),
        sw("node.msg_mark_delivered_fast", "Mark Delivered Faster"), sw("node.multi_acks", "Direct Message Acks"),
        sw("node.msg_reply_scope", "Reply With Scope"),
        sw("ui.app_marks_read", "Read by App", unit="messages a connected phone app receives count as read here"),
        sel("ui.ch_alert", "Channel Alerts", [[0, "All"], [1, "@Me only"], [2, "Off"]], unit="sound, blink, light for new channel messages; unread counts stay"),
        {**act("Mark All Read", ["Read", "read_all", "", ""]), "u": "channels + DMs"},
        {**act("Clear All Msgs", ["Clear", "clear_all", "", "r", "Remove all channel and DM messages from RAM? Home Assistant keeps its own copy."]), "u": "RAM only"},
        head("Display"),
        sel("ui.msg_newest_top", "Newest Messages", [[0, "Bottom"], [1, "Top"]], unit="where the newest message stands in every chat"),
        sw("node.msg_replace_hashes", "Replace HashCodes"),
    ]},
    {"id": "sensors", "title": "Sensors", "sub": "Live graphs, offsets, telemetry", "group": "Radio", "n": "", "rows": [
        head("Telemetry"),
        num("node.tele_refresh_s", "Refresh (s)", 0, 3600, unit="0 = disabled"), sel("node.telemetry_mode_base", "Telemetry Basic", TELE),
        sel("node.telemetry_mode_loc", "Telemetry Location", TELE), sel("node.telemetry_mode_env", "Telemetry Sensors", TELE),
    ]},
    {"id": "wifi", "title": "WiFi", "sub": "AP/STA mode, SSID, DHCP, static IP", "group": "Network", "n": "", "rows": [
        info("State", "status.wifiState"), info("Sleep Inhibit", "status.sleepInhibited"), info("Connected", "status.wifiConnected"), info("Has IP", "status.wifiHasIp"), info("IP", "status.ip"),
        info("Reconnect Attempts", "status.wifiReconnectAttempts"), info("Last Reconnect Try", "status.wifiLastReconnectAgoS"), info("Last Reconnect Method", "status.wifiReconnectMethod"),
        info("Last Event", "status.wifi_event"), info("Disconnect Reason", "status.wifiDisconnectReasonText"), info("Disconnected For", "status.wifiDisconnectAgoS"),
        hint("Networks and their passwords are set on the device or in its own WebUI. Home Assistant neither stores nor shows them."),
    ]},
    {"id": "ble", "title": "BLE", "sub": "BLE mode, advertising, auth", "group": "Network", "n": "", "rows": [
        {**text("node.ble_name", "Name", 31, unit="after restart"), "pv": "node.ble_name_default"}, info("BLE Connected", "status.bleConnected"),
        hint("The PIN is set on the device or in its own WebUI."),
    ]},
    {"id": "mqtt", "title": "MQTT", "sub": "Observer uplink to analyzers", "group": "Network", "n": "node.mqtt_available", "rows": [
        hint("Sends what this radio hears to analyzer websites (and your own broker). Three steps: 1. IATA code (the airport code of your area), 2. add a broker, 3. switch the uplink on. WiFi only."),
        sw("ui.mqtt_enabled", "Observer uplink"), text("ui.mqtt_iata", "IATA code", 3, place="3-letter airport code, e.g. VIE"), info("State", "status.mqtt_state"),
        head("Brokers"), *[info(f"Broker {i}", f"status.mqtt_s{i}", f"status.mqtt_s{i}") for i in range(1, 7)],
        hint("Brokers and their logins are set on the device or in its own WebUI."),
        head("Advanced settings"),
        sw("ui.mqtt_rx", "RX packets"), sel("ui.mqtt_tx", "TX packets", [[0, "Disabled"], [1, "All"], [2, "Adverts"]]),
        num("ui.mqtt_status_min", "Status every", 1, 60, unit="min"), sw("ui.mqtt_packets", "Packets topic"), sw("ui.mqtt_status", "Status topic"),
        sw("ui.mqtt_raw", "Raw topic"), sw("ui.mqtt_advert_verify", "Advert verify"), sw("ui.mqtt_neighbors", "Neighbours report"),
        sel("ui.mqtt_neighbors_h", "Report every", [[1, "1"], [12, "12"], [24, "24"]], unit="h"), info("Neighbours", "status.mqtt_nb", "status.mqtt_nb"),
        hint("Sends on air: a zero-hop discover, then asks each repeater in direct range for its regions; the list goes to .../neighbors of the observer slots.", "ui.mqtt_neighbors"),
        head("Notes"),
        note("Send", "Per broker: All (default), All except text messages (no direct and no channel messages: the channel texts of public and hashtag channels are readable for the server), Adverts only, or a custom list. Status messages are always sent."),
        note("One connection per broker", "The same broker cannot be added twice (same host and port). If Coverage already uses it with its own login, a custom slot can carry Coverage instead (one connection); a second connection only when you allow it under Coverage > Advanced."),
        note("Memory", "Each TLS/WSS broker keeps ~4 KB of internal RAM (about 9 KB more while it connects); a slot connects only with 34 KB free and pauses first when memory gets tight."),
        note("TLS", "Presets and custom wss:// / mqtts:// brokers are verified against public roots (Let's Encrypt, Google). Plain mqtt:// / ws:// brokers need no certificate."),
        note("Topics", "Packets topic: every heard frame (as RX/TX packets choose) on .../packets with signal and score. Status topic: the status every few minutes on .../status and the offline notice. Raw topic: each frame once more as hex on .../raw. Advert verify: received adverts whose signature does not check out are not sent."),
    ]},
    {"id": "coverage", "title": "Coverage", "sub": "CoreScope coverage map", "group": "Network", "n": "node.cov_available", "rows": [
        hint("Puts the nodes this radio hears on a CoreScope coverage map, with this device's position. It needs a CoreScope instance and a connection; both are set on the device or in its own WebUI. The state line names what is still missing."),
        sw("ui.cov_enabled", "Coverage"), warn("needs a location", "?node.cov_location_ok !node.cov_location_ok"), info("State", "status.cov_state"),
        sel("ui.cov_types", "Send", [["all", "All"], ["notext", "All except text messages"], ["advert", "Adverts only"]]), info("Position", "status.cov_pos"),
        sel("ui.cov_parked_min", "Parked every", [[v, str(v)] for v in (1, 5, 10, 15, 30, 60)], unit="min"), sel("ui.cov_discover", "Discover", [[0, "Off"], [1, "On"]]),
        num("ui.cov_discover_m", "Discover every", 100, 5000, unit="m", needs="ui.cov_discover"),
        num("ui.cov_discover_s", "Discover at most every", 15, 3600, unit="s", needs="ui.cov_discover"),
        hint("Below 60 s answers go missing. A repeater answers at most 4 discover requests per 2 minutes, from all nodes around it.", "ui.cov_discover"),
        hint("Discover On: after the device has moved the set distance (live GPS fix, not parked), it sends one zero-hop discover request, at most once per the set time; the repeaters in range answer and their answers become coverage records. Default Off."),
        info("Connection", "status.cov_connection"),
        head("Advanced"),
        info("Counters", "status.cov_rec"), info("SD store", "status.cov_off", "status.cov_off"), sw("ui.cov_tls_verify", "TLS verify"), sel("ui.cov_two_conn", "Two connections", [[0, "No (one per broker)"], [1, "Allowed"]]),
        hint("Allowed: the own RX login may open a second connection to a broker that an MQTT slot already uses (for a separate RX account; ~4 KB more RAM). Not needed when that slot is a preset or uses JWT: then a second connection is the only way."),
        head("Notes"),
        note("Send", "All (default), All except text messages, or Adverts only: the radio frames that become coverage records. Without text messages the map gets about a third fewer records (the repeaters that only forwarded text in that time are missing). Records already waiting follow the new choice."),
        note("Position", "The live GPS fix; without one (no receiver, GPS off, no fix) the location set under Mgmt > GPS is used, treated as parked and sent without an accuracy; with neither nothing is sent (\"no location\"). When parked, one record per node per \"Parked every\" minutes. The position is public on the server: do not use it if a record of where you were is a concern."),
        note("SD store", "Boards with an SD card: while the connection is down (no WiFi, broker away) the records go to the card (up to 2 MB, records older than 7 days are dropped) and are sent once it is back, oldest first. Coverage off, or no route for 2 minutes: the stored records are deleted; losing WiFi does not delete them. Boards without an SD card keep about 256 records in memory."),
    ]},
    {"id": "map", "title": "Map", "sub": "Map buttons and tiles", "group": "Location", "n": SCREEN, "rows": [
        warn("The device map has no tiles. Turn on Network Tiles and Local Tiles below and connect the device to a WiFi with internet: tiles load and are saved as you move the map.", "ui.map_no_tiles=1"),
        warn("The device map has no tiles: Network Tiles is on, but the device has not joined a WiFi. Join a WiFi with internet (Mgmt > WiFi, on the device).", "ui.map_no_tiles=2"),
        sw("ui.map_show_nav_buttons", "Navigation Btn"), sw("ui.map_show_zoom_buttons", "Zoom Btn"), sw("ui.map_alt_bar", "Alt Info Bar"),
        sw("ui.map_names", "Device Names"), sel("ui.ui_id_bytes", "ID Bytes", [[0, "Auto"], [1, "1"], [2, "2"], [3, "3"]]),
        sel("ui.map_badge_compact", "Badge Size", [[0, "Normal"], [1, "Compact"]]), num("ui.map_zoom", "Default Zoom", 1, 18),
        sw("ui.map_default_follow_me", "Def. Follow Me"), text("ui.map_tiles_dir", "Tiles Folder", 63, place="/tiles"),
        info("Tile Host", "ui.map_tile_host"),
        sw("ui.map_local_tiles_enabled", "Local Tiles"), sw("ui.map_network_tiles_enabled", "Network Tiles"),
        hint("These settings are for the map on the device; its tile source is chosen there. The map in Home Assistant is always OpenStreetMap."),
    ]},
    {"id": "gps", "title": "GPS", "sub": "Source, intervals, policy", "group": "Location", "n": "", "rows": [
        head("Receiver", "node.gps_supported"),
        info("Status", "status.gpsStatus", "node.gps_supported"), info("Satellites", "status.gpsSats", "node.gps_supported"),
        info("GNSS model", "node.gps_chip", TRACK),
        sw("node.gps_enabled", "GPS function", "node.gps_supported"), num("node.gps_interval", "GPS Interval", 0, 86400, unit="s", needs="node.gps_supported"),
        hint("GPS Interval: how often the position is read from the receiver, in seconds. 0 = not set, the receiver is read every second.", "node.gps_supported"),
        num("node.gps_period", "Fix Period", 0, 2592000, unit="s", needs="node.gps_supported"),
        num("node.gps_first_fix", "First Fix Limit", 0, 86400, unit="s", needs="node.gps_supported"),
        hint("Fix Period saves power: 0 = the receiver runs all the time; 30 or more = it is switched on every so many seconds, takes a position and sleeps again, so the position is up to that old. First Fix Limit: how long it searches for the very first position before it sleeps (0 = no limit).", "node.gps_supported"),
        sw("node.gps_guard", "Guard", "node.gps_supported"),
        act("GPS time differs", ["Accept GPS time", "gps", "guard_accept", "y"], needs="node.gps_guard_alert"),
        hint("Guard: a position and a GPS time are only used when they are plausible (enough satellites, steady for a few seconds, no impossible jump, clock corrected only in small steps).", "node.gps_supported"),
        head("Wiring and speed", "node.gps_supported"),
        info("MCU RX Pin", "node.gps_rx", "node.gps_supported node.gps_pins_fixed"), info("MCU TX Pin", "node.gps_tx", "node.gps_supported node.gps_pins_fixed"),
        hint("RX Pin is the board pin wired to the receiver's RX, TX Pin the one wired to its TX. -1 = not set. Power, Wake and Reset Pin are optional (-1 = not connected, or the board's own line where it has one): with GPS off the receiver is switched off and put to sleep through them.", "node.gps_supported !node.gps_pins_fixed"),
        *[num(f"node.{k}", label, -1, 99, needs="node.gps_supported !node.gps_pins_fixed") for k, label in (("gps_rx", "RX Pin"), ("gps_tx", "TX Pin"))],
        *[row for k, label, level in (("pwr", "Power Pin", "Power On Level"), ("wake", "Wake Pin", "Awake Level"), ("rst", "Reset Pin", "Reset Level")) for row in (
            num(f"node.gps_{k}_pin", label, -1, 99, needs="node.gps_supported !node.gps_pins_fixed"),
            sel(f"node.gps_{k}_lvl", level, LEVEL, "node.gps_supported !node.gps_pins_fixed"))],
        sw("node.gps_autobaud", "AutoBaud", "node.gps_supported"),
        sel("node.gps_baud", "Baud", [[v, str(v)] for v in (4800, 9600, 19200, 38400, 57600, 115200, 230400, 460800, 921600)], "node.gps_supported !node.gps_autobaud"),
        info("Negotiated Baud", "node.gps_runtime_baud", "node.gps_supported node.gps_autobaud"), info("GPS UART", "status.gps_uart", "node.gps_supported"),
        info("Receiver recovery", "node.gps_recovery_state", TRACK),
        head("Your position"),
        hint("Advert Location decides which position others see: the receiver's (GPS), the one you type here (Manual) or none (Disabled)."),
        num("node.manual_lat", "Manual Lat", -90, 90, 0.000001), num("node.manual_lon", "Manual Lon", -180, 180, 0.000001),
        num("node.manual_alt", "Manual Alt", -500, 12000, 0.1, "m"), sel("node.advert_loc_policy", "Advert Location", LOCATION),
        act("GPS Actions", ["Restart GPS", "gps", "restart", "y", "Restart the receiver?"], ["Restore Defaults", "gps", "defaults", "", "Restore the GPS defaults?"],
            ["Use Map Center", "map_center", "", ""], ["Clear Loc", "gps", "clearloc", "r", "Clear the manual position?"]),
        head("Position Tracking", TRACK), *_tracking(TRACK),
    ]},
    {"id": "time", "title": "Date/Time", "sub": "NTP and timezone", "group": "Maintenance", "n": "", "rows": [
        info("Device Time", "status.nowTs"), {"t": "clock", "l": "Date/Time", "n": ""},
        info("GPS Time", "status.gpsTimeStatus"), act("GPS Time", ["Sync", "gps_time", "", ""], needs=TRACK),
        sel("ui.sync_prio1", "Sync Prio1", CLOCK), sel("ui.sync_prio2", "Sync Prio2", CLOCK), sel("ui.sync_prio3", "Sync Prio3", CLOCK),
        sel("ui.ui_clock_12h", "Clock", [[0, "24h"], [1, "12h"]]), sel("ui.ui_date_order", "Date Order", [[1, "Y-M-D"], [2, "D.M.Y"], [3, "M/D/Y"]]),
        sel("ui.ntp_sync_every", "NTP Sync every", [[0, "1h"], [1, "6h"], [2, "12h"], [3, "24h"], [4, "48h"], [5, "OneTime"]]),
        text("ui.ntp_tz", "NTP TimeZone", 63, place="UTC"), text("ui.ntp_host", "NTP Server", 63, place="pool.ntp.org"), info("NTP Status", "status.ntpStatus"),
        sel("ui.mesh_clock", "Mesh Clock", [[0, "Off"], [1, "Radio"], [2, "Mesh"]], needs="?ui.mesh_clock"), info("Mesh Clock Trim", "status.meshClock", needs="?ui.mesh_clock"),
        head("Local Time"), {"t": "now", "l": "Browser Time", "n": ""},
    ]},
    {"id": "backup", "title": "Backup", "sub": "Export and import a backup file", "group": "Maintenance", "n": "ui.backup_file", "rows": []},
    {"id": "update", "title": "Update", "sub": "New firmware from GitHub releases", "group": "Maintenance", "n": "ui.fwupd_supported", "rows": [
        head("Online update"),
        note("What it does", "Finds new stable MC-Term releases on GitHub (github.com/dabeani/meshcoreterm) for this board and installs them over WiFi. Your data is saved first and kept."),
        sel("ui.fwupd_mode", "Updates", [[0, "Off"], [1, "Notify"], [2, "Auto"]]),
        {"t": "update", "l": "", "n": NEW}, info("This firmware", "status.firmwareMod", "!" + NEW),
    ]},
    {"id": "contacts", "title": "Contacts", "sub": "Contact list operations", "group": "Advanced", "n": "", "rows": [
        sel("node.manual_add_contacts", "Auto Add Contacts", [[1, "Disabled"], [0, "Enabled"]]), sw("node.client_repeat", "Client Repeat"),
        sel("ui.rpt_online_idx", "Repeater Online", [[0, "1 h"], [1, "3 h"], [2, "6 h"], [3, "12 h"], [4, "24 h"], [5, "2 d"], [6, "3 d"]], unit="repeater / room counts as online when heard within"),
        sel("ui.ct_folder_view", "Show Folders", [[0, "On top"], [1, "Own page"]], unit="in the Contacts tab"),
        text("node.autoadd_max_hops", "AutoAdd Max Hops", 2, kind="hops", unit="0 = direct, - or empty = no limit"),
        _row("bits", "node.autoadd_config", "Add types", "", "", o=[[2, "USR"], [4, "RPT"], [8, "SRV"], [16, "SNS"], [1, "Overwrite oldest"]], lo=0, hi=255, st=1),
        {"t": "trace", "l": "Trace Route", "u": "pick repeaters in order, then Send", "n": NEW},
        note("Manual add contact", "Contacts tab → + Add (public key and name)"),
        act("Delete All Contacts", ["Delete", "purge", "all", "r", "Delete ALL contacts on the device? Home Assistant keeps its own list."]),
        act("Delete All but Favs", ["Delete", "purge", "nofavs", "r", "Delete all contacts on the device except favourites? Home Assistant keeps its own list."]),
    ]},
    {"id": "channels", "title": "Channels", "sub": "Channels and scopes", "group": "Advanced", "n": "", "rows": []},
    {"id": "stats", "title": "Stats", "sub": "Runtime counters", "group": "Maintenance", "n": "", "rows": []},
    {"id": "log", "title": "Log", "sub": "Live device log", "group": "Maintenance", "n": "", "rows": []},
    {"id": "about", "title": "About", "sub": "Version, website, GitHub", "group": "Maintenance", "n": "", "rows": [
        head("MC-Term"),
        hint("Messages over radio, even when the network is down. MC-Term (MeshCore Terminal) is free firmware for MeshCore LoRa radios with a screen: chat, contacts, map and settings on the device, without a phone or the internet. Over WiFi the same pages open in a browser. A hobby project built on MeshCore."),
        info("Version", "status.firmwareMod"), info("Built on", "status.built_on"), info("Board", "status.target"),
        head("Links"),
        link("Project page", "mcterm.net", "https://mcterm.net"),
        link("Source and releases", "GitHub: dabeani/meshcoreterm", "https://github.com/dabeani/meshcoreterm"),
        link("Home Assistant integration", "GitHub: dabeani/meshcoreterm-ha", "https://github.com/dabeani/meshcoreterm-ha"),
        link("Support the project", "☕ Buy me a coffee", "https://buymeacoffee.com/bmks"),
    ]},
    {"id": "ha_alarm", "title": "Alarm", "sub": "Remote alarm triggers for automations", "group": "Home Assistant", "n": "", "rows": [
        num("ha.alarm_duration_s", "Alarm Seconds", 0, 999), *_triggers("ha"),
    ]},
]  # fmt: skip

ROWS = {f"{row['g']}.{row['k']}": row for page in PAGES for row in page["rows"] if "k" in row}

# What the page and the entities need besides the settings themselves. Everything else a device sends in its settings
# (PIN, WiFi, broker logins, keys) is dropped on arrival.
_EXTRA = {
    "node": {"radio_preset_idx", "tx_power_dbm_max", "buzzer_quiet", "airtime_factor", "gps_chip", "gps_guard_alert", "radio_band",
             "tx_power_eff", "radio_bw_max", "gps_uart_state", "gps_uart_verified", "gps_baud_options"},
    "ui": {"ha_access", "map_tile_host", "msf_state1", "msf_state2", "msf_state3", "msf_advert_ms", "msf_b2_state", "sd_card_state",
           "sec_lock_type", "cov_connection", "mqtt_slots", "pic_target_key", *(f"mqtt_s{i}_preset" for i in range(1, 7))},
}
_ACCESS = {"ui.ha_access_text"}


def _kept(group: str) -> frozenset[str]:
    paths = [*ROWS, *(row[k] for page in PAGES for row in page["rows"] for k in ("v", "pv") if k in row)]
    keys = {key for path in paths for g, key in [path.split(".")] if g == group} | _EXTRA[group]
    for page in PAGES:
        for needs in (page["n"], *(row["n"] for row in page["rows"])):
            for part in needs.split():
                g, _, key = part.lstrip("!?").partition("=")[0].partition(".")
                if g == group:
                    keys.add(key)
    return frozenset(keys)


KEEP_NODE, KEEP_UI = _kept("node"), _kept("ui")
STATUS_SECRET = frozenset({"operations"})  # diagnostics nobody needs here


def calibration(tele: dict[str, Any]) -> tuple[list[Row], dict[str, Any]]:
    """The rows for the sensors a device has (page Sensors) and their values: measuring range and offsets."""
    rows: list[Row] = []
    values: dict[str, Any] = {}
    ranges = [[i, str(label)] for i, label in enumerate(tele.get("ina219_ranges") or [])]
    quantities = tele.get("sensor_q") or []
    for index, sensor in enumerate(tele.get("sensors") or []):
        address = int(sensor.get("addr") or 0)
        rows.append(head(str(sensor.get("name") or "") + (f" @0x{address:02X}" if address else "")))
        if "rng" in sensor and ranges:
            rows.append(sel("ui.ina219_range", "Range", ranges))
            values["ui.ina219_range"] = sensor["rng"]
        if not sensor.get("r"):
            rows.append(hint("No adjustable readings"))
        for reading in sensor.get("r") or []:
            if not 0 <= int(reading["q"]) < len(quantities):
                continue
            quantity = quantities[reading["q"]]
            digits = int(quantity.get("d") or 0)
            limit, path = quantity["l"] / 10**digits, f"ui.sensor_offset:{index}:{reading['q']}"
            unit = "°C" if quantity["u"] == "C" else quantity["u"]
            rows.append(num(path, f"{quantity['n']} {reading['v']:.{digits}f} {unit}", -limit, limit, 0.1, f"{unit}, offset"))
            values[path] = reading["o"] / 10**digits
    return ([head("Calibration"), *rows] if values else []), values


def check(row: Row, value: str) -> str:
    """The value as the device takes it; ValueError with a text for the user if it cannot be right."""
    path = f"{row['g']}.{row['k']}"
    kind, value = row["t"], str(value)
    if any(ord(c) < 32 and not (c == "\n" and kind in ("area", "names")) for c in value):
        raise ValueError(f"{row['l']}: characters that are not allowed")
    if kind == "sel":
        if value not in {str(option[0]) for option in row["o"]} and path != "ui.screen_timeout_s":
            raise ValueError(f"{row['l']}: not one of the choices")
        return value
    if kind in ("num", "pct", "bits", "advsf", "steps"):
        try:
            number = float(value.replace(",", "."))
        except ValueError:
            raise ValueError(f"{row['l']}: not a number") from None
        if not math.isfinite(number) or not row["lo"] <= number <= row["hi"]:
            raise ValueError(f"{row['l']}: {row['lo']} to {row['hi']}")
        if isinstance(row["st"], int):
            if number != int(number):
                raise ValueError(f"{row['l']}: whole numbers only")
            return str(int(number))
        return f"{number:.7f}".rstrip("0").rstrip(".")
    if kind == "hops":
        value = value.strip()
        if value in ("", "-"):
            return "0"
        if not value.isdecimal() or int(value) > 63:
            raise ValueError(f"{row['l']}: 0 to 63, - = no limit")
        return str(int(value) + 1)
    if kind == "time" and value:
        hour, _, minute = value.partition(":")
        if not (hour.isdecimal() and minute.isdecimal() and int(hour) < 24 and int(minute) < 60):
            raise ValueError(f"{row['l']}: a time like 22:30")
    if kind == "chan24" and value != "auto":
        try:
            fits = 2401 <= float(value) <= 2482
        except ValueError:
            fits = False
        if not fits:
            raise ValueError(f"{row['l']}: 2401 to 2482 MHz")
    if kind == "person" and value and (len(value) != 12 or value.strip("0123456789abcdef")):
        raise ValueError(f"{row['l']}: not one of the choices")
    if kind in ("presets", "channel", "chans") and not value.isdecimal():
        raise ValueError(f"{row['l']}: not one of the choices")
    if len(value.encode()) > row["max"]:
        raise ValueError(f"{row['l']}: at most {row['max']} characters")
    if path == "node.node_name" and not value.strip():
        raise ValueError("The name must not be empty")
    return value


def shown(node: dict[str, Any], ui: dict[str, Any]) -> tuple[dict[str, Any], dict[str, Any]]:
    """The settings as the page shows them (brightness in percent, the sound switch the right way round, ...)."""
    node, ui = dict(node), dict(ui)
    if "brightness" in ui:
        ui["brightness"] = round(int(ui["brightness"]) * 100 / 255)
    if "buzzer_quiet" in node:
        ui["buzzer_enabled"] = 0 if node["buzzer_quiet"] in (1, True, "1") else 1
    if "radio_preset_idx" in node:
        node["radio_preset_name"], node["radio_preset"] = node.get("radio_preset"), node["radio_preset_idx"]
    if "pic_target" in ui:
        ui["pic_target_name"], ui["pic_target"] = ui["pic_target"], str(ui.get("pic_target_key") or "").lower()
    ui["ha_access_text"] = {0: "Read", 1: "Chat", 2: "Full"}.get(int(ui.get("ha_access", 2)), "")
    return node, ui


def _mqtt_state(ui: dict[str, Any], status: dict[str, Any]) -> str:
    """What the observer uplink does, or what it still needs."""
    used = [i for i in range(1, int(ui.get("mqtt_slots") or 6) + 1) if ui.get(f"mqtt_s{i}_preset")]
    lines = [str(status.get(f"mqtt_s{i}") or "") for i in used]
    iata = str(ui.get("mqtt_iata") or "")
    located = len(iata) == 3 and iata.isalpha() and iata.upper() not in ("XXX", "XYZ")
    if not int(ui.get("mqtt_enabled") or 0):
        return "off - missing: IATA code" if not located else "off - ready to switch on" if used else "off - missing: a broker"
    if not used:
        return "missing: a broker"
    if not located:
        return "missing: IATA code"
    held = sum("held" in line for line in lines)
    return f"{sum(': connected' in line for line in lines)} of {len(used)} connected" + (f", {held} held" if held else "")


def readings(node: dict[str, Any], ui: dict[str, Any], status: dict[str, Any], id_bytes: int) -> dict[str, Any]:
    """The state of the device with the lines the pages put together from several values."""
    out = dict(status)
    total, used = int(status.get("primaryStorageTotalBytes") or 0), int(status.get("primaryStorageUsedBytes") or 0)
    out["disk"] = "SD Card" if status.get("prefsPrimaryStore") == 1 else "Internal"
    if total:
        out["storage"] = f"{out['disk']} · {used / 1048576:.1f} / {total / 1048576:.1f} MB ({round(used * 100 / total)}% used)"
    if (free := status.get("settingsFreePct")) is not None:   # device firmware from v0.9.18 on
        out["settings_memory"] = f"{free}% free"
    out["sd_card"] = {0: "No SD card", 2: "SD card needs formatting", 3: "SD card error", 5: "RP2040 link down"}.get(ui.get("sd_card_state"), "")
    out["device_id"] = str(status.get("pubKey") or "")[: 2 * id_bytes].upper()
    out["lock"] = {1: "PIN", 2: "Pattern"}.get(ui.get("sec_lock_type"), "Disabled")
    out["band"] = f"{node.get('radio_band') or '--'}" + (" (reaches only nodes on 2.4 GHz)" if node.get("radio_band") == "2.4 GHz" else "")
    if (power := node.get("tx_power_eff")) is not None:
        out["tx_now"] = f"{power} dBm" + (" (2.4 GHz limit)" if int(power) < int(node.get("tx_power_dbm") or 0) else "")
    if status.get("txBudgetPct") is not None:
        held = " - holding packets until the duty cycle allows sending" if status.get("txHeld") else ""
        out["tx_budget"] = f"{status['txBudgetPct']} %{held}"
    out["gps_uart"] = ("verified · " if node.get("gps_uart_verified") else "") + str(node.get("gps_uart_state") or "not verified")
    if event := status.get("wifiLastEvent"):
        ago = int(status.get("wifiLastEventAgoS") or 0)
        out["wifi_event"] = f"{event} ({ago} s ago)" if ago >= 0 else event
    for key, words in (("wifiLastReconnectAgoS", "{} s ago"), ("wifiDisconnectAgoS", "{} s")):
        ago = status.get(key)
        out[key] = words.format(ago) if ago is not None and int(ago) >= 0 else None
    out["mqtt_state"] = _mqtt_state(ui, status)
    slot = str(ui.get("cov_connection") or "own")
    out["cov_connection"] = "Own RX login" if slot == "own" else f"MQTT slot {slot} (one connection)"
    if status.get("firmware"):
        out["built_on"] = "MeshCore " + str(status["firmware"]).split("-")[0]
    return out
