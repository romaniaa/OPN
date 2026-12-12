// Reads every resort's snow report from the live sites and prints what each
// reader found, to check the readers after a resort changes its site.
//   npm run snow:check            every resort
//   npm run snow:check -- fernie  just the ones named
// A failed reader fails the run. On GitHub Actions each failure is also flagged
// on the run and listed, with a link to the resort's page, in its summary.
import { appendFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { READERS, REPORT_PAGES, Unreachable, readSnowReport } from "../lib/SnowReaders.ts";

const ids = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(READERS);
const unknown = ids.filter((id) => !(id in READERS));
if (unknown.length) {
  console.error(`No reader for ${unknown.join(", ")}. The resorts are: ${Object.keys(READERS).join(", ")}`);
  process.exit(2);
}

// A site that couldn't be reached gets a second try, so one slow or flaky
// response doesn't fail the run.
async function check(id) {
  try {
    return await readSnowReport(id);
  } catch (err) {
    if (!(err instanceof Unreachable)) throw err;
    await sleep(10_000);
    return readSnowReport(id);
  }
}

const fmt = (stats) => stats.map((s) => `${s.label} ${s.cm}`).join(", ") || "—";
// The readers' messages start "snow report <id or url>: ", which the table already says.
const why = (err) => String(err?.message ?? err).replace(/^snow report \S+: /, "");

const results = await Promise.allSettled(ids.map(check));
const failures = [];
results.forEach((r, i) => {
  const id = ids[i];
  const line = (status, detail = "") => console.log(`${id.padEnd(14)} ${status.padEnd(12)}${detail}`.trimEnd());
  if (r.status === "rejected") {
    const unreachable = r.reason instanceof Unreachable;
    failures.push({
      id,
      message: unreachable
        ? `couldn't reach the site (${why(r.reason)})`
        : `${why(r.reason)}. The site may have changed.`,
    });
    line(unreachable ? "UNREACHABLE" : "FAILED", why(r.reason));
  } else if (r.value.status !== "ok") {
    line(r.value.status);
  } else {
    const v = r.value;
    line("ok", `depth: ${fmt(v.depths)} | new: ${fmt(v.snowfall)} | ${v.updated ?? "no date"}`);
  }
});

if (failures.length) {
  console.log(`\n${failures.length} of ${ids.length} readers failed:`);
  for (const f of failures) console.log(`  ${f.id}: ${f.message}\n    ${REPORT_PAGES[f.id]}`);
} else {
  console.log(`\nAll ${ids.length} readers ok.`);
}

if (process.env.GITHUB_ACTIONS) {
  // Flagged on the run's page and in GitHub's failure email.
  for (const f of failures) {
    const text = `${f.message} ${REPORT_PAGES[f.id]}`.replace(/%/g, "%25").replace(/\r?\n/g, " ");
    console.log(`::error title=Snow reader ${f.id}::${text}`);
  }
  if (process.env.GITHUB_STEP_SUMMARY) {
    const summary = failures.length
      ? [
          `### ${failures.length} of ${ids.length} snow report readers failed`,
          "",
          "| Resort | Problem | Report page |",
          "| --- | --- | --- |",
          ...failures.map((f) => `| ${f.id} | ${f.message.replace(/\|/g, "\\|")} | ${REPORT_PAGES[f.id]} |`),
          "",
          "Run `npm run snow:check -- <resort>` to check a fix.",
        ]
      : [`### All ${ids.length} snow report readers ok`];
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary.join("\n") + "\n");
  }
}

process.exitCode = failures.length ? 1 : 0;
