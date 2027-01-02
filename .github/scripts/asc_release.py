"""App Store Connect release helper.
status: print version 3.0.0, its build, recent builds and review submissions.
submit: attach the given build to 3.0.0 and (re)submit it for App Review."""
import json, os, sys, time, urllib.request, urllib.error
import jwt

APP = "6758142686"; VERSION = "3.0.0"
mode = sys.argv[1]; want = sys.argv[2] if len(sys.argv) > 2 else None
key = os.environ["APP_STORE_CONNECT_PRIVATE_KEY"]
tok = jwt.encode({"iss": os.environ["APP_STORE_CONNECT_ISSUER_ID"], "iat": int(time.time()), "exp": int(time.time()) + 1100,
                  "aud": "appstoreconnect-v1"}, key, algorithm="ES256",
                 headers={"kid": os.environ["APP_STORE_CONNECT_KEY_IDENTIFIER"], "typ": "JWT"})
B = "https://api.appstoreconnect.apple.com"

def api(method, path, body=None):
    req = urllib.request.Request(B + path, method=method, data=json.dumps(body).encode() if body else None,
                                 headers={"Authorization": f"Bearer {tok}", "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req) as r:
            raw = r.read(); return r.status, (json.loads(raw) if raw else {})
    except urllib.error.HTTPError as e:
        raw = e.read(); return e.code, (json.loads(raw) if raw else {})

def must(res, what):
    st, body = res
    if st >= 300: print(f"FAILED {what}: {st} {json.dumps(body)[:900]}"); sys.exit(1)
    print(f"OK {what} ({st})"); return body

v = must(api("GET", f"/v1/apps/{APP}/appStoreVersions?filter[platform]=IOS&filter[versionString]={VERSION}&include=build"), "find version")
ver = v["data"][0]; vid = ver["id"]
print("version", VERSION, "state:", ver["attributes"].get("appStoreState"), ver["attributes"].get("appVersionState"), "release:", ver["attributes"].get("releaseType"))
cur = [i for i in v.get("included", []) if i["type"] == "builds"]
print("attached build:", cur[0]["attributes"]["version"] if cur else None)
b = must(api("GET", f"/v1/builds?filter[app]={APP}&sort=-uploadedDate&limit=6&fields[builds]=version,processingState,usesNonExemptEncryption,uploadedDate"), "list builds")
for x in b["data"]:
    a = x["attributes"]; print("  build", a["version"], a["processingState"], "encryption:", a.get("usesNonExemptEncryption"), a["uploadedDate"])
subs = must(api("GET", f"/v1/apps/{APP}/reviewSubmissions?filter[platform]=IOS&limit=5"), "list submissions")
for s in subs["data"]:
    print("  submission", s["id"], s["attributes"].get("state"), s["attributes"].get("submittedDate"))

if mode == "resubmit":
    # Take the waiting submission back (developer removal), so a newer build can be attached.
    for sub in subs["data"]:
        if sub["attributes"].get("state") in ("WAITING_FOR_REVIEW", "READY_FOR_REVIEW", "UNRESOLVED_ISSUES"):
            st, body = api("PATCH", f"/v1/reviewSubmissions/{sub['id']}", {"data": {"type": "reviewSubmissions", "id": sub["id"], "attributes": {"canceled": True}}})
            print("cancel submission", sub["id"], st, [e.get("detail") for e in body.get("errors", [])])
    for _ in range(30):
        st, cur = api("GET", f"/v1/apps/{APP}/reviewSubmissions?filter[platform]=IOS&limit=5")
        states = [x["attributes"].get("state") for x in cur.get("data", [])]
        print("submission states:", states)
        if "CANCELING" not in states and "WAITING_FOR_REVIEW" not in states:
            break
        time.sleep(20)
    subs = cur
    mode = "submit"
if mode == "fix-urls":
    NEW_PRIVACY = "https://www.ecotechnologiesgroup.com/privacy-policy/"
    st, infos = api("GET", f"/v1/apps/{APP}/appInfos")
    for inf in infos.get("data", []):
        st, il = api("GET", f"/v1/appInfos/{inf['id']}/appInfoLocalizations")
        for x in il.get("data", []):
            st, body = api("PATCH", f"/v1/appInfoLocalizations/{x['id']}", {"data": {"type": "appInfoLocalizations", "id": x["id"], "attributes": {"privacyPolicyUrl": NEW_PRIVACY}}})
            print("privacy url", inf["attributes"].get("appStoreState"), st, [e.get("detail") for e in body.get("errors", [])])
    st, loc = api("GET", f"/v1/appStoreVersions/{vid}/appStoreVersionLocalizations")
    for l in loc.get("data", []):
        st, body = api("PATCH", f"/v1/appStoreVersionLocalizations/{l['id']}", {"data": {"type": "appStoreVersionLocalizations", "id": l["id"], "attributes": {"marketingUrl": "https://www.ecotechnologiesgroup.com/eco-app/", "supportUrl": "https://www.ecotechnologiesgroup.com/support/"}}})
        print("support/marketing urls", st, [e.get("detail") for e in body.get("errors", [])])
        d = l["attributes"].get("description") or ""
        nd = d.replace(" Earnings come from ECO's ad-revenue pool, so the rate can change.", " The earning rate can change.")
        if nd != d:
            st, body = api("PATCH", f"/v1/appStoreVersionLocalizations/{l['id']}", {"data": {"type": "appStoreVersionLocalizations", "id": l["id"], "attributes": {"description": nd}}})
            print("description", st, [e.get("detail") for e in body.get("errors", [])])
        else:
            print("description unchanged")
    sys.exit(0)
if mode == "audit":
    # Public listing text only (no review notes or demo account).
    st, loc = api("GET", f"/v1/appStoreVersions/{vid}/appStoreVersionLocalizations")
    for l in loc.get("data", []):
        a = l["attributes"]
        print("LOCALE", a.get("locale"), "| support:", a.get("supportUrl"), "| marketing:", a.get("marketingUrl"))
        print("KEYWORDS", a.get("keywords"))
        print("PROMO", a.get("promotionalText"))
        print("DESCRIPTION<<", (a.get("description") or "").replace("\n", " / "), ">>")
        print("WHATSNEW", a.get("whatsNew"))
    st, infos = api("GET", f"/v1/apps/{APP}/appInfos")
    for inf in infos.get("data", []):
        st, il = api("GET", f"/v1/appInfos/{inf['id']}/appInfoLocalizations")
        for x in il.get("data", []):
            a = x["attributes"]; print("APPINFO", inf["attributes"].get("appStoreState"), a.get("locale"), "| name:", a.get("name"), "| subtitle:", a.get("subtitle"), "| privacy:", a.get("privacyPolicyUrl"))
    print("COPYRIGHT", ver["attributes"].get("copyright"))
    sys.exit(0)
if mode != "submit":
    sys.exit(0)
build = next((x for x in b["data"] if x["attributes"]["version"] == want), None)
if not build: print("build", want, "not found"); sys.exit(1)
if build["attributes"]["processingState"] != "VALID": print("build", want, "still", build["attributes"]["processingState"]); sys.exit(2)
if build["attributes"].get("usesNonExemptEncryption") is None:
    must(api("PATCH", f"/v1/builds/{build['id']}", {"data": {"type": "builds", "id": build["id"], "attributes": {"usesNonExemptEncryption": False}}}), "export compliance: no non-exempt encryption")
must(api("PATCH", f"/v1/appStoreVersions/{vid}/relationships/build", {"data": {"type": "builds", "id": build["id"]}}), f"attach build {want} to {VERSION}")
open_sub = next((s for s in subs["data"] if s["attributes"].get("state") in ("UNRESOLVED_ISSUES", "READY_FOR_REVIEW")), None)
if not open_sub:
    open_sub = must(api("POST", "/v1/reviewSubmissions", {"data": {"type": "reviewSubmissions", "attributes": {"platform": "IOS"},
        "relationships": {"app": {"data": {"type": "apps", "id": APP}}}}}), "create submission")["data"]
    must(api("POST", "/v1/reviewSubmissionItems", {"data": {"type": "reviewSubmissionItems", "relationships": {
        "reviewSubmission": {"data": {"type": "reviewSubmissions", "id": open_sub["id"]}},
        "appStoreVersion": {"data": {"type": "appStoreVersions", "id": vid}}}}}), "add version to submission")
st, items = api("GET", f"/v1/reviewSubmissions/{open_sub['id']}/items")
for it in items.get("data", []):
    if it["attributes"].get("state") == "REJECTED":
        print("resolve rejected item:", api("PATCH", f"/v1/reviewSubmissionItems/{it['id']}",
              {"data": {"type": "reviewSubmissionItems", "id": it["id"], "attributes": {"resolved": True}}})[0])
time.sleep(20)
for attempt in range(4):
    st, body = api("PATCH", f"/v1/reviewSubmissions/{open_sub['id']}", {"data": {"type": "reviewSubmissions", "id": open_sub["id"], "attributes": {"submitted": True}}})
    if st < 300: print("OK submit for App Review", st); break
    print(f"attempt {attempt+1}: {st}", [e.get("detail") for e in body.get("errors", [])])
    time.sleep(60)
else:
    st, items = api("GET", f"/v1/reviewSubmissions/{open_sub['id']}/items")
    st, items = api("GET", f"/v1/reviewSubmissions/{open_sub['id']}/items")
    print("submission item states:", [i["attributes"].get("state") for i in items.get("data", [])]); sys.exit(1)
print("SUBMITTED build", want)
