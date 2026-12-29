"""Constants of the MC-Term integration."""

DOMAIN = "mcterm"
EVENT_MESSAGE = "mcterm_message"
EVENT_ALARM = "mcterm_alarm"
EVENT_NEWS = "mcterm_news"
MESSAGES = {"channel": "channel_message", "direct": "direct_message", "room": "room_message"}  # way of a message: trigger
NEWS = (  # everything else that happens in the mesh
    "node_heard", "contact_added", "contact_removed", "repeater_online", "repeater_offline",
    "message_delivered", "message_failed", "message_repeated",
)  # fmt: skip
ONLINE_HOURS = (1, 3, 6, 12, 24, 48, 72)  # choices of Repeater Online on the device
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
CONF_ACTIVITY = "activity"  # what goes into the activity log of Home Assistant
ACTIVITY_NEWS, ACTIVITY_GPS, ACTIVITY_DROPS = "news", "gps", "dropouts"
ACTIVITIES = ["direct", "room", "channel", ACTIVITY_NEWS, ACTIVITY_GPS, ACTIVITY_DROPS]
DEFAULT_ACTIVITY = ["direct", "room", "channel"]
GRACE_S = 120  # a dropout this short does not make the entities unavailable
RESTART_S = 600  # a board seen this recently is expected back after a restart of Home Assistant
GPS_HOLD_S = 600  # the GPS status stays "Fix" while the fix is lost for less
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
