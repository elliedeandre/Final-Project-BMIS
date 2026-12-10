const FIELDS = "NAME,B01003_001E,B25003_001E,B25003_002E,B25003_003E";
const LOCAL_COUNTIES = [
  { name: "Spokane County, Washington", state: "53", county: "063" },
  { name: "Kootenai County, Idaho", state: "16", county: "055" }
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

async function fetchACS(year, apiKey, geography) {
  const url = new URL(`https://api.census.gov/data/${year}/acs/acs5`);
  url.searchParams.set("get", FIELDS);
  url.searchParams.set("for", geography === "all" ? "county:*" : `county:${geography.county}`);
  if (geography !== "all") url.searchParams.set("in", `state:${geography.state}`);
  else url.searchParams.set("in", "state:*");
  url.searchParams.set("key", apiKey);

  const response = await fetch(url.toString());
  if (!response.ok) throw new Error(`Census API request failed (${response.status})`);
  const rows = await response.json();
  if (!Array.isArray(rows) || rows.length < 2) throw new Error("Census API returned no county records.");
  const headers = rows[0];
  return rows.slice(1).map(row => {
    const item = Object.fromEntries(headers.map((h, i) => [h, row[i]]));
    const state = item.state || "";
    const county = item.county || "";
    return {
      id: state + county,
      name: item.NAME,
      population: Number(item.B01003_001E),
      occupied: Number(item.B25003_001E),
      owners: Number(item.B25003_002E),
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
      renterSharePct: current.occupied > 0 ? (current.renters / current.occupied) * 100 : 0
    };
  }).filter(Boolean);
}

export async function onRequestGet({ request, env }) {
  if (!env.CENSUS_API_KEY) {
    return json({
      error: "The secure Census API key is not configured. Add CENSUS_API_KEY to the Cloudflare Pages environment variables."
    }, 503);
  }

  const url = new URL(request.url);
  const scope = url.searchParams.get("scope") || "nationwide";
  const location = (url.searchParams.get("location") || "").toLowerCase();
  const build = url.searchParams.get("build") || "Unspecified project";
  const radius = url.searchParams.get("radius") || "25";

  try {
    if (scope === "specific") {
      if (!/(spokane|coeur|cda|kootenai|post falls|hayden|liberty lake)/.test(location)) {
        return json({
          error: "The first regional connector supports Spokane County, WA and Kootenai County, ID. Other local markets need a location-to-county connector."
        }, 400);
      }
      const [oldRows, currentRows] = await Promise.all([
        Promise.all(LOCAL_COUNTIES.map(c => fetchACS(2020, env.CENSUS_API_KEY, c))),
        Promise.all(LOCAL_COUNTIES.map(c => fetchACS(2024, env.CENSUS_API_KEY, c)))
      ]);
      const results = compare(currentRows.flat(), oldRows.flat());
      return json({
        title: "Spokane–Coeur d’Alene regional market snapshot",
        scope,
        location,
        build,
        requestedRadiusMiles: Number(radius),
        geographyNote: "County-level estimates; the requested radius is not a geographic filter.",
        results
      });
    }

    const [oldRows, currentRows] = await Promise.all([
      fetchACS(2020, env.CENSUS_API_KEY, "all"),
      fetchACS(2024, env.CENSUS_API_KEY, "all")
    ]);
    const results = compare(currentRows, oldRows)
      .filter(row => row.population2024 >= 50000)
      .sort((a, b) => b.populationChangePct - a.populationChangePct)
      .slice(0, 15);

    return json({
      title: "Nationwide county growth signals",
      scope: "nationwide",
      build,
      geographyNote: "Top 15 counties by percentage population change between 2020 and 2024 ACS 5-year estimates, limited to counties with at least 50,000 residents in 2024.",
      results
    });
  } catch (error) {
    return json({ error: error.message || "Unable to retrieve Census data." }, 502);
  }
}
