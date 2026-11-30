"""PackPal Pack endpoint — Vercel Python serverless function.

POST /api/pack  { "destination": str, "tripType": str, "days": int,
                  "travelers": int, "weather": str }
  -> { "items": [ { "name", "category", "qty", "why" } ], "source": "live" }

Categories are exactly: Essentials, Clothes, Toiletries, Tech,
Documents, Extras. Every item carries a quantity and a one-line
"why" so the app can show the reason next to the checkbox.

The key (GEMINI_API_KEY) lives server-side only, as an environment
variable. It never appears in app code, the repo, or a response.

Behaviour:
  * GET  -> 405 (this endpoint only answers POSTed trip details)
  * missing/empty destination, unknown trip type, or days/travelers
    out of range -> 400
  * no GEMINI_API_KEY configured -> 501 (the app then uses its honest
    on-device demo generator and labels the list DEMO)
  * Gemini errors / unparsable answer -> 502 with a plain message

The model is gemini-3.5-flash-lite through the OpenAI-compatible
endpoint at https://generativelanguage.googleapis.com/v1beta/openai/
"""

import json
import os
import re
import urllib.request
import urllib.error
from http.server import BaseHTTPRequestHandler

GEMINI_MODEL = "gemini-3.5-flash-lite"
GEMINI_BASE_URL = "https://generativelanguage.googleapis.com/v1beta/openai/"
SYSTEM_PROMPT = (
    "You are PackPal, a careful packing-list builder for trips. "
    "Given a destination, trip type, length in days, number of travelers "
    "and weather, reply with ONE JSON object only, no other text, with "
    "exactly this field: items (array of 18 to 30 objects). Each item has "
    "exactly these fields: name (short, plain, one item only), category "
    "(one of Essentials, Clothes, Toiletries, Tech, Documents, Extras), "
    "qty (integer, how many to pack for the whole party), why (one short "
    "sentence on why this is on the list). "
    "Rules: cover all six categories; scale clothing quantities to the "
    "number of days (one fresh outfit per day, capped at 7) and to the "
    "number of travelers; match the weather (cold needs warm layers, "
    "rainy needs waterproofs, hot needs sun protection); match the trip "
    "type (beach needs swimwear and sunscreen, business needs formal "
    "clothes and a laptop, mountain needs boots and layers, family needs "
    "kid spares and snacks, city needs walking shoes and a day bag); "
    "never invent facts about the destination beyond its name; use plain "
    "language."
)

VALID_TRIP_TYPES = {"beach", "business", "city", "mountain", "family"}
VALID_WEATHERS = {"hot", "mild", "cold", "rainy"}
VALID_CATEGORIES = {"Essentials", "Clothes", "Toiletries", "Tech", "Documents", "Extras"}
MIN_DEST_LEN = 2
MAX_DEST_LEN = 200


def validate_body(body):
    """Return (input_dict, error) — error is None when the body is usable."""
    if not isinstance(body, dict):
        return None, "Send a JSON body with the trip details."
    destination = body.get("destination")
    if not isinstance(destination, str) or not (MIN_DEST_LEN <= len(destination.strip()) <= MAX_DEST_LEN):
        return None, "Tell PackPal where you are going (at least 2 characters)."
    trip_type = body.get("tripType")
    if trip_type not in VALID_TRIP_TYPES:
        return None, "Pick a trip type: beach, business, city, mountain or family."
    try:
        days = int(body.get("days"))
    except (TypeError, ValueError):
        return None, "Days must be a whole number."
    if not 1 <= days <= 60:
        return None, "Days must be between 1 and 60."
    try:
        travelers = int(body.get("travelers"))
    except (TypeError, ValueError):
        return None, "Travelers must be a whole number."
    if not 1 <= travelers <= 12:
        return None, "Travelers must be between 1 and 12."
    weather = body.get("weather")
    if weather not in VALID_WEATHERS:
        weather = "mild"
    return {
        "destination": destination.strip(),
        "tripType": trip_type,
        "days": days,
        "travelers": travelers,
        "weather": weather,
    }, None


