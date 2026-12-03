// The writers shown on the site: only those who have written for a Missio Dei book.
import fs from "node:fs";
const writers = JSON.parse(fs.readFileSync("src/_data/writers.json", "utf8"));
const books = JSON.parse(fs.readFileSync("src/_data/books.json", "utf8"));
// Bios are written for this site and name only Missio Dei books.
const bios = JSON.parse(fs.readFileSync("src/_data/bios.json", "utf8"));
const key = (n) => n.replace(/,.*$/, "").replace(/^(Fr\.|Dr\.)\s+/, "").trim().toLowerCase();

export default function () {
  const credits = new Map();
  for (const b of books) {
    const names = [...(b.editors ? b.editors.split(" and ") : []), ...b.contributors];
    for (const n of names) {
      if (!credits.has(key(n))) credits.set(key(n), { name: n, books: [] });
      const c = credits.get(key(n));
      if (!c.books.includes(b.title)) c.books.push(b.title);
    }
  }
  return [...credits.values()].map((c) => {
    const w = writers.find((x) => key(x.name) === key(c.name)) || {};
    const parts = c.name.replace(/,.*$/, "").replace(/^(Fr\.|Dr\.)\s+/, "").split(" ");
    const initials = (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    return { ...c, initials, name: w.name || c.name, slug: w.slug, photo: w.art ? null : w.photo, bio: bios[w.name || c.name] ?? bios[c.name] ?? "" };
  }).map((a) => ({ ...a, editor: books.some((b) => (b.editors || "").includes(a.name)) }))
    .sort((a, b) => (b.editor - a.editor) || (b.books.length - a.books.length) || (!!b.photo - !!a.photo));
}
