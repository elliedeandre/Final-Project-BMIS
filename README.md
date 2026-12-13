# Where to Build Next?

**Where to Build Next?** is a monochrome, architecture-inspired web app concept for builders and contractors who need to compare land opportunities and assess whether a site may be suitable for a planned home.

## The problem

Finding good land is more complicated than finding an affordable listing. A lot may look attractive, but builders need to investigate zoning, parcel conditions, access, utilities, local housing demand, comparable sales, and project affordability. That information is often scattered across listing sites, county records, planning departments, and market reports. Missing an important issue can turn an apparently good opportunity into an expensive mistake.

## The app

The project is an interactive browser-based prototype with a modern black-and-white architectural interface.

### [Launch Where to Build Next?](index.html)

The app currently lets users:

- Add a property with its name/address, location, asking price, lot size, and planned home type.
- Rate six evaluation categories from 1 to 5.
- Calculate a weighted score out of 100.
- Save multiple property evaluations in the browser.
- Search and compare saved properties.
- Use the Growth Scout to add and rank candidate neighborhoods based on buyer/renter interest, transportation investment, jobs, development activity, relative affordability, and amenities.
- Use the Opportunity Finder for a nationwide market scan or a Spokane–Coeur d’Alene regional search, with a selected building type and radius shown as context.
- Choose the intended project type for location research: duplex, single-family house, apartment building, townhouse, condo, mixed-use building, or a custom project.
- Record a major infrastructure project, its status, research source, date checked, and notes for each area.
- Open a property report with its score breakdown and due-diligence checklist.
- Edit or delete saved evaluations.

The six categories are land/site condition (20%), zoning/buildability (20%), housing demand (20%), comparable sales (20%), affordability (15%), and location/amenities (5%).

## Live market-data connector (first release)

The Opportunity Finder calls a same-origin Cloudflare Pages Worker (`_worker.js`), which retrieves public Census ACS data server-side and returns JSON to the browser. This avoids browser cross-origin restrictions and does not require a Census API key.

- **Nationwide mode:** compares U.S. counties using 2020 and 2024 ACS 5-year population estimates, then returns the 15 highest percentage-growth counties among counties with at least 50,000 residents.
- **Specific-location mode (initial coverage):** compares Spokane County, WA and Kootenai County, ID for Spokane–Coeur d’Alene searches.
- **Building type:** is included in the search context. The Census data does not estimate demand or zoning suitability separately for duplexes, houses, apartments, or other building types.
- **Public listing discovery:** the finder creates Google search links for Zillow, Realtor.com, and broader public land-listing results. Users open the original provider pages to see current photos, prices, availability, and listing details. The app does not scrape, store, or republish listing content or photos.
- **Public due diligence:** location-specific search links help users find county parcel/zoning GIS, nearby groceries/schools/parks, and transportation improvement projects. IRS and Census migration-data sources are linked for population movement research. These are research links, not automated parcel-level determinations.
- **Coverage and radius:** the first local data connector still supports Spokane County, WA and Kootenai County, ID only. The radius is recorded for context but is not applied as a geographic filter.
- **Housing context:** includes occupied housing and renter share. These are descriptive indicators, not a forecast of rentability or resale.
- **Geographic limits:** ACS results are county-level. A selected radius is recorded but does not filter the Census geography. This connector does not identify vacant lots or recommend specific parcels.

### Deployment requirement

The API function runs on **Cloudflare Pages**, not GitHub Pages. To enable it:

1. A Census API key is optional for this low-volume prototype. If you have one, it can be stored as a Cloudflare Pages environment variable named `CENSUS_API_KEY`.
2. Create a Cloudflare Pages project connected to this GitHub repository. Use the repository root as the project root, leave the build command blank, and set the output directory to the repository root (usually `/` or `.`, depending on the Cloudflare setup screen).
3. If configured, keep `CENSUS_API_KEY` server-side; do not put the key in `index.html`.
4. Redeploy. The browser calls `/api/market-snapshot`, and the Pages Function queries the Census API.

If the app is opened through GitHub Pages or directly as a local file, the server-side endpoint will not run. The finder displays an availability message rather than fabricating data.

### Data sources and next integrations

