export function pageMeta(title: string, description: string) {
  return { meta: [
    { title: `${title} — Цифровой паспорт КРС` },
    { name: "description", content: description },
    { property: "og:title", content: `${title} — Цифровой паспорт КРС` },
    { property: "og:description", content: description },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] };
}