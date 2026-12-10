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
- Start a nationwide location-research brief or narrow the search to a specific city, region, ZIP code, or address with a selectable radius.
- Choose the intended project type for location research: duplex, single-family house, apartment building, townhouse, condo, mixed-use building, or a custom project.
- Record a major infrastructure project, its status, research source, date checked, and notes for each area.
- Open a property report with its score breakdown and due-diligence checklist.
- Edit or delete saved evaluations.

The six categories are land/site condition (20%), zoning/buildability (20%), housing demand (20%), comparable sales (20%), affordability (15%), and location/amenities (5%).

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

The nationwide / specific-location search controls currently collect the search scope, location, radius, and intended building type and generate a research brief. They do not yet query live listings, GPS, news, zoning, migration, or government databases, and they do not return verified parcel recommendations. Spokane-area research can eventually draw on public city and county GIS, zoning, and planning sources, while other locations will need their own authoritative local datasets.\n\nThis is a front-end prototype, not a live property-search or real-estate underwriting service. Users enter property information, neighborhood candidates, and signal ratings themselves; the Growth Scout does not automatically discover hot markets or monitor freeway plans, news, listings, or market data. The app does not verify listings, zoning, parcel boundaries, utilities, comparable sales, construction costs, or resale forecasts. Scores are structured user assessments, not guarantees of buildability, profitability, or a future sale.

Before purchasing land or building, verify zoning, title, surveys, access, utilities, environmental and geotechnical conditions, permits, construction costs, and financing with qualified professionals and local authorities.

---

*Concept and prototype by Ellie DeAndre.*