- [Census ACS API documentation](https://www.census.gov/programs-surveys/acs/data/data-via-api.html) — county population and housing context.
- [Spokane County SCOUT](https://cp.spokanecounty.org/scout/map/) — parcel, zoning, sales, and planning layers for manual parcel verification.
- [City of Spokane permit activity](https://my.spokanecity.org/opendata/gis/permits/) — up to three years of building, planning, and engineering permit data, updated nightly.
- [City of Spokane Open GIS](https://my.spokanecity.org/opendata/gis/data/) — public GIS layers; the City cautions that these are not survey-grade or suitable for site-specific decisions.
- [Kootenai County GIS and mapping](https://www.kcgov.us/178/GIS-Mapping) — county mapping and parcel resources.
- [Idaho Transportation Department STIP](https://itd.idaho.gov/stip/) and [ITIP](https://itd.idaho.gov/funding/itip/) — planned transportation projects and funding programs.

Next steps are location-to-county geocoding for arbitrary searches, local zoning and parcel data connectors, permits and infrastructure feeds, comparable sales, and licensed listing data. Parcel-level recommendations must wait until parcel identity, zoning, allowed dwelling count, access, utilities, and environmental constraints can be checked against authoritative sources.

## Planned tool: Interactive Land Map

A future version of **Where to Build Next?** will include an **Interactive Map** as a dedicated tool in the app. The goal is to help builders explore an area visually, spot potential land opportunities, and investigate a parcel before deciding whether it is worth pursuing.

The planned map experience could let users:

- **Explore an area:** Move around a map, zoom in and out, and search by city, neighborhood, or address.
- **See potential opportunities:** Display available parcels or land listings as map markers or outlined parcel shapes, where reliable data is available.
- **Select a parcel:** Click a marker or parcel to open a property summary with its location, lot size, asking price (if listed), and saved evaluation.
- **Review nearby conditions:** Show useful surrounding context such as nearby homes, amenities, transportation, utilities information, and other relevant location data when available.
- **Investigate buildability:** Link to or display zoning designations, land-use rules, flood or environmental constraints, and planning resources from authoritative local sources.
- **Understand the market:** Add nearby comparable sales, housing-demand indicators, and other market context to help assess whether a proposed home or duplex may be competitive.
- **Save and compare sites:** Add promising parcels to Saved Properties so users can compare them using the app's evaluation categories and scoring framework.

The map is intended to connect location research with the existing property-evaluation workflow: a user could find a possible site on the map, open its details, and then evaluate whether it may be a good place to build.

**Development status:** The Interactive Map is a planned feature only. It has not been implemented in the current prototype, and the app does not currently display live parcel boundaries, land listings, zoning layers, or map-based property data.

### Data and accuracy considerations

A useful map would need dependable data sources, such as local or county GIS parcel services, municipal zoning and planning datasets, licensed property-listing feeds, and reputable market-data providers. Coverage and availability vary by location. Any listing or third-party data integration must follow the provider's terms, API requirements, and licensing.

Map information should be treated as an initial research aid, not a final determination that a parcel is buildable. Zoning, parcel boundaries, easements, utilities, access, environmental conditions, and development requirements must be confirmed with the relevant local authorities and qualified professionals.

## How to run it

Open `index.html` in a modern browser, or enable GitHub Pages for this repository and open the published site. No build step or package installation is required.

Saved property evaluations and Growth Scout areas are stored in the browser's local storage on the device where they were entered. They are not synced to an account or shared between devices.

## Project pages

- [Launch the app](index.html)
- [Meet the app concept](app.html)
- [Scoring framework](scoring.html)

## Future development

Beyond the planned Interactive Map, a fuller version could add parcel search, live listing information, zoning and permit lookups, comparable-sale analysis, and market-demand data. This would require reliable data providers, appropriate API access and licensing, backend storage, and location-specific validation. Sources such as Zillow, Redfin, or Realtor.com must only be integrated in ways permitted by their terms and licensing.

## Important limitations

The first live market-data connector queries Census ACS county-level population and housing estimates through a server-side Cloudflare Pages Function. It requires a Census API key configured as a server-side environment variable. It does not query live property listings, GPS, news, parcel availability, or parcel-level zoning, and it does not return verified parcel recommendations.\n\nThis is a front-end prototype, not a live property-search or real-estate underwriting service. Users enter property information, neighborhood candidates, and signal ratings themselves; the Growth Scout does not automatically discover hot markets or monitor freeway plans, news, listings, or market data. The app does not verify listings, zoning, parcel boundaries, utilities, comparable sales, construction costs, or resale forecasts. Scores are structured user assessments, not guarantees of buildability, profitability, or a future sale.

Before purchasing land or building, verify zoning, title, surveys, access, utilities, environmental and geotechnical conditions, permits, construction costs, and financing with qualified professionals and local authorities.

---

*Concept and prototype by Ellie DeAndre.*
