<a href="https://layerwise.app"><img src="https://layerwise.app/powered-by.png" alt="Powered by Layerwise" width="174" height="28" /></a>

# Keystead

A website for an independent real estate agent. It shows a small set of homes
with photos, measured floor plans and running costs, lets visitors search on a
drawn map, and gives the agent a simple dashboard for listings, viewings and
people.

The sample agent, Rosalind Achterberg, and the city of Port Verrin are made up.
So are the 18 homes, 7 neighborhoods and 6 client stories.

## Make it yours

1. **Add your email to `ownerEmails` in `src/config.ts`.** Only these addresses
   can sign in, at `/sign-in`, with a code sent by email. There is no sign-up.
   Set `notifyEmail` too: new requests are announced there.
2. Change the rest of `src/config.ts`: name, agent, city, currency, square
   meters or square feet, time zone, colors, fonts, limits and the assumptions
   in the cost calculator. Set `demo.enabled` to `false` to turn off `/demo`.
3. Replace the sample homes in the dashboard, or in `src/data/` as described
   below.
4. Redraw the map in `src/data/map.ts` for your own town: coast, streets,
   parks, neighborhoods and places are plain lists of points.

`agent.email` is what the site shows. Replies to emails go to the address set
under Email in the Layerwise app.

## Change the sample data

| File                        | What it holds                                                                |
| --------------------------- | ---------------------------------------------------------------------------- |
| `src/data/homes.ts`         | Homes: price, address, map position, facts, rooms, costs, what's nearby      |
| `src/data/neighborhoods.ts` | Neighborhoods and their guides                                               |
| `src/data/stories.ts`       | Client stories. These are read from the file, not copied to the database     |
| `src/data/photo-text.ts`    | Alt text and captions for `public/photos/`                                   |
| `src/data/map.ts`           | The drawn map                                                                |
| `src/data/demo-people.ts`   | People and viewings shown in `/demo`                                         |

Homes and guides are copied into the database once, on the first visit, and are
then edited in the dashboard. After changing one of these files:

```bash
pnpm run sample:reset
```

This empties the **local** listings, guides, requests and viewings, and the next
page view copies the files in again. It never touches the published site. A
published site that has already been visited keeps what is in its database; edit
it in the dashboard.

To change a home's photos, replace the three sizes (`-480`, `-960` and `-1600`,
3:2, WebP) in `public/photos/` and update their text in
`src/data/photo-text.ts`. `COVERS` in the same file picks the photo each home
opens with; without an entry it is photo 1.

Each sample home has a share image in `public/share/` with its photo and price.
When a home's title, price, status or first photo changes, link previews show
the plain photo until you open the home in the dashboard and press **Publish
changes**, which draws a new image.

## How it works

- **Drafts** never leave the server except through a private preview link, which
  can be switched off. Edits to a public home wait until you publish them.
- **Hidden addresses** are sent as a street name and a position moved by 110 to
  220 meters. The exact address appears only once you confirm a viewing.
- **Pictures you upload** stay private in Layerwise Storage and are shown
  through `/media/<id>`, which checks that the home is published.
- **Viewing times** come from weekly hours and days off, for all homes or one.
  There is one agent, so one time can hold one viewing across all homes.
- **Views and form limits** use a hash with a random salt that changes daily.
  No cookies, and no IP addresses are stored.
- **Email** is limited to 200 a day, counted in the database. A request is saved
  even when its email fails, and the dashboard says so.
- **Sold and let homes** keep their page, but leave the search and the sitemap.

## Files

| Path                      | What it is                                                              |
| ------------------------- | ----------------------------------------------------------------------- |
| `src/config.ts`           | Everything an agent changes                                             |
| `src/server/homes.ts`     | The only way listings reach visitors: search, privacy                   |
| `src/server/owner.ts`     | What the dashboard can do                                               |
| `src/server/viewings.ts`  | Viewing times, requests, answers, calendar files                        |
| `src/lib/*.functions.ts`  | Functions the browser can call. `owner.functions.ts` checks the owner   |
| `src/components/map/`     | The map: terrain, panning, loops, pins                                  |
| `src/components/plan/`    | Floor plans and the sun                                                 |
| `src/features/dashboard/` | Dashboard screens, shared with `/demo`                                  |
| `src/styles/`             | `design-system.css` has the tokens, `app.css` the few custom classes    |
| `tests/`                  | Permission and data rules, on a real D1 database in memory              |

## Commands

```bash
pnpm dev                              # local site
pnpm check-types
pnpm lint
pnpm test                             # builds, then runs all tests
pnpm build
pnpm db:generate --name <change>      # after editing src/db/schema.ts
pnpm db:migrate                       # applies migrations locally
pnpm sample:reset                     # copies src/data/ in again
```

In the local preview no email is really sent. Sign-in codes and all other
messages appear under **Email → Local** in the Layerwise app.

## Credits

### Fonts

