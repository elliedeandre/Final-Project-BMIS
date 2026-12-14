const SOURCES = {
  spokane: {
    parcel: "https://gismo.spokanecounty.org/arcgis/rest/services/OpenData/Property/MapServer/2",
    zoning: "https://gismo.spokanecounty.org/arcgis/rest/services/OpenData/Planning/MapServer/0"
  },
  kootenai: {
    parcel: "https://map.kcgov.us/arcgis/rest/services/ASSR_Dynamic_Layers_gisapp2022/MapServer/9",
    zoning: "https://map.kcgov.us/arcgis/rest/services/ASSR_Dynamic_Layers_gisapp2022/MapServer/28"
  }
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" }
  });
}

async function getJson(url) {
  const response = await fetch(url, { headers: { accept: "application/json" } });
  if (!response.ok) throw new Error("A public property-data source returned HTTP " + response.status);
  const data = await response.json();
  if (data.error) throw new Error(data.error.message || "A county GIS query failed.");
  return data;
}

async function geocode(address) {
  const url = new URL("https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress");
  url.searchParams.set("address", address);
  url.searchParams.set("benchmark", "Public_AR_Current");
  url.searchParams.set("vintage", "Current_Current");
  url.searchParams.set("format", "json");
  const data = await getJson(url);
  const match = data.result?.addressMatches?.[0];
  if (!match?.coordinates || !match?.geographies) return null;
  const county = (match.geographies["Counties"] || [])[0];
  return { x: Number(match.coordinates.x), y: Number(match.coordinates.y), matchedAddress: match.matchedAddress, countyName: county?.NAME || "", countyFips: county?.COUNTY || "", stateFips: county?.STATE || "" };
}

async function queryPoint(layerUrl, point, outFields) {
  const url = new URL(layerUrl + "/query");
  url.searchParams.set("f", "json");
  url.searchParams.set("where", "1=1");
  url.searchParams.set("geometry", JSON.stringify({ x: point.x, y: point.y, spatialReference: { wkid: 4326 } }));
  url.searchParams.set("geometryType", "esriGeometryPoint");
  url.searchParams.set("inSR", "4326");
  url.searchParams.set("spatialRel", "esriSpatialRelIntersects");
  url.searchParams.set("outFields", outFields);
  url.searchParams.set("returnGeometry", "false");
  url.searchParams.set("resultRecordCount", "1");
  const data = await getJson(url);
  return data.features?.[0]?.attributes || null;
}

function firstValue(obj, keys) {
  if (!obj) return null;
  for (const key of keys) {
    const value = obj[key];
    if (value !== null && value !== undefined && value !== "") return value;
  }
  return null;
}

export async function onRequestGet({ request }) {
  const url = new URL(request.url);
  const address = (url.searchParams.get("address") || "").trim();
  if (address.length < 6 || address.length > 250) return json({ error: "Enter a complete street address to research." }, 400);

  try {
    const point = await geocode(address);
    if (!point) return json({ error: "The Census address matcher could not locate that address. Check the street number, street name, city, and ZIP code." }, 404);

    let countyKey = null;
    if (point.stateFips === "53" && point.countyFips === "063") countyKey = "spokane";
    if (point.stateFips === "16" && point.countyFips === "055") countyKey = "kootenai";
    if (!countyKey) return json({ error: "This address geocoded to " + (point.countyName || "a different county") + ". This first version supports Spokane County, WA and Kootenai County, ID only.", matchedAddress: point.matchedAddress }, 422);

    const source = SOURCES[countyKey];
    const [parcel, zoning] = await Promise.all([
      queryPoint(source.parcel, point, "*"),
      queryPoint(source.zoning, point, "*").catch(() => null)
    ]);

    if (!parcel) return json({
      matchedAddress: point.matchedAddress,
      county: point.countyName,
      countyKey,
      parcelFound: false,
      zoningFound: Boolean(zoning),
      parcel: null,
      zoning: zoning || null,
      sources: { address: "U.S. Census Geocoder", parcel: source.parcel, zoning: source.zoning },
      note: "The address was located, but the county parcel layer did not return a parcel at that point. Verify the parcel directly with the county."
    });

    const details = countyKey === "kootenai"
      ? {
          parcelId: firstValue(parcel, ["PIN", "PID", "Serial"]),
          situsAddress: firstValue(parcel, ["Loc_Addr", "Addr1"]),
          city: firstValue(parcel, ["Loc_City", "City"]),
          acreage: firstValue(parcel, ["Acres"]),
          assessedValue: firstValue(parcel, ["Net_Val", "Ex_Value", "Gross_Val"]),
          parcelZoning: firstValue(parcel, ["ZONING"])
        }
      : {
          parcelId: firstValue(parcel, ["PID_NUM", "PARCEL", "ParcelID", "PIN"]),
          situsAddress: firstValue(parcel, ["site_address", "FULLADDR", "SITE_ADDRESS"]),
          city: firstValue(parcel, ["CITY", "City"]),
          acreage: firstValue(parcel, ["acreage", "ACREAGE", "Acres"]),
          assessedValue: firstValue(parcel, ["AssessedValue", "TOTAL_VALUE", "TotalValue"]),
          parcelZoning: firstValue(parcel, ["ZONING", "ZONECLASS", "ZONEDESC"])
        };

    return json({
      matchedAddress: point.matchedAddress,
      county: point.countyName,
      countyKey,
      parcelFound: true,
      zoningFound: Boolean(zoning || details.parcelZoning),
      parcel: details,
      zoning: zoning ? {
        code: firstValue(zoning, ["ZONECLASS", "ZONING", "ZONE", "ZONING_CODE", "ZoneCode"]),
        description: firstValue(zoning, ["ZONEDESC", "ZONE_DESC", "DESCRIPTION", "ZoneLabel"])
      } : null,
      sources: { address: "U.S. Census Geocoder", parcel: source.parcel, zoning: source.zoning },
      note: "County GIS records are informational. Confirm parcel identity, zoning, allowed uses, assessed values, and development requirements with the county before making a purchase or design decision."
    });
  } catch (error) {
    return json({ error: error.message || "Unable to retrieve county property records." }, 502);
  }
}
