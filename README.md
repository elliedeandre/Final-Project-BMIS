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
- Open a property report with its score breakdown and due-diligence checklist.
- Edit or delete saved evaluations.

The six categories are land/site condition (20%), zoning/buildability (20%), housing demand (20%), comparable sales (20%), affordability (15%), and location/amenities (5%).

## How to run it

Open `index.html` in a modern browser, or enable GitHub Pages for this repository and open the published site. No build step or package installation is required.

Saved evaluations are stored in the browser's local storage on the device where they were entered. They are not synced to an account or shared between devices.

## Project pages

- [Launch the app](index.html)
- [Meet the app concept](app.html)
- [Scoring framework](scoring.html)

## Future development

A fuller version could add parcel search, maps, live listing information, zoning and permit lookups, comparable-sale analysis, and market-demand data. This would require reliable data providers, appropriate API access and licensing, backend storage, and location-specific validation. Sources such as Zillow, Redfin, or Realtor.com must only be integrated in ways permitted by their terms and licensing.

## Important limitations

This is a front-end prototype, not a live property-search or real-estate underwriting service. Users enter property information and ratings themselves; the app does not verify listings, zoning, parcel boundaries, utilities, comparable sales, construction costs, or resale forecasts. Scores are structured user assessments, not guarantees of buildability, profitability, or a future sale.

Before purchasing land or building, verify zoning, title, surveys, access, utilities, environmental and geotechnical conditions, permits, construction costs, and financing with qualified professionals and local authorities.

---

*Concept and prototype by Ellie DeAndre.*
