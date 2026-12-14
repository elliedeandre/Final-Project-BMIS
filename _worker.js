const FIELDS = "NAME,B01003_001E,B25003_001E,B25003_003E";
const LOCAL_COUNTIES = [
  { state: "53", county: "063" },
  { state: "16", county: "055" }
];

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "public, max-age=1800"
    }
  });
}

async function fetchACS(year, geography, apiKey) {
  const url = new URL("https://api.census.gov/data/" + year + "/acs/acs5");
  url.searchParams.set("get", FIELDS);
  if (geography === "all") {
    url.searchParams.set("for", "county:*");
    url.searchParams.set("in", "state:*");
  } else {
    url.searchParams.set("for", "county:" + geography.county);
    url.searchParams.set("in", "state:" + geography.state);
  }
  if (!apiKey) throw new Error("The Census API key is missing. Add CENSUS_API_KEY in Cloudflare Pages → Settings → Variables and Secrets.");
  url.searchParams.set("key", apiKey);
  const response = await fetch(url.toString());
  const responseText = await response.text();
  let rows;
  try { rows = JSON.parse(responseText); }
  catch (_) {
    const reason = response.url && response.url.includes("missing_key") ? "The Census Bureau says the API key is missing." : response.url && response.url.includes("invalid_key") ? "The Census Bureau says the API key is invalid." : "The Census Bureau returned a non-JSON response (HTTP " + response.status + ").";
    throw new Error(reason + " Check the CENSUS_API_KEY secret in Cloudflare.");
  }
  if (!response.ok) throw new Error("Census API request failed (" + response.status + ").");
  if (!Array.isArray(rows) || rows.length < 2) throw new Error("Census API returned no county records.");
  const headers = rows[0];
  return rows.slice(1).map(row => {
    const item = Object.fromEntries(headers.map((key, i) => [key, row[i]]));
    return {
      id: (item.state || "") + (item.county || ""),
      name: item.NAME,
      population: Number(item.B01003_001E),
      occupied: Number(item.B25003_001E),
      renters: Number(item.B25003_003E)
    };
  });
}

function compare(currentRows, oldRows) {
  const oldById = new Map(oldRows.map(row => [row.id, row]));
  return currentRows.map(current => {
    const old = oldById.get(current.id);
    if (!old || !Number.isFinite(current.population) || !Number.isFinite(old.population) || old.population <= 0) return null;
    return {
      name: current.name,
      population2024: current.population,
      population2020: old.population,
      populationChangePct: ((current.population - old.population) / old.population) * 100,
      occupied2024: current.occupied,
      renterSharePct: current.occupied > 0 ? current.renters / current.occupied * 100 : 0
    };
  }).filter(Boolean);
}

async function marketSnapshot(url, env) {
  const scope = url.searchParams.get("scope") || "nationwide";
  const location = (url.searchParams.get("location") || "").toLowerCase();
  const build = url.searchParams.get("build") || "Unspecified project";
  const radius = Number(url.searchParams.get("radius") || "25");
  if (scope === "specific") {
    if (!/(spokane|coeur|cda|kootenai|post falls|hayden|liberty lake)/.test(location)) {
      return json({ error: "The initial local search supports Spokane County, WA and Kootenai County, ID." }, 400);
    }
    const [oldGroups, currentGroups] = await Promise.all([
      Promise.all(LOCAL_COUNTIES.map(c => fetchACS(2020, c, env.CENSUS_API_KEY))),
      Promise.all(LOCAL_COUNTIES.map(c => fetchACS(2024, c, env.CENSUS_API_KEY)))
    ]);
    return json({
      title: "Spokane–Coeur d’Alene regional market snapshot",
      scope,
      build,
      requestedRadiusMiles: radius,
      geographyNote: "County-level ACS estimates for Spokane County, WA and Kootenai County, ID. The selected radius is context only and is not a geographic filter.",
      results: compare(currentGroups.flat(), oldGroups.flat())
    });
  }
  const [oldRows, currentRows] = await Promise.all([fetchACS(2020, "all", env.CENSUS_API_KEY), fetchACS(2024, "all", env.CENSUS_API_KEY)]);
  const results = compare(currentRows, oldRows)
    .filter(row => row.population2024 >= 50000)
    .sort((a, b) => b.populationChangePct - a.populationChangePct)
    .slice(0, 15);
  return json({
    title: "Nationwide county growth signals",
    scope: "nationwide",
    build,
    geographyNote: "Top 15 counties by percentage population change between 2020 and 2024 ACS 5-year estimates, limited to counties with at least 50,000 residents.",
    results
  });
}


