import type { Metadata } from "next";
import PageLink from "@/components/PageLink";
import DashboardControls from "@/components/DashboardControls";
import Headline from "@/components/Headline";
import MyHillsCards, { type CardData } from "@/components/MyHillsCards";
import { JsonLd, PAGE_TITLE, Page, PageFooter, PageHeader } from "@/components/Page";
import PillLink from "@/components/PillLink";
import { AvalancheCanada, Eyebrow, OpenMeteo, SectionLabel } from "@/components/Ui";
import { REGIONS } from "@/config/regions";
import { DASHBOARD_CSS, INLINE_SCRIPT } from "@/lib/Dashboard";
import { PLACES } from "@/lib/Place";
import { getPlacesNow } from "@/lib/Places";
import { HOME_DESCRIPTION, HOME_TITLE, SITE_NAME, SITE_URL, pageMetadata } from "@/lib/Site";

// The layout's "| OpenPeaks" title template doesn't reach a page in its own
// segment, so the home page spells its title out in full.
export const metadata: Metadata = {
  ...pageMetadata({ title: HOME_TITLE, description: HOME_DESCRIPTION, path: "/" }),
  title: { absolute: `${HOME_TITLE} | ${SITE_NAME}` },
};

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  "@id": `${SITE_URL}/#website`,
  url: `${SITE_URL}/`,
  name: SITE_NAME,
  description: HOME_DESCRIPTION,
  inLanguage: "en-CA",
};

// The home page is the visitor's own dashboard, My hills: the North Shore hills
// until they pick their own. It's static and served from the CDN, so a visit
// costs no server work or API calls. The HTML holds only the default cards; the
// page carries compact data for every place and draws the visitor's picks in
// the browser (components/MyHillsCards.tsx).
export default async function Home() {
  const { now, avalanche, snow, alerts } = await getPlacesNow();

  // Everything a card needs, for every place. Zones' forecasts are cut to today,
  // the only day a card shows.
  const cards: Record<string, CardData> = {};
  for (const p of PLACES) {
    const f = p.kind === "zone" ? (avalanche[p.config.id] ?? null) : undefined;
    cards[p.id] = {
      now: now?.[p.id] ?? null,
      snow: snow[p.id],
      alert: alerts[p.id],
      ...(p.kind === "zone" && {
        avalanche: f?.status === "ok" ? { ...f, days: f.days.slice(0, 1), problems: [] } : f,
      }),
    };
  }

  return (
    <>
      <JsonLd data={STRUCTURED_DATA} />
      <Page className="">
        {/* data-dash is set by the inline script before React hydrates. */}
        <div id="dashboard" className="space-y-6" suppressHydrationWarning>
          <script dangerouslySetInnerHTML={{ __html: INLINE_SCRIPT }} />
          <style>{DASHBOARD_CSS}</style>

          {/* The eyebrow is the h1, since it says what the site is and matches
              the page's title. The headline (a different one each visit) is an h2
              that keeps the look of a page title (h2s are in capitals by default). */}
          <PageHeader>
            <Eyebrow as="h1">{HOME_TITLE}</Eyebrow>
            <Headline className={`mt-3 max-w-5xl tracking-normal normal-case ${PAGE_TITLE}`} />
            <p className="mt-4 max-w-2xl leading-relaxed text-ink md:text-lg">
              Scope out conditions for your favourite mountains in one shareable dashboard.{" "}
              <span className="text-muted">
                Temps, wind, precipitation, freezing level, snow depth, avalanche danger
                and forecasts. Gnarly.
              </span>
            </p>
            <DashboardControls />
          </PageHeader>

          <p className="dash-empty border border-dashed border-line-2 p-6 text-ink-2">
            <span className="text-ink">No hills picked.</span> Hit{" "}
            <span className="whitespace-nowrap text-ink">Pick your hills</span> above, or{" "}
            <span className="whitespace-nowrap text-ink">+ Add to My hills</span> on{" "}
            <PageLink href="/hills" className="underline hover:text-ink">
              All hills
            </PageLink>{" "}
            or any hill&apos;s page.
          </p>

          {/* The same rain-and-snow-line cards as the region pages, each linking
              to its page; zones get the generic-ridge version with avalanche
              danger. Drawn in the browser from compact data, so the page doesn't
              carry every card (components/MyHillsCards.tsx). */}
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            <MyHillsCards data={cards} />
            {[0, 1, 2].map((i) => (
              <div key={i} className="dash-skel h-[640px] border border-line bg-surface" />
            ))}
          </div>

          <SectionLabel numbered={false}>
            {/* Small mono caps, like a section's 01 count and the page's eyebrow. */}
            <span className="font-mono text-xs font-normal tracking-[0.14em] text-muted">
              Explore
            </span>
          </SectionLabel>
          <ul className="flex flex-wrap gap-2">
            {REGIONS.map((r) => (
              <li key={r.id}>
                <PillLink href={`/${r.id}`} secondary>
                  {r.name}
                </PillLink>
              </li>
            ))}
            <li>
              <PillLink href="/backcountry" secondary>
                Backcountry
              </PillLink>
            </li>
          </ul>

          <PageFooter className="pt-6">
            Weather is model estimates, not station readings. Avalanche danger from{" "}
            <AvalancheCanada />. Weather data by <OpenMeteo />.
          </PageFooter>
        </div>
      </Page>
    </>
  );
}