def build_messages(trip):
    """Chat messages sent to the model."""
    user_text = (
        "Destination: %(destination)s. Trip type: %(tripType)s. "
        "Length: %(days)d days. Travelers: %(travelers)d. "
        "Weather: %(weather)s." % trip
    )
    return [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": user_text},
    ]


def call_gemini(api_key, messages, timeout=25):
    """Call the model and return the answer text (raises on failure)."""
    payload = json.dumps(
        {
            "model": GEMINI_MODEL,
            "messages": messages,
            "max_tokens": 2500,
            "temperature": 0.4,
        }
    ).encode("utf-8")
    request = urllib.request.Request(
        GEMINI_BASE_URL + "chat/completions",
        data=payload,
        headers={
            "Authorization": "Bearer " + api_key,
            "Content-Type": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=timeout) as response:
        body = json.loads(response.read().decode("utf-8"))
    choices = body.get("choices") or []
    if not choices:
        raise ValueError("empty response from model")
    content = (choices[0].get("message") or {}).get("content") or ""
    return content.strip()


def parse_pack(text):
    """Parse the model's JSON into a complete pack dict, or None."""
    if not text:
        return None
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if not match:
        return None
    try:
        data = json.loads(match.group(0))
    except Exception:
        return None
    if not isinstance(data, dict):
        return None
    raw_items = data.get("items")
    if not isinstance(raw_items, list) or len(raw_items) < 8:
        return None
    items = []
    seen = set()
    for raw in raw_items:
        if not isinstance(raw, dict):
            continue
        name = raw.get("name")
        if not isinstance(name, str) or not name.strip():
            continue
        category = raw.get("category")
        if category not in VALID_CATEGORIES:
            category = "Extras"
        try:
            qty = int(raw.get("qty"))
        except (TypeError, ValueError):
            qty = 1
        qty = max(1, min(30, qty))
        why = raw.get("why")
        if not isinstance(why, str) or not why.strip():
            why = "On the list so it is not forgotten."
        key = (category, name.strip().lower())
        if key in seen:
            continue
        seen.add(key)
        items.append(
            {
                "name": name.strip(),
                "category": category,
                "qty": qty,
                "why": why.strip(),
            }
        )
    if len(items) < 8:
        return None
    return {"items": items, "source": "live"}


def handle_pack(body):
    """Pure request handling, kept separate so it can be tested locally.

    Returns (status_code, response_dict).
    """
    trip, error = validate_body(body)
    if error is not None:
        return 400, {"error": error}
    api_key = os.environ.get("GEMINI_API_KEY", "").strip()
    if not api_key:
        return 501, {"error": "Packing lists are not configured yet."}
    try:
        text = call_gemini(api_key, build_messages(trip))
    except urllib.error.HTTPError:
        return 502, {"error": "The packing service could not answer right now."}
    except Exception:
        return 502, {"error": "The packing service could not answer right now."}
    pack = parse_pack(text)
    if pack is None:
        return 502, {"error": "The packing service could not answer right now."}
    return 200, pack


class handler(BaseHTTPRequestHandler):
    """Vercel Python runtime entry point."""

    def _send_json(self, status, payload):
        data = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)

    def do_GET(self):  # noqa: N802 - BaseHTTPRequestHandler naming
        self._send_json(405, {"error": "Use POST with the trip details."})

    def do_POST(self):  # noqa: N802 - BaseHTTPRequestHandler naming
        length = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(length) if length > 0 else b"{}"
        try:
            body = json.loads(raw.decode("utf-8"))
        except Exception:
            self._send_json(400, {"error": "Send a JSON body with the trip details."})
            return
        status, payload = handle_pack(body)
        self._send_json(status, payload)

    def log_message(self, *args):  # keep server logs free of user text
        pass
