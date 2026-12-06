---
name: instagram-cards
description: Make OpenPeaks' "Rain or snow?" Instagram carousels from the live site, saved with a caption in a dated folder for the user to upload by hand. For a region or a list of hills, a cover ranking the hills, then one slide per hill (its card from the site). With no arguments, the overview (all regions at a glance). Use when the user runs /instagram-cards or asks for Instagram cards, a carousel, or today's post.
argument-hint: "[region or hills] [tomorrow] [title: …] [local]"
---

# Instagram cards

The cards come from the site's card route, `app/social/rain-or-snow/route.tsx`, and are drawn in `lib/SocialImage.tsx`. They're all 1080×1350, Instagram's 4:5 portrait size. Nothing gets posted: the user uploads them by hand.

There are three kinds of card:

- **Overview cover:** every region, with a dot per hill.
- **List cover:** a region's hills, or any list of hills, ranked from snowiest to warmest by each hill's forecast for the day.
- **Hill slide:** a hill's card from the region pages, showing its conditions now over the elevation diagram, with the day's forecast below.

## 1. Work out what to make

Read `$ARGUMENTS`:

- **A region** (e.g. "coast", "Kootenays"): one carousel, the region's cover and then one slide per hill. Region ids are in `config/regions.ts`.
- **Several regions:** one carousel per region, each in its own folder.
- **Hill names** (e.g. "Whistler, Revelstoke, Big White"): one carousel, a cover for those hills and then their slides.
  - Match each name to an `id` in `config/mountains.ts` by `name` or `fullName`, allowing nicknames: "Lake Louise" is `lake-louise`, "Red" is `red`, "Washington" is `mt-washington`.
  - If a name fits no hill, or fits more than one, ask before going on.
  - Instagram allows 20 images per carousel, so at most 19 hills.
- **Nothing:** the overview carousel. That's the overview cover, then each region's cover in this order: `coast`, `vancouver-island`, `okanagan`, `kootenays`, `rockies`, `north`. No hill slides: all of them together would pass Instagram's 20-image limit. Mention that a region's hill slides come from running `/instagram-cards <region>`.
- **"tomorrow":** add `&day=1` to every URL, for posting the night before. The hill slides still show conditions now, with tomorrow's forecast below.
- **A title** for a list of hills (e.g. "title: Weekend picks"): add `&title=` to the cover URL (URL-encoded, 40 characters at most). Without one the cover says "Selected hills".
- **"local":** use `https://opn.test` (with `curl -k`) instead of openpeaks.ca, to test changes that aren't deployed yet. Say in your reply that the cards came from the dev server.

## 2. Fetch the cards

Base URL: `https://openpeaks.ca/social/rain-or-snow`

| Card | Query |
| --- | --- |
| Overview cover | `?cover` |
| Region cover | `?region=<id>` |
| Cover for a list of hills | `?hills=<id>,<id>,…` (plus `&title=…`; covers show 8 hills, use `&page=2` for more) |
| Hill order for a carousel | add `&list` to the region or hills query. It returns JSON: `{"date":"2026-12-06","hills":["manning",…]}` |
| Hill slide | `?hill=<id>` |

Fetch with curl over DNS-over-HTTPS, since the user's network can return stale DNS answers:

```
curl -fsS --doh-url https://1.1.1.1/dns-query -o "<file>" "<url>"
```

For a region or a list of hills:

1. Fetch the `&list` JSON. Its order matches the cover, and its `date` is the day the cards are for.
2. Fetch the cover.
3. Fetch each hill's slide in that order.

Save each carousel to `~/My Work/OpenPeaks/Instagram/Posts/<date>/<name>/`, creating it with `mkdir -p`. The path has a space, so quote it in commands: `"$HOME/My Work/OpenPeaks/Instagram/Posts/…"`. `<name>` is the region id, `overview`, or a short slug for a list of hills (e.g. `weekend-picks`). Number the files in posting order:

- `01-<name>.png` for the cover
- `02-<hill-id>.png`, `03-<hill-id>.png`, … for the hill slides

If the folder already exists, overwrite only the files you're making now.

If a URL returns 404 with "Unknown hill", fix the id. If every URL returns 404, the route probably isn't deployed: tell the user rather than working around it.

## 3. Check each card

Read every image and check that:

- it rendered
- it's 1080 × 1350, Instagram's 4:5 portrait size: `sips -g pixelWidth -g pixelHeight <file>`
- the cover shows the right day and the expected hills
- each slide is the right hill

Note facts for the caption: where snow reaches the base, where it rains at the base, the biggest new-snow numbers, and any region that's dry throughout.

## 4. Write the caption

Write `caption.txt` in the carousel's folder. Keep it plain: state the facts and stop. No hype, no exclamation marks, at most one emoji, and nothing that sounds written by AI. Shape:

```
<Day> on the <Region>: snow to the base at Manning, Sasquatch and Baker. Cypress, Grouse and Whistler get snow up top and rain at the base. Swipe for each hill.

Every hill, updated hourly: link in bio (openpeaks.ca)

#bcskiing #skibc #skiing #snowboarding
```

- Use 1 to 3 sentences of facts, taken from the cards only. Don't invent conditions.
- On a list of hills, name only those hills.
- Add `#albertaskiing` when the Rockies are included.

## 5. Hand over

Run `open` on the folder (or on the date folder, if there are several carousels). In your reply, give:

- each folder's full path
- the files in posting order
- the caption, so the user can copy it

Mention anything odd on a card, such as a hill missing or a day other than the one expected.
