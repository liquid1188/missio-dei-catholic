// Refresh the site from Missio Dei's Substack and Etsy shop before each build.
// Every step falls back to the committed snapshot if a source can't be reached,
// so a failed fetch never breaks the site.
import fs from "node:fs";
import sharp from "sharp";

const SUBSTACK = "https://www.missiodeicatholic.org";
const PODCAST = "https://api.substack.com/feed/podcast/292746.rss";
const ETSY_RSS = "https://www.etsy.com/shop/Missiodeicatholic/rss";
const UA = { "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131 Safari/537.36" };

const log = (...a) => console.log("[sync]", ...a);
const readJSON = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const writeJSON = (f, d) => fs.writeFileSync(f, JSON.stringify(d, null, 1) + "\n");
const decode = (s = "") => s.replace(/<!\[CDATA\[|\]\]>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;|&#039;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(+n)).replace(/&amp;/g, "&").trim();
const text = (h = "") => decode(h).replace(/<br\s*\/?>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const tag = (it, k) => decode((it.match(new RegExp(`<${k}[^>]*>([\\s\\S]*?)</${k}>`)) || [])[1]);
const items = (xml) => [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]);
const slugify = (s) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

async function get(url, as = "text") {
  const r = await fetch(url, { headers: UA, signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  return as === "buffer" ? Buffer.from(await r.arrayBuffer()) : r.text();
}
async function step(name, fn) {
  try { await fn(); } catch (e) { log(`${name}: kept snapshot (${e.message})`); }
}

// 1. Newsletter posts and their cover images
await step("posts", async () => {
  const xml = await get(`${SUBSTACK}/feed`);
  if (!/<item>/.test(xml)) throw new Error("feed had no posts");
  fs.writeFileSync("source/feed.xml", xml);
  let added = 0;
  for (const it of items(xml)) {
    const slug = tag(it, "link").replace(/\/$/, "").split("/").pop();
    const img = (it.match(/<enclosure url="([^"]+)"[^>]*type="image/) || [])[1];
    const out = `src/assets/covers/${slug}.webp`;
    if (!img || fs.existsSync(out)) continue;
    const buf = await get(decode(img), "buffer");
    await sharp(buf).rotate().resize(1200, 800, { fit: "cover", position: sharp.strategy.attention }).webp({ quality: 80 }).toFile(out);
    await sharp(buf).rotate().resize(480, 320, { fit: "cover", position: sharp.strategy.attention }).webp({ quality: 78 }).toFile(`src/assets/covers/${slug}-sm.webp`);
    added++;
  }
  log(`posts: ${items(xml).length} in feed, ${added} new covers`);
});

// 2. Podcast episodes. Substack's podcast feed sometimes refuses cloud servers;
// then new episodes are taken from the newsletter feed, which carries the audio too.
await step("podcast", async () => {
  const xml = await get(PODCAST).catch((e) => {
    const eps = readJSON("src/_data/episodes.json");
    const have = new Set(eps.map((x) => x.link));
    const fresh = items(fs.readFileSync("source/feed.xml", "utf8"))
      .filter((it) => /<enclosure[^>]+type="audio/.test(it) && !have.has(tag(it, "link")))
      .map((it) => ({
        title: tag(it, "title"), date: tag(it, "pubDate"), duration: "",
        audio: (it.match(/<enclosure url="([^"]+)"[^>]*type="audio/) || [])[1],
        link: tag(it, "link"), summary: text(tag(it, "description")).slice(0, 400), image: null,
      }));
    writeJSON("src/_data/episodes.json", [...fresh, ...eps].sort((a, b) => new Date(b.date) - new Date(a.date)));
    log(`podcast: feed refused (${e.message}); added ${fresh.length} from the newsletter feed`);
    return null;
  });
  if (xml === null) return;
  const eps = items(xml).map((it) => ({
    title: tag(it, "title"),
    date: tag(it, "pubDate"),
    duration: tag(it, "itunes:duration"),
    audio: (it.match(/<enclosure url="([^"]+)"/) || [])[1],
    link: tag(it, "link"),
    summary: text(tag(it, "description")).slice(0, 400),
    image: (it.match(/<itunes:image href="([^"]+)"/) || [])[1] || null,
  })).filter((e) => e.audio);
  if (!eps.length) throw new Error("no episodes");
  writeJSON("src/_data/episodes.json", eps);
  log(`podcast: ${eps.length} episodes`);
});

