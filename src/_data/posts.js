// Latest posts from the Missio Dei Substack feed (snapshot in source/feed.xml; a scheduled job can refresh it).
import fs from "node:fs";
const decode = (s = "") => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&amp;/g, "&").replace(/&#8217;|&rsquo;/g, "’").replace(/&#8220;|&ldquo;/g, "“").replace(/&#8221;|&rdquo;/g, "”").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).trim();
const kindOf = (t, sub) => {
  const s = `${t} ${sub}`.toLowerCase();
  if (s.includes("gospel reflection")) return "Gospel Reflection";
  if (s.includes("fish on fri")) return "Fish on Friday";
  if (s.startsWith("catholic living")) return "Catholic Living";
  if (s.includes("advent devotion") || s.includes("novena")) return "Devotion";
  if (s.startsWith("repost")) return "From the Archive";
  return "Essay";
};
// Keep the writing, drop Substack's buttons, subscribe boxes and image-expand controls.
function clean(h) {
  return h
    .replace(/<svg[\s\S]*?<\/svg>/g, "")
    .replace(/<button[\s\S]*?<\/button>/g, "")
    .replace(/<form[\s\S]*?<\/form>/g, "")
    .replace(/<p class="button-wrapper"[\s\S]*?<\/p>/g, "")
    .replace(/<div class="subscription-widget[^"]*"[\s\S]*?<\/div>\s*<\/div>/g, "")
    .replace(/<div class="image-link-expand">[\s\S]*?<\/div>/g, "")
    .replace(/<a class="image-link[^"]*"[^>]*>/g, "").replace(/<\/picture>\s*<\/div>\s*<\/a>/g, "</picture></div>")
    .replace(/ (data-[\w-]+|style)="[^"]*"/g, "")
    .replace(/<p>\s*<\/p>/g, "");
}
export default function () {
  const xml = fs.readFileSync("source/feed.xml", "utf8");
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, it]) => {
    const get = (k) => decode((it.match(new RegExp(`<${k}>([\\s\\S]*?)</${k}>`)) || [])[1]);
    const url = get("link"), slug = url.replace(/\/$/, "").split("/").pop();
    let title = get("title").replace(/^Catholic Living:\s*/i, "").replace(/^Repost:\s*/i, "");
    const sub = get("description"), kind = kindOf(get("title"), sub);
    const local = fs.existsSync(`src/assets/covers/${slug}.webp`);
    const audio = /<enclosure[^>]+type="audio/.test(it);
    const raw = ((it.match(/<content:encoded>([\s\S]*?)<\/content:encoded>/) || [])[1] || "").replace(/<!\[CDATA\[|\]\]>/g, "");
    let html = clean(raw);
    if (local) html = html.replace(/^\s*<div class="captioned-image-container">[\s\S]*?<\/figure>\s*<\/div>/, "");
    const words = html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
    return { title, sub, kind, url, slug, author: get("dc:creator"), date: new Date(get("pubDate")).toISOString(),
             html, minutes: Math.max(1, Math.round(words / 230)), cover: local ? `/assets/covers/${slug}.webp` : null, coverSm: local ? `/assets/covers/${slug}-sm.webp` : null, audio };
  });
}