const PROPERTY_SOURCES = {
  spokane: {
    parcel: "https://gismo.spokanecounty.org/arcgis/rest/services/ISDSDE/LandCapacityAnalysis/MapServer/0",
    zoning: "https://gismo.spokanecounty.org/arcgis/rest/services/BPPublic/CommonLayersBPPublic/MapServer/17"
  },
  kootenai: {
    parcel: "https://map.kcgov.us/arcgis/rest/services/ASSR_Dynamic_Layers_gisapp2022/MapServer/9",
    zoning: "https://map.kcgov.us/arcgis/rest/services/ASSR_Dynamic_Layers_gisapp2022/MapServer/28"
  }
};

async function fetchPropertyJson(url) {
  const response = await fetch(url.toString(), { headers: { accept: "application/json" } });
  const raw = await response.text();
  let data;
  try { data = JSON.parse(raw); }
  catch (_) { throw new Error("A public geocoder or county GIS service returned an unexpected response (HTTP " + response.status + ")."); }
  if (!response.ok || data.error) throw new Error(data.error && data.error.message ? data.error.message : "A public property-data source returned HTTP " + response.status + ".");
  return data;
}

async function censusGeocode(address) {
  const url = new URL("https://geocoding.geo.census.gov/geocoder/geographies/onelineaddress");
  url.searchParams.set("address", address);
  url.searchParams.set("benchmark", "Public_AR_Current");
  url.searchParams.set("vintage", "Current_Current");
  url.searchParams.set("format", "json");
  const data = await fetchPropertyJson(url);
  const match = data.result && data.result.addressMatches && data.result.addressMatches[0];
  if (!match || !match.coordinates || !match.geographies) return null;
  const county = (match.geographies.Counties || [])[0];
  return {
    x: Number(match.coordinates.x),
    y: Number(match.coordinates.y),
    matchedAddress: match.matchedAddress,
    countyName: county && county.NAME || "",
    countyFips: county && county.COUNTY || "",
    stateFips: county && county.STATE || ""
  };
}

async function countyPointQuery(layerUrl, point) {
  const url = new URL(layerUrl + "/query");
  url.searchParams.set("f", "json");
  url.searchParams.set("where", "1=1");
  url.searchParams.set("geometry", JSON.stringify({ x: point.x, y: point.y, spatialReference: { wkid: 4326 } }));
  url.searchParams.set("geometryType", "esriGeometryPoint");
  url.searchParams.set("inSR", "4326");
  url.searchParams.set("spatialRel", "esriSpatialRelIntersects");
  url.searchParams.set("outFields", "*");
  url.searchParams.set("returnGeometry", "false");
  url.searchParams.set("resultRecordCount", "1");
  url.searchParams.set("distance", "30");
  url.searchParams.set("units", "esriSRUnit_Meter");
  const data = await fetchPropertyJson(url);
  return data.features && data.features[0] && data.features[0].attributes || null;
}

function pickField(obj, keys) {
  if (!obj) return null;
  for (const key of keys) if (obj[key] !== null && obj[key] !== undefined && obj[key] !== "") return obj[key];
  return null;
}

