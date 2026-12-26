"""Constants of the MC-Term integration."""

DOMAIN = "mcterm"
EVENT_MESSAGE = "mcterm_message"
COLORS = 24  # colours for the names in the chat, drawn by www/panel.js
CONF_KEEP = "keep_messages"
CONF_SHARE = "share"
DEFAULT_KEEP, KEEP_MIN, KEEP_MAX = 1000, 50, 5000
SHARE_ADMIN, SHARE_READ, SHARE_WRITE = "admin", "read", "write"
SHARES = [SHARE_ADMIN, SHARE_READ, SHARE_WRITE]
MAX_NAME = 31
MAX_REGION = 23
MAX_TEXT = 160
PANEL_URL = "mcterm"
STATIC_URL = "/mcterm_static"

ACCESS_READ, ACCESS_CHAT, ACCESS_FULL = 0, 1, 2
