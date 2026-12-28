"""Constants of the MC-Term integration."""

DOMAIN = "mcterm"
EVENT_MESSAGE = "mcterm_message"
EVENT_ALARM = "mcterm_alarm"
COLORS = 24  # colours for the names in the chat, drawn by www/panel.js
CONF_KEEP = "keep_messages"
CONF_NEWEST_TOP = "newest_top"
BAND2 = 13  # the mesh on 2.4 GHz, chosen like a LoRa SF
CONF_SHARE = "share"
CONF_LOG = "log_contacts"
CONF_LOG_TYPES = "log_types"
CONF_LOG_HOPS = "log_hops"
CONF_LOG_MAX = "log_max"
CONF_LOG_OVERWRITE = "log_overwrite"
CONF_LOG_DAYS = "log_days"
CONF_ALARM = "alarm"
LOG_TYPES = ["companion", "repeater", "room", "sensor"]  # contact types 1 to 4
LOG_HOPS_ANY = 64  # more than a packet can have
DEFAULT_LOG_MAX, LOG_MIN, LOG_LIMIT = 2000, 100, 20000
LOG_DAYS_LIMIT = 3650
DEFAULT_KEEP, KEEP_MIN, KEEP_MAX = 1000, 50, 5000
SHARE_ADMIN, SHARE_READ, SHARE_WRITE = "admin", "read", "write"
SHARES = [SHARE_ADMIN, SHARE_READ, SHARE_WRITE]
MAX_NAME = 31
MAX_REGION = 23
MAX_FOLDER = 24
MAX_TEXT = 160
PANEL_URL = "mcterm"
STATIC_URL = "/mcterm_static"

ACCESS_READ, ACCESS_CHAT, ACCESS_FULL = 0, 1, 2
