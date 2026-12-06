---
name: instagram-cards
description: Make OpenPeaks' "Rain or snow?" Instagram cards from the live site, saved with a caption in a dated folder for the user to upload by hand. With no arguments, the daily carousel (a cover and one card per region). With region or hill names, cards for just those. Use when the user runs /instagram-cards or asks for Instagram cards, a carousel, or today's post.
argument-hint: "[regions or hills] [tomorrow] [title: …]"
---

# Instagram cards

The cards come from the site's card route, `app/social/rain-or-snow/route.tsx`, drawn in `lib/SocialImage.tsx`. Each card is 1080×1350 (Instagram's 4:5) and ranks its hills from snowiest to warmest using each hill's forecast for the whole day. Nothing gets posted: the user uploads the cards by hand.

## 1. Work out what to make

Read `$ARGUMENTS`:

- **Nothing:** the full carousel, a cover and then every region in this order: `coast`, `vancouver-island`, `okanagan`, `kootenays`, `rockies`, `north`.
- **Region names** (e.g. "coast and rockies", "Kootenays"): a cover isn't needed. Make one card per region. Region ids are in `config/regions.ts`.
- **Hill names** (e.g. "Whistler, Revelstoke, Big White"): one custom card listing them all. Match each name to an `id` in `config/mountains.ts` by `name` or `fullName`, allowing nicknames: "Lake Louise" is `lake-louise`, "Red" is `red`, "Washington" is `mt-washington`. If a name fits no hill, or fits more than one, ask before going on. A list of more than 8 hills spans several cards (`&page=2`, …).
- **"tomorrow":** add `day=1` to every card, for posting the night before.
- **A title** for a custom card (e.g. "title: Weekend picks"): add `&title=` (URL-encoded, 40 characters at most). Without one the card says "Selected hills".

## 2. Fetch the cards

Base URL: `https://openpeaks.ca/social/rain-or-snow`

- Cover: `?cover`
- A region: `?region=<id>`
- Hills: `?hills=<id>,<id>,…`, plus `&title=…` and `&page=…`

Add `&day=1` to each URL for tomorrow.

Save the cards into `~/Repositories/OpenPeaks/Instagram/Posts/<YYYY-MM-DD>/` (create it with `mkdir -p`), where the date is the day the cards are for (today, or tomorrow with `day=1`). For a custom card, add a short slug to the folder name, e.g. `2026-12-12-weekend-picks`. If the folder already exists, overwrite only the files you're making now.

Name the files in carousel order: `01-cover.png`, `02-coast.png`, `03-vancouver-island.png`, … For a custom card, use `01-<slug>.png`, `02-<slug>.png`.

Fetch with curl over DNS-over-HTTPS, since the user's network can return stale DNS answers:

```
curl -fsS --doh-url https://1.1.1.1/dns-query -o "<file>" "<url>"
```

If a URL returns 404 with "Unknown hills", fix the ids. If it returns 404 for every URL, the route probably isn't deployed: tell the user rather than working around it.

## 3. Check each card

Read every image. Make sure each one rendered, shows the right day, and lists the expected hills. Note the facts for the caption: where snow reaches the base, where it rains at the base, the biggest new-snow numbers, and any region that is dry throughout.

## 4. Write the caption

Write `caption.txt` in the same folder. Keep it plain: state the facts and stop. No hype, no exclamation marks, at most one emoji, and nothing that sounds written by AI. Shape:

```
<Day>: snow to the base at Manning, Sasquatch and Baker. Cypress, Grouse and Whistler get snow up top and rain at the base. Dry and cold in the Kootenays and Rockies.

Every hill, updated hourly: link in bio (openpeaks.ca)

#bcskiing #skibc #skiing #snowboarding
```

- Use 1 to 3 sentences of facts, taken from the cards only. Don't invent conditions.
- On a custom card, name only those hills.
- Add `#albertaskiing` when the Rockies are included.

## 5. Hand over

Run `open` on the folder. In your reply, give:

- the folder's full path
- the files in posting order
- the caption, so the user can copy it

Mention anything odd on a card, such as a hill missing from it or a day other than the one expected.
