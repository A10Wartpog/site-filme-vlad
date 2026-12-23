# Project notes

## Project setup
- Wrote the project rules (stack, do's and don'ts).
- Initialized git with `main` as the default branch.
- Added graphify git hooks, which rebuild a code knowledge graph after each commit without using an LLM.
- Added the ponytail plugin, which keeps the code minimal.

Screenshot: `CLAUDE.md` (project rules), `.claude/settings.json` (plugin setup).

## Movie browsing (first version)
- Home page with popular movies, title search, genre filter and sorting by popularity, rating or release date.
- Movie page with poster, rating, release date, genres, description and main cast.
- Actor page with photo, birth date, biography and filmography.
- All text is in Romanian; data comes from the TMDB API. Runs by opening `index.html`.
- Checked with test data; not yet with the real API.

Screenshot: `index.html` (page structure), `js/app.js` (data loading and navigation), `css/style.css` (styling).

## Movie browsing: tested with real data
- Added the TMDB API key in `js/config.js` (not uploaded to GitHub).
- Tested popular list, genre filter, all sort options, search, movie page, actor page and the error message.
- "Newest" now shows only released movies with at least 10 votes, to hide near-empty entries.
- Clicking the logo clears the search; posters load as you scroll.
- Reviewed with ponytail; fixed a cast list problem with actors listed twice.

Screenshot: the running `index.html` (home page, search results, a movie page, an actor page), and `js/app.js`.

## Basic pages and menu
- Added a header menu (Filme, Actori, Despre) that collapses into a button on phones.
- Added a popular actors page, an About page and a "page not found" page (also shown for movies or actors that don't exist).
- Tested in headless Chrome with real data, including a phone-sized screen.

Screenshot: the running `index.html` (Actori, Despre, a wrong address such as `index.html#/nimic`, the menu on a narrow window), and the code in `index.html` and `js/app.js`.

## Automatic translation
- When TMDB has no Romanian description or biography, the English text is translated with the free MyMemory API and marked as automatically translated.
- Long texts are sent in pieces of at most 500 characters; translations are saved in the browser to spare the daily limit.
- If translation fails, the page says the text is not available in Romanian.
- Tested with a biography, a movie description and a blocked translation service.

Screenshot: an actor page with a translated biography (for example `index.html#/actor/287`), and `js/app.js` (`translate` and `fillRomanian`).

## Translation: API and limits
- Free translation API used: MyMemory (https://api.mymemory.translated.net), no key or sign-up.
- Missing biographies and movie descriptions are translated from English and labelled "Text tradus automat din engleză."
- The daily limit is tight: the free allowance is roughly 5,000 characters a day, and one long biography (Brad Pitt) is about 2,600 characters in Romanian.
- Translations are saved in the browser, so opening the same page again costs nothing. Take screenshots before testing many actors.

Screenshot: `index.html#/actor/287` and the `translate` and `fillRomanian` functions in `js/app.js`.

## Director, load more, higher translation limit
- The movie page now shows the director.
- The home page and search results have an "Încarcă mai multe" button for the next 20 movies.
- A contact email in `js/config.js` (not uploaded) raises the MyMemory daily limit from about 5,000 to about 50,000 characters.
- Reviewed with ponytail; a loading error now appears next to the button.

Screenshot: a movie page showing "Regia" (for example `index.html#/film/603`), the button under the movie list, and `loadMore` in `js/app.js`.

## Deployment on Vercel
- `vercel.json` creates `js/config.js` at each deploy from the Vercel environment variables `TMDB_API_KEY` and `TRANSLATE_EMAIL`, so neither is stored on GitHub. Both are still readable by visitors of the site.
- Translation now also works when no email is set.

Screenshot: `vercel.json`, and the environment variables page in Vercel (with the values hidden).

## Phone layout (2026-12-23)
Below 768px: search always visible in the header, menu moved to a fixed bottom tab bar (replaces the hamburger), smaller poster and actor photo on detail pages, filters side by side, cast in 3 columns, tighter spacing.
Screenshot: css/style.css (the @media block), index.html (header), plus phone views of the home page and a movie page.

## Actor search (2026-12-23)
On the actors page the search box now searches actors (TMDB /search/person, first 20 results); everywhere else it searches movies. Switching tabs empties the box.
Screenshot: js/app.js (load(), the 'actori' branch), plus the actors page with a name typed in.

## Jet black and gold theme (2026-12-23)
Done: high-contrast theme on every page (black backgrounds, white text, gold #F5C518 accents), set once as Bootstrap variables. Gold lines, headings, genre badges, buttons, links, focus outlines and card border on hover.
Screenshot: css/style.css (theme variables), home page, a film page, and the phone view with the bottom tab bar.

## Glow on buttons and cards (2026-12-23)
Done: menu links (pills), filter dropdowns and search box have a dark gray background and glow gold on hover; gold buttons glow too; film and actor cards light up from the bottom. On phones the glow shows while pressed.
Screenshot: home page with the mouse over a card, mouse over a menu link, phone view with the bottom bar, css/style.css.

## Themed dropdown lists (2026-12-23)
Done: the open genre and sort lists now use the theme colors instead of the system blue (CSS `appearance: base-select`; Firefox and Safari keep the system list).
Screenshot: home page with the genre list open.

## Redesigned header (2026-12-23)
Done: logo left, menu right, search in its own centered strip (only on Filme and Actori). One gold pill slides to the pressed menu button (CSS only; a film page keeps Filme active, an actor page Actori).
Screenshot: home page (header and search), actors page on a phone (bottom bar), index.html header, the .tabs rules in css/style.css.

## Animated background (2026-12-23)
Done: a gold projector beam swings slowly behind every page; dust specks glow where it passes (js/background.js, one canvas, stands still with reduced motion).
Screenshot: home page (header area with the beam), js/background.js.

## Fuller About page (2026-12-23)
Done: project story, features and how it is built, in panels over a drawn cinema hall (glowing screen, rows of seats; CSS and inline SVG).
Screenshot: the About page (index.html#/despre) on desktop and phone.

## Two projectors (2026-12-23)
Done: the single centre beam became two beams from the top corners, pointing inward and crossing as they swing.
Screenshot: the 404 page or home page with both beams, js/background.js.

## To do next (noted 2026-12-23)
- Add a smooth scroll plugin that works standalone (no build step).
- Redesign the logo.

## Smooth scrolling (2026-12-23)
Done: mouse-wheel scrolling glides (Lenis 1.3.32 from CDN). Dropdown lists scroll on their own; turned off for reduced motion.
Screenshot: the Lenis script tag in index.html and the lines in js/app.js.

## New logo (2026-12-23)
Done: the header logo is a gold film ticket (CSS only) whose star stub tears off on hover; matching tab icon in favicon.svg.
Screenshot: the header at rest and with the mouse on the logo, the browser tab, favicon.svg, the .ticket rules in css/style.css.
