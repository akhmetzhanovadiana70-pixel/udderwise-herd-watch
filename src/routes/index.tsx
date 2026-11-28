import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    throw redirect({ to: "/herd" });
  },
  head: () => ({
    meta: [
      { title: "Цифровой паспорт КРС" },
      { name: "description", content: "Паспорт коровы, вес и список животных, требующих внимания" },
      { property: "og:title", content: "Цифровой паспорт КРС" },
      { property: "og:description", content: "Паспорт коровы, вес и список животных, требующих внимания" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});