Both are self-hosted through Fontsource under the
[SIL Open Font License 1.1](https://openfontlicense.org).

- [Newsreader](https://github.com/productiontype/Newsreader) by Production Type,
  for headlines
- [Hanken Grotesk](https://github.com/marcologous/hanken-grotesk) by Alfredo
  Marco Pradil, for everything else

### Photos

Real photos, cropped and color-matched for this template. The Poly Haven photos
are views taken from its panoramas, so all rooms of a home come from the same
place. Poly Haven images are [CC0](https://polyhaven.com/license). Burst images
are free for commercial use under the
[Burst license](https://www.shopify.com/stock-photos/licenses/shopify-some-rights-reserved).
The people and places shown have nothing to do with this template.

Files are in `public/photos/`, each in three sizes. `public/og-image.jpg` and
`public/share/` are made from them.

| Photos | Source | Author | License |
| --- | --- | --- | --- |
| `beacon-track-6` | [Balcony](https://polyhaven.com/a/balcony) | Greg Zaal | CC0 |
| `belvedere-villa-2` | [Ballroom](https://polyhaven.com/a/ballroom) | Sergej Majboroda | CC0 |
| `beacon-track-4/5` | [Bathroom](https://polyhaven.com/a/bathroom) | Greg Zaal | CC0 |
| `signal-steps-1/2/3/4/5` | [Blue Photo Studio](https://polyhaven.com/a/blue_photo_studio) | Sergej Majboroda | CC0 |
| `oven-lane-studio-1/2/3/4/5` | [Brown Photostudio 02](https://polyhaven.com/a/brown_photostudio_02) | Sergej Majboroda | CC0 |
| `exchange-place-1/2/3/4/5` | [Brown Photostudio 03](https://polyhaven.com/a/brown_photostudio_03) | Sergej Majboroda | CC0 |
| `millrace-apartment-1/2/3/4/5` | [Brown Photostudio 04](https://polyhaven.com/a/brown_photostudio_04) | Sergej Majboroda | CC0 |
| `assembly-first-floor-1/2/3/4/5` | [Brown Photostudio 05](https://polyhaven.com/a/brown_photostudio_05) | Sergej Majboroda | CC0 |
| `beacon-track-1/2/3` | [Cayley Interior](https://polyhaven.com/a/cayley_interior) | Greg Zaal | CC0 |
| `belvedere-villa-3/6` | [Combination Room](https://polyhaven.com/a/combination_room) | Sergej Majboroda | CC0 |
| `fallow-farmhouse-7` | [En Suite](https://polyhaven.com/a/en_suite) | Greg Zaal | CC0 |
| `belvedere-villa-4/5` | [Entrance Hall](https://polyhaven.com/a/entrance_hall) | Sergej Majboroda | CC0 |
| `dye-house-loft-6`, `guide-weir-end-1`, `millrace-apartment-6` | [Hamburg Canal](https://polyhaven.com/a/hamburg_canal) | Greg Zaal | CC0 |
| `customs-walk-1/2/3/4/5` | [Hotel Room](https://polyhaven.com/a/hotel_room) | Greg Zaal | CC0 |
| `bracken-lodge-3/4/5/7/8` | [Kiara Interior](https://polyhaven.com/a/kiara_interior) | Greg Zaal | CC0 |
| `quince-street-2/3/4/5/6` | [Lebombo](https://polyhaven.com/a/lebombo) | Greg Zaal | CC0 |
| `guide-weir-end-2`, `netmakers-court-1` | [Limehouse](https://polyhaven.com/a/limehouse) | Andreas Mischok | CC0 |
| `fallow-farmhouse-2/3/4` | [Lythwood Lounge](https://polyhaven.com/a/lythwood_lounge) | Greg Zaal | CC0 |
| `fallow-farmhouse-5/6` | [Lythwood Room](https://polyhaven.com/a/lythwood_room) | Greg Zaal | CC0 |
| `netmakers-court-6/7` | [Modern Bathroom](https://polyhaven.com/a/modern_bathroom) | Adrian Kubasa | CC0 |
| `signal-steps-6` | [Palermo Sidewalk](https://polyhaven.com/a/palermo_sidewalk) | Andreas Mischok | CC0 |
| `dye-house-loft-1/2/3/4/5` | [Photo Studio Loft Hall](https://polyhaven.com/a/photo_studio_loft_hall) | Sergej Majboroda | CC0 |
| `assembly-first-floor-6`, `exchange-place-6`, `site-3` | [Piazza Bologni](https://polyhaven.com/a/piazza_bologni) | Andreas Mischok | CC0 |
| `lampwick-street-1/2/3/4/5` | [Reading Room](https://polyhaven.com/a/reading_room) | Greg Zaal | CC0 |
| `lampwick-street-6` | [Red Wall](https://polyhaven.com/a/red_wall) | Greg Zaal, Rico Cilliers | CC0 |
| `pebble-road-1/2/3/4/5` | [Relax Inn Seaview Suite](https://polyhaven.com/a/relax_inn_seaview_suite) | Dario Barresi, Jenelle van Heerden | CC0 |
| `guide-sandmartin-bay-2`, `site-1` | [Simon's Town Harbour](https://polyhaven.com/a/simons_town_harbour) | Greg Zaal, Rico Cilliers | CC0 |
| `tern-close-2/3/4/5/6` | [Small Empty House](https://polyhaven.com/a/small_empty_house) | Greg Zaal | CC0 |
| `netmakers-court-4/5` | [Small Empty Room 1](https://polyhaven.com/a/small_empty_room_1) | Sergej Majboroda | CC0 |
| `netmakers-court-2/3` | [Small Empty Room 4](https://polyhaven.com/a/small_empty_room_4) | Sergej Majboroda | CC0 |
| `drovers-cottage-2/3/4/5/6` | [Studio Country Hall](https://polyhaven.com/a/studio_country_hall) | Sergej Majboroda | CC0 |
| `customs-walk-6` | [Urban Courtyard](https://polyhaven.com/a/urban_courtyard) | Greg Zaal, Rico Cilliers | CC0 |
| `guide-ropewalk-1/2`, `oven-lane-studio-6` | [Venetian Crossroads](https://polyhaven.com/a/venetian_crossroads) | Greg Zaal, Rico Cilliers | CC0 |
| `bracken-lodge-2/6` | [Veranda](https://polyhaven.com/a/veranda) | Greg Zaal | CC0 |
| `guide-lantern-hill-1/2` | [Vignaioli](https://polyhaven.com/a/vignaioli) | Greg Zaal, Rico Cilliers | CC0 |
| `the-exchange-tower-4` | [Grey And Gold Living Room Interior Design](https://www.shopify.com/stock-photos/photos/grey-and-gold-living-room-interior-design) | Farah | Burst |
| `the-exchange-tower-1` | [Interior Design Of A Grey And Gold Living Room](https://www.shopify.com/stock-photos/photos/interior-design-of-a-grey-and-gold-living-room) | Farah | Burst |
| `the-exchange-tower-2` | [Photo Of A Living Room With Large Windows](https://www.shopify.com/stock-photos/photos/photo-of-a-living-room-with-large-windows) | Farah | Burst |
| `guide-sandmartin-bay-1` | [Blue Ocean With Sandy Beach](https://www.shopify.com/stock-photos/photos/blue-ocean-with-sandy-beach) | Brodie | Burst |
| `drovers-cottage-1` | [House In Trees](https://www.shopify.com/stock-photos/photos/house-in-trees) | Shopify Partners | Burst |
| `belvedere-villa-1` | [Pink Building With A Black Roof And A Flag Pole](https://www.shopify.com/stock-photos/photos/pink-building-with-a-black-roof-and-a-flag-pole) | Markus Winkler | Burst |
| `quince-street-1` | [Yellow Door On Brick Home](https://www.shopify.com/stock-photos/photos/yellow-door-on-brick-home) | Brodie | Burst |
| `tern-close-1` | [A Beige House With A Grey Roof And Large Trees](https://www.shopify.com/stock-photos/photos/a-beige-house-with-a-grey-roof-and-large-trees) | Farah | Burst |
| `pebble-road-6` | [House On Tropical Rock](https://www.shopify.com/stock-photos/photos/house-on-tropical-rock) | Scott Murdoch | Burst |
| `bracken-lodge-1` | [Country House](https://www.shopify.com/stock-photos/photos/country-house) | Shopify Partners | Burst |
| `the-exchange-tower-6` | [tall condo building with sky](https://www.shopify.com/stock-photos/photos/tall-condo-building-with-sky) | Matthew Henry | Burst |
| `site-2` | [Happy Woman Looking Out Woman From Highrise Office](https://www.shopify.com/stock-photos/photos/happy-woman-looking-out-woman-from-highrise-office) | Matthew Henry | Burst |
| `fallow-farmhouse-1` | [Country House With Garden](https://www.shopify.com/stock-photos/photos/country-house-with-garden) | Sarah Pflug | Burst |
| `the-exchange-tower-5` | [Photo Of A Bedroom With Black And Gold Design](https://www.shopify.com/stock-photos/photos/photo-of-a-bedroom-with-black-and-gold-design) | Farah | Burst |
| `the-exchange-tower-3` | [Bedroom With A Black Wall And Large Windows](https://www.shopify.com/stock-photos/photos/bedroom-with-a-black-wall-and-large-windows) | Farah | Burst |
| `guide-upper-fallow-2` | [Stone Walls Beside Gravel Road And Rural Buildings](https://www.shopify.com/stock-photos/photos/stone-walls-beside-gravel-road-and-rural-buildings) | Fernanda Publio | Burst |
| `guide-upper-fallow-1` | [Rural Landscape With Houses Dotted](https://www.shopify.com/stock-photos/photos/rural-landscape-with-houses-dotted) | Jeswin Thomas | Burst |

The map, floor plans, icons and logo were drawn for this template.