function clamp(n,min=0,max=100){return Math.max(min,Math.min(max,n));}
function lotFitScore(acres, buildType){
 const a=Number(acres); if(!Number.isFinite(a)||a<=0)return null;
 const t=(buildType||"").toLowerCase(); let low=.15,ideal=.25,high=.75;
 if(t.includes("duplex")){low=.15;ideal=.25;high=.6;}
 else if(t.includes("town")){low=.2;ideal=.4;high=1.25;}
 else if(t.includes("multi")){low=.5;ideal=1;high=3;}
 else if(t.includes("single")){low=.1;ideal=.2;high=.75;}
 if(a<low)return clamp(35+(a/low)*30);
 if(a<=ideal)return clamp(65+(a-low)/(ideal-low)*35);
 if(a<=high)return 100;
 return clamp(100-(a-high)*5);
}
function buildAutomaticEvaluation(parcel,market,buildType,zoning){
 const components=[];
 const fit=lotFitScore(parcel&&parcel.acreage,buildType);
 if(fit!==null)components.push({id:"lot",label:"Lot-size fit",score:Math.round(fit),weight:50,detail:"Broad early-screening acreage range for "+(buildType||"the selected build type")+"; not a zoning or engineering determination."});
 if(market&&Number.isFinite(market.populationChangePct))components.push({id:"market",label:"County population momentum",score:clamp(Math.round(50+market.populationChangePct*8)),weight:30,detail:"County population changed "+market.populationChangePct.toFixed(1)+"% between 2020 and 2024 ACS 5-year estimates."});
 if(parcel&&parcel.vacantLand!==null&&parcel.vacantLand!==undefined){const vacant=String(parcel.vacantLand).toUpperCase();components.push({id:"vacant",label:"Vacant-land status",score:["Y","YES","1","TRUE"].includes(vacant)?100:50,weight:20,detail:["Y","YES","1","TRUE"].includes(vacant)?"County assessor marks this parcel as vacant land.":"County assessor does not mark this parcel as vacant; confirm existing improvements and intended redevelopment."});}
 const weight=components.reduce((s,c)=>s+c.weight,0);
 const score=weight?Math.round(components.reduce((s,c)=>s+c.score*c.weight,0)/weight):null;
 return {score,components,buildType:buildType||"Unspecified",zoningStatus:(zoning&&(zoning.code||typeof zoning==="string"))?"Zoning record found; permitted use not interpreted":"Zoning not verified",confidence:components.length>=2?"Moderate":"Limited",limitations:["Lot-size ranges are screening assumptions, not code minimums or proof a project fits.","Population growth is county-wide and does not prove demand at this address.","Zoning compatibility, setbacks, utilities, access, slope, hazards, comparable sales and construction costs are not yet scored."]};
}
async function propertyResearch(url, env) {
  const address = (url.searchParams.get("address") || "").trim();
  if (address.length < 6 || address.length > 250) return json({ error: "Enter a complete street address to research." }, 400);
  const buildType=url.searchParams.get("buildType")||"Undecided";
  const askingPrice=Number(url.searchParams.get("askingPrice")||0)||null;
  const point = await censusGeocode(address);
  if (!point) return json({ error: "The Census address matcher could not locate that address. Check the street number, street name, city, and ZIP code." }, 404);
  let countyKey = null;
  if (point.stateFips === "53" && point.countyFips === "063") countyKey = "spokane";
  if (point.stateFips === "16" && point.countyFips === "055") countyKey = "kootenai";
  if (!countyKey) return json({ error: "This address geocoded to " + (point.countyName || "a different county") + ". This version supports Spokane County, WA and Kootenai County, ID only.", matchedAddress: point.matchedAddress }, 422);
  const source = PROPERTY_SOURCES[countyKey];
  const parcel = await countyPointQuery(source.parcel, point);
  let zoning = null;
  try { zoning = await countyPointQuery(source.zoning, point); } catch (_) { zoning = null; }
  let market=null;
  try {
    const geography={state:point.stateFips,county:point.countyFips};
    const [oldRows,currentRows]=await Promise.all([fetchACS(2020,geography,env.CENSUS_API_KEY),fetchACS(2024,geography,env.CENSUS_API_KEY)]);
    const old=oldRows[0],current=currentRows[0];
    if(old&&current&&old.population>0)market={population2020:old.population,population2024:current.population,populationChangePct:(current.population-old.population)/old.population*100,occupiedHomes:current.occupied,renterSharePct:current.occupied?current.renters/current.occupied*100:null,source:"U.S. Census ACS 5-year estimates (2020 and 2024)"};
  } catch (_) { market=null; }
  if (!parcel) {
    const evaluation=buildAutomaticEvaluation(null,market,buildType,zoning);
    return json({matchedAddress:point.matchedAddress,county:point.countyName,countyKey,parcelFound:false,zoningFound:Boolean(zoning),parcel:null,zoning:zoning||null,market,automaticEvaluation:evaluation,sources:{address:"U.S. Census Geocoder",parcel:source.parcel,zoning:source.zoning},note:"Address located, but the county parcel layer did not return a parcel. The score uses only available county market data; parcel-specific fit is unavailable."});
  }
  const details = countyKey === "kootenai" ? {
    parcelId: pickField(parcel, ["PIN", "PID", "Serial"]),
    situsAddress: pickField(parcel, ["Loc_Addr", "Addr1"]),
    city: pickField(parcel, ["Loc_City", "City"]),
    acreage: pickField(parcel, ["Acres"]),
    assessedValue: pickField(parcel, ["Net_Val", "Ex_Value", "Gross_Val"]),
    parcelZoning: pickField(parcel, ["ZONING"])
  } : {
    parcelId: pickField(parcel, ["PID_NUM", "PARCEL", "ParcelID", "PIN"]),
    situsAddress: pickField(parcel, ["site_address", "FULLADDR", "SITE_ADDRESS"]),
    city: pickField(parcel, ["site_city", "CITY", "City"]),
    acreage: pickField(parcel, ["acreage", "ACREAGE", "Acres"]),
    assessedValue: pickField(parcel, ["assessed_amt", "AssessedValue", "TOTAL_VALUE", "TotalValue"]),
    landValue: pickField(parcel, ["land_value"]),
    vacantLand: pickField(parcel, ["vacant_land_flag"]),
    propertyUse: pickField(parcel, ["prop_use_desc"]),
    soilId: pickField(parcel, ["soil_id"]),
    parcelZoning: pickField(parcel, ["ZONING", "ZONECLASS", "ZONEDESC"])
  };
  const evaluation=buildAutomaticEvaluation(details,market,buildType,zoning||details.parcelZoning);
  return json({
    matchedAddress: point.matchedAddress, county: point.countyName, countyKey, buildType, askingPrice,
    parcelFound: true, zoningFound: Boolean(zoning || details.parcelZoning), parcel: details, market, automaticEvaluation:evaluation,
    zoning: zoning ? {
      code: pickField(zoning, ["ZONECLASS", "ZONING", "ZONE", "ZONING_CODE", "ZoneCode", "ZONE_NAME"]),
      description: pickField(zoning, ["ZONEDESC", "ZONE_DESC", "DESCRIPTION", "ZoneLabel", "LABEL"])
    } : null,
    sources: { address: "U.S. Census Geocoder", parcel: source.parcel, zoning: source.zoning },
    note: "County GIS records are informational. Confirm parcel identity, zoning, assessed values, allowed uses, and development requirements with the county before making a purchase or design decision."
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/property-research" && request.method === "GET") {
      try {
        return await propertyResearch(url, env);
      } catch (error) {
        return json({ error: error && error.message ? error.message : "Unable to retrieve county property records." }, 502);
      }
    }
    if (url.pathname === "/api/market-snapshot" && request.method === "GET") {
      try {
        return await marketSnapshot(url, env);
      } catch (error) {
        return json({ error: error && error.message ? error.message : "Unable to retrieve Census data." }, 502);
      }
    }
    return env.ASSETS.fetch(request);
  }
};