// 3. Writers: new contributors and updated bios. Hand-cropped photos are kept.
await step("writers", async () => {
  const users = JSON.parse(await get(`${SUBSTACK}/api/v1/publication/users/ranked`));
  const writers = readJSON("src/_data/writers.json");
  const byName = new Map(writers.map((w) => [w.name, w]));
  let added = 0;
  for (const u of users) {
    if (!u.name) continue;
    let w = byName.get(u.name);
    if (!w) {
      w = { name: u.name, slug: slugify(u.name), bio: "", photo: null, handle: u.handle || "" };
      writers.push(w); byName.set(u.name, w); added++;
    }
    if (u.bio) w.bio = u.bio.trim();
    const file = `src/assets/writers/${w.slug}.jpg`;
    if (!w.photo && !w.noPhoto && u.photo_url && !fs.existsSync(file)) {
      const buf = await get(u.photo_url, "buffer").catch((e) => log(`writers: no photo for ${u.name} (${e.message})`));
      if (!buf) continue;
      const meta = await sharp(buf).metadata();
      // Skip Substack's 144px default avatars; they aren't photos of the writer.
      if (Math.min(meta.width, meta.height) >= 200) {
        await sharp(buf).rotate().resize(480, 480, { fit: "cover", position: sharp.strategy.attention }).jpeg({ quality: 86 }).toFile(file);
        w.photo = `/assets/writers/${w.slug}.jpg`;
      }
    }
  }
  writeJSON("src/_data/writers.json", writers);
  log(`writers: ${writers.length} total, ${added} new`);
});

// 4. Etsy shop: new listings and current prices. Hand-written titles stay.
await step("store", async () => {
  const xml = await get(ETSY_RSS);
  const store = readJSON("src/_data/store.json");
  const byId = new Map(store.map((s) => [s.id, s]));
  const fresh = [];
  for (const it of items(xml)) {
    const link = tag(it, "link");
    const id = (link.match(/listing\/(\d+)/) || [])[1];
    if (!id) continue;
    const desc = decode(tag(it, "description"));
    const price = (desc.match(/class="price">([\d.,]+)/) || [])[1];
    const img = (desc.match(/<img src="([^"]+)"/) || [])[1];
    const known = byId.get(id);
    if (known) {
      if (price && known.was && price !== known.was) { known.price = price; delete known.was; }
      continue;
    }
    const raw = tag(it, "title").replace(/\s+by Missiodeicatholic$/i, "");
    const title = raw.split(",")[0].replace(/\bHANDMADE\b/g, "Handmade").trim();
    const blurb = text((desc.match(/class="description">([\s\S]*)<\/p>/) || [])[1]).split(/(?<=[.!?])\s/)[0].slice(0, 110);
    const t = raw.toLowerCase();
    const cat = /rosar/.test(t) ? "Rosaries" : /veil|mantilla/.test(t) ? "Veils" : /hoodie|shirt|hat|apparel/.test(t) ? "Apparel" : /card/.test(t) ? "Holy cards" : /book|novel|paperback/.test(t) ? "Books" : "Gifts";
    const s = { id, title, desc: blurb, price: price || "", cat, img: null, url: `https://www.etsy.com/listing/${id}` };
    if (img) {
      const file = `src/assets/store/${id}.jpg`;
      const buf = await get(img.replace("il_570xN", "il_1080xN"), "buffer").catch(() => get(img, "buffer"));
      await sharp(buf).rotate().resize({ width: 1080, withoutEnlargement: true }).jpeg({ quality: 84 }).toFile(file);
      s.img = `/assets/store/${id}.jpg`;
    }
    fresh.push(s);
  }
  writeJSON("src/_data/store.json", [...fresh, ...store]);
  log(`store: ${store.length + fresh.length} items, ${fresh.length} new`);
});
