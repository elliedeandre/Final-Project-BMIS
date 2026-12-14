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
  // Census API keys are optional for low-volume public-data requests.
  // Add a key when available to increase the API request allowance.
  if (apiKey) url.searchParams.set("key", apiKey);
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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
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
