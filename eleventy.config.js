export default function (eleventyConfig) {
  eleventyConfig.addPassthroughCopy({ "src/assets": "assets", "src/favicon.png": "favicon.png", "src/apple-touch-icon.png": "apple-touch-icon.png" });
  eleventyConfig.addGlobalData("buildId", () => Date.now().toString(36));
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  eleventyConfig.addFilter("day", (d) => String(new Date(d).getUTCDate()));
  eleventyConfig.addFilter("mon", (d) => months[new Date(d).getUTCMonth()]);
  eleventyConfig.addFilter("longDate", (d) => new Date(d).toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" }));
  eleventyConfig.addFilter("limit", (a, n) => (a || []).slice(0, n));
  eleventyConfig.addFilter("skip", (a, n) => (a || []).slice(n));
  return { dir: { input: "src", output: "_site" }, pathPrefix: process.env.PATH_PREFIX || "/" };
}
