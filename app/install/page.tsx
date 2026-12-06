import type { Metadata } from "next";
import ProsePage from "@/components/ProsePage";
import { OPEN_GRAPH, SITE_NAME } from "@/lib/Site";

const TITLE = `Install ${SITE_NAME}`;
const DESCRIPTION = `How to add ${SITE_NAME} to your home screen on iPhone, iPad and Android, or install it as an app on a Mac or Windows PC.`;

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/install" },
  openGraph: { ...OPEN_GRAPH, title: `${TITLE} | ${SITE_NAME}`, description: DESCRIPTION, url: "/install" },
};

// Step-by-step instructions for each platform. Menu names follow the current
// versions of each browser (iOS 26, Chrome, Edge, macOS Safari): check them
// when a browser renames its menus.
export default function InstallPage() {
  return (
    <ProsePage title={TITLE}>
      <p>
        You can add {SITE_NAME} to your phone&apos;s home screen or your
        computer&apos;s dock or taskbar. It opens in its own window, like an app.
        There&apos;s nothing to download from an app store.
      </p>
      <ul>
        <li>
          <a href="#iphone">iPhone and iPad</a>
        </li>
        <li>
          <a href="#android">Android</a>
        </li>
        <li>
          <a href="#mac">Mac</a>
        </li>
        <li>
          <a href="#windows">Windows</a>
        </li>
      </ul>

      <h2 id="iphone" className="scroll-mt-24">
        iPhone and iPad
      </h2>
      <ol>
        <li>Open {SITE_NAME} in Safari.</li>
        <li>
          Tap the <strong>Share</strong> button. In iOS 26, tap the{" "}
          <strong>•••</strong> button first, then <strong>Share</strong>.
        </li>
        <li>
          Scroll down and tap <strong>Add to Home Screen</strong>. If you don&apos;t
          see it, tap <strong>View More</strong>.
        </li>
        <li>
          Leave <strong>Open as Web App</strong> on, then tap <strong>Add</strong>.
        </li>
      </ol>
      <p>
        Chrome, Edge and Firefox on iPhone also have <strong>Add to Home Screen</strong>{" "}
        in their Share menu.
      </p>
      <p>
        The home screen app keeps its own settings, separate from Safari, so you&apos;ll
        need to pick your hills again in it.
      </p>

      <h2 id="android" className="scroll-mt-24">
        Android
      </h2>
      <h3>Chrome</h3>
      <ol>
        <li>Open {SITE_NAME} in Chrome.</li>
        <li>
          Tap the <strong>⋮</strong> menu at the top right.
        </li>
        <li>
          Tap <strong>Add to home screen</strong>, then <strong>Install</strong>.
        </li>
      </ol>
      <h3>Samsung Internet</h3>
      <ol>
        <li>
          Tap the <strong>≡</strong> menu at the bottom right.
        </li>
        <li>
          Tap <strong>Add page to</strong>, then <strong>Home screen</strong>.
        </li>
      </ol>

      <h2 id="mac" className="scroll-mt-24">
        Mac
      </h2>
      <h3>Safari</h3>
      <ol>
        <li>Open {SITE_NAME} in Safari.</li>
        <li>
          In the menu bar, choose <strong>File</strong> &gt;{" "}
          <strong>Add to Dock</strong>.
        </li>
        <li>
          Click <strong>Add</strong>.
        </li>
      </ol>
      <p>This needs macOS Sonoma or later.</p>
      <h3>Chrome</h3>
      <ol>
        <li>
          Click the <strong>⋮</strong> menu at the top right.
        </li>
        <li>
          Choose <strong>Cast, save, and share</strong> &gt;{" "}
          <strong>Install page as app</strong>. Chrome may call it{" "}
          <strong>Install {SITE_NAME}</strong> instead. The install icon at the right
          end of the address bar does the same.
        </li>
        <li>
          Click <strong>Install</strong>. {SITE_NAME} is added to your Applications
          folder, and you can drag it to the Dock.
        </li>
      </ol>

      <h2 id="windows" className="scroll-mt-24">
        Windows
      </h2>
      <h3>Edge</h3>
      <ol>
        <li>
          Click the <strong>•••</strong> menu at the top right.
        </li>
        <li>
          Choose <strong>Apps</strong> &gt;{" "}
          <strong>Install this site as an app</strong>.
        </li>
        <li>
          Click <strong>Install</strong>.
        </li>
      </ol>
      <h3>Chrome</h3>
      <ol>
        <li>
          Click the <strong>⋮</strong> menu at the top right.
        </li>
        <li>
          Choose <strong>Cast, save, and share</strong> &gt;{" "}
          <strong>Install page as app</strong>. Chrome may call it{" "}
          <strong>Install {SITE_NAME}</strong> instead. The install icon at the right
          end of the address bar does the same.
        </li>
        <li>
          Click <strong>Install</strong>.
        </li>
      </ol>
      <p>
        {SITE_NAME} then shows up in the Start menu. To keep it on the taskbar,
        right-click its icon while it&apos;s open and choose{" "}
        <strong>Pin to taskbar</strong>.
      </p>
    </ProsePage>
  );
}
