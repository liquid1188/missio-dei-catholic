export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets", "src/favicon.png": "favicon.png", "src/apple-touch-icon.png": "apple-touch-icon.png" });
  eleventyConfig.addPassthroughCopy({ "src/admin": "admin" });
  eleventyConfig.ignores.add("src/admin/**");
  eleventyConfig.addGlobalData("buildId", () => Date.now().toString(36));
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  eleventyConfig.addFilter("day", (d) => String(new Date(d).getUTCDate()));
  eleventyConfig.addFilter("mon", (d) => months[new Date(d).getUTCMonth()]);
  eleventyConfig.addFilter("longDate", (d) => new Date(d).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }));
  eleventyConfig.addFilter("limit", (a, n) => (a || []).slice(0, n));
  eleventyConfig.addFilter("skip", (a, n) => (a || []).slice(n));
  eleventyConfig.addFilter("writer", (name, writers) => (writers || []).find((w) => w.name === name) || null);
  eleventyConfig.addFilter("byKind", (posts, kind) => (posts || []).filter((p) => p.kind === kind));
  eleventyConfig.addFilter("mins", (s) => { const n = parseInt(s, 10) || 0; return n >= 60 ? Math.round(n / 60) + " min" : n + " sec"; });
  eleventyConfig.addFilter("faces", (w) => (w || []).filter((x) => !x.art));
  eleventyConfig.addFilter("withPhoto", (w) => (w || []).filter((x) => x.photo && x.name !== "Missio Dei Catholic"));
  return { dir: { input: "src", output: "_site" }, pathPrefix: process.env.PATH_PREFIX || "/" };
}
