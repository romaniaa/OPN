import type { Metadata } from "next";
import PageLink from "@/components/PageLink";
import LegalPage from "@/components/LegalPage";
import { CREATOR_NAME, CREATOR_URL } from "@/components/SiteFooter";
import { OPEN_GRAPH, SITE_NAME } from "@/lib/Site";

const TITLE = "Privacy Policy";
const DESCRIPTION = `How ${SITE_NAME} handles your data: no accounts, no ads, and only aggregate page-view counts. Your hills and theme stay in your own browser.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/privacy" },
  openGraph: { ...OPEN_GRAPH, title: `${TITLE} | ${SITE_NAME}`, description: DESCRIPTION, url: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <LegalPage title={TITLE} updated="November 28, 2026">
      <p>
        {SITE_NAME} (openpeaks.ca) is a free ski conditions site run by{" "}
        <a href={CREATOR_URL}>{CREATOR_NAME}</a> in British Columbia, Canada. The
        short version: there are no accounts, no cookies of our own and no ads. We
        count page views to see which pages get used, with a tool that doesn&apos;t
        tie them to you. We don&apos;t collect your personal information
        (unless you choose to support the site; see below) and we don&apos;t sell or
        share anything about you.
      </p>

      <h2>What stays in your browser</h2>
      <p>
        Two settings are saved in your browser&apos;s local storage, on your device
        only. They are never sent to us.
      </p>
      <ul>
        <li>
          <strong>My hills</strong>: the list of hills and backcountry zones you pick
          for your home page.
        </li>
        <li>
          <strong>Theme</strong>: whether you chose light or dark mode.
        </li>
      </ul>
      <p>
        You can clear them at any time by clearing this site&apos;s data in your
        browser settings. When you share your hills, the list goes in the part of the
        link after the <code>#</code>, which browsers don&apos;t send to the server.
      </p>

      <h2>Hosting and server logs</h2>
      <p>
        The site runs on Railway&apos;s servers, and every request passes through
        Cloudflare, which delivers pages quickly from nearby and protects the site from
        abuse. Like any web host, both process basic technical information when your
        browser requests a page, such as your IP address, browser type, the page
        requested and the time. We don&apos;t use this information to identify you.
        Railway and Cloudflare are based in the United States, so this information may
        be processed outside Canada. See{" "}
        <a href="https://railway.com/legal/privacy">Railway&apos;s privacy policy</a>{" "}
        and{" "}
        <a href="https://www.cloudflare.com/privacypolicy/">Cloudflare&apos;s privacy policy</a>.
      </p>

      <h2>Page-view counts</h2>
      <p>
        We use Cloudflare Web Analytics to count visits to each page, so we know which
        hills and pages get used. It doesn&apos;t set cookies or store anything in your
        browser. For each page view it records the page, the site you came from, your
        country, your browser, operating system and device type, how quickly the page
        loaded, and the time.
      </p>
      <p>
        What we see are totals, not individual visitors: Cloudflare doesn&apos;t
        fingerprint you or use your IP address to follow you between pages or across
        other sites. Anything after a <code>?</code> or <code>#</code> in the
        page&apos;s address (where a shared My hills list goes) is removed before
        it&apos;s sent. See{" "}
        <a href="https://www.cloudflare.com/web-analytics/">
          Cloudflare Web Analytics
        </a>
        .
      </p>

      <h2>Weather and avalanche data</h2>
      <p>
        Forecasts, snow reports and avalanche ratings are fetched by our server from
        Open-Meteo, Avalanche Canada and the resorts&apos; own reports. Your browser
        doesn&apos;t contact those services, and nothing about you is sent to them.
        Fonts are served from openpeaks.ca itself, not from a third-party font service.
      </p>

      <h2>Webcams</h2>
      <p>
        Hill pages embed live webcams from the resorts and their webcam providers (for
        example Skaping, CamStreamer and YouTube). These load directly from those
        services once you scroll to them, so they receive your IP address and browser
        information and may set their own cookies. Their privacy policies apply to
        those embeds, not this one.
      </p>

      <h2>Supporting {SITE_NAME}</h2>
      <p>
        The &ldquo;Buy me a coffee&rdquo; button opens a checkout page hosted by
        Stripe, where you can choose to give a one-off amount. Your payment details go to Stripe, not to us,
        and nothing about you is sent to Stripe unless you open that page. If you do
        give, we receive the payment and the details Stripe passes on to merchants,
        such as your name, email and amount, which we use only to keep records of the
        payment. See{" "}
        <a href="https://stripe.com/privacy">Stripe&apos;s privacy policy</a>.
      </p>

      <h2>Links to other sites</h2>
      <p>
        We link to resorts, Avalanche Canada and other sites. Once you follow a link,
        that site&apos;s privacy policy applies.
      </p>

      <h2>Children</h2>
      <p>
        {SITE_NAME} isn&apos;t directed at children and doesn&apos;t knowingly collect
        information from anyone, children included.
      </p>

      <h2>Changes</h2>
      <p>
        If the site starts handling data differently, this page will be updated first
        and the date at the top will change.
      </p>

      <h2>Contact</h2>
      <p>
        Questions about privacy? Get in touch through{" "}
        <a href={CREATOR_URL}>romanhermens.com</a>. See also the{" "}
        <PageLink href="/terms">Terms of Use</PageLink>.
      </p>
    </LegalPage>
  );
}
