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
export default function () {
  const xml = fs.readFileSync("source/feed.xml", "utf8");
  return [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map(([, it]) => {
    const get = (k) => decode((it.match(new RegExp(`<${k}>([\\s\\S]*?)</${k}>`)) || [])[1]);
    const url = get("link"), slug = url.replace(/\/$/, "").split("/").pop();
    let title = get("title").replace(/^Catholic Living:\s*/i, "").replace(/^Repost:\s*/i, "");
    const sub = get("description"), kind = kindOf(get("title"), sub);
    const local = fs.existsSync(`src/assets/covers/${slug}.webp`);
    const audio = /<enclosure[^>]+type="audio/.test(it);
    return { title, sub, kind, url, slug, author: get("dc:creator"), date: new Date(get("pubDate")).toISOString(),
             cover: local ? `/assets/covers/${slug}.webp` : null, coverSm: local ? `/assets/covers/${slug}-sm.webp` : null, audio };
  });
}
