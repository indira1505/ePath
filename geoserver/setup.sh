#!/usr/bin/env bash
# Idempotent: creates the `epath` workspace, a PostGIS store (from backend/.env DATABASE_URL)
# and publishes `charging_stations` through the GeoServer REST API.
set -euo pipefail

cd "$(dirname "$0")"
GS_URL="${GEOSERVER_URL:-http://localhost:8080/geoserver}"
GS_AUTH="admin:${GEOSERVER_ADMIN_PASSWORD:-geoserver}"
WS=epath
STORE=supabase
LAYER=charging_stations

# Parse DATABASE_URL from backend/.env (host, port, db, user, password).
DB_JSON=$(node -e '
  const fs = require("fs");
  const m = fs.readFileSync("../backend/.env", "utf8").match(/^DATABASE_URL=(.+)$/m);
  if (!m) { console.error("DATABASE_URL missing in backend/.env"); process.exit(1); }
  const u = new URL(m[1].trim());
  console.log(JSON.stringify({
    host: u.hostname, port: u.port || "5432", db: u.pathname.slice(1),
    user: decodeURIComponent(u.username), pass: decodeURIComponent(u.password),
  }));')
j() { node -e "console.log(JSON.parse(process.argv[1])[process.argv[2]])" "$DB_JSON" "$1"; }

api() { # method path [json-body]
  curl -sS -u "$GS_AUTH" -X "$1" -H 'Content-Type: application/json' \
    -o /dev/null -w "%{http_code}" ${3:+-d "$3"} "$GS_URL/rest$2"
}
ensure() { # description, exists-path, create-path, body
  if [ "$(api GET "$2")" = 200 ]; then echo "= $1 exists"; return; fi
  code=$(api POST "$3" "$4")
  [[ "$code" =~ ^20 ]] && echo "+ $1 created" || { echo "! $1 failed (HTTP $code)"; exit 1; }
}

echo "Waiting for GeoServer…"
until [ "$(api GET /about/version.json)" = 200 ]; do sleep 3; done

ensure "workspace $WS" "/workspaces/$WS" /workspaces "{\"workspace\":{\"name\":\"$WS\"}}"

STORE_BODY=$(cat <<JSON
{"dataStore":{"name":"$STORE","connectionParameters":{"entry":[
  {"@key":"dbtype","$":"postgis"},
  {"@key":"host","$":"$(j host)"},
  {"@key":"port","$":"$(j port)"},
  {"@key":"database","$":"$(j db)"},
  {"@key":"schema","$":"public"},
  {"@key":"user","$":"$(j user)"},
  {"@key":"passwd","$":"$(j pass)"},
  {"@key":"SSL mode","$":"REQUIRE"},
  {"@key":"Expose primary keys","$":"true"},
  {"@key":"min connections","$":"1"},
  {"@key":"max connections","$":"5"},
  {"@key":"validate connections","$":"true"}
]}}}
JSON
)
ensure "datastore $STORE" "/workspaces/$WS/datastores/$STORE" "/workspaces/$WS/datastores" "$STORE_BODY"

LAYER_BODY=$(cat <<JSON
{"featureType":{"name":"$LAYER","nativeName":"$LAYER","title":"Charging stations","enabled":true,
 "srs":"EPSG:4326","projectionPolicy":"FORCE_DECLARED",
 "nativeBoundingBox":{"minx":20.2,"miny":43.6,"maxx":29.8,"maxy":48.3,"crs":"EPSG:4326"},
 "latLonBoundingBox":{"minx":20.2,"miny":43.6,"maxx":29.8,"maxy":48.3,"crs":"EPSG:4326"}}}
JSON
)
ensure "layer $WS:$LAYER" "/workspaces/$WS/datastores/$STORE/featuretypes/$LAYER" \
  "/workspaces/$WS/datastores/$STORE/featuretypes" "$LAYER_BODY"

echo
echo "WFS: $GS_URL/$WS/ows?service=WFS&version=2.0.0&request=GetFeature&typeNames=$WS:$LAYER&count=1&outputFormat=application/json"
