"""Turn on Sign in with Apple (as the primary app) for one bundle ID via the App Store Connect API."""
import json, os, sys, time, urllib.request, urllib.error
import jwt  # PyJWT, installed with codemagic-cli-tools

bid = sys.argv[1]
key = os.environ["APP_STORE_CONNECT_PRIVATE_KEY"]
if key.startswith("@file:"):
    key = open(key[6:]).read()
token = jwt.encode(
    {"iss": os.environ["APP_STORE_CONNECT_ISSUER_ID"], "iat": int(time.time()), "exp": int(time.time()) + 600, "aud": "appstoreconnect-v1"},
    key, algorithm="ES256", headers={"kid": os.environ["APP_STORE_CONNECT_KEY_IDENTIFIER"], "typ": "JWT"},
)
H = {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}

def call(method, url, body=None):
    req = urllib.request.Request(url, method=method, headers=H, data=json.dumps(body).encode() if body else None)
    try:
        with urllib.request.urlopen(req) as r:
            return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or b"{}")

st, caps = call("GET", f"https://api.appstoreconnect.apple.com/v1/bundleIds/{bid}/bundleIdCapabilities")
if any(c["attributes"]["capabilityType"] == "APPLE_ID_AUTH" for c in caps.get("data", [])):
    print("Sign in with Apple already on"); sys.exit(0)
st, res = call("POST", "https://api.appstoreconnect.apple.com/v1/bundleIdCapabilities", {"data": {
    "type": "bundleIdCapabilities",
    "attributes": {"capabilityType": "APPLE_ID_AUTH", "settings": [
        {"key": "APPLE_ID_AUTH_APP_CONSENT", "options": [{"key": "PRIMARY_APP_CONSENT"}]}]},
    "relationships": {"bundleId": {"data": {"type": "bundleIds", "id": bid}}}}})
print(st, json.dumps(res)[:400])
sys.exit(0 if st in (200, 201) else 1)
