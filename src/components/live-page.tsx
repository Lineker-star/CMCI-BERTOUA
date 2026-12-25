"use client";
import { useEffect, useState } from "react";
import { PageView } from "./sections";
/** Shows a page created after the last build: /fr/page/?slug=… */
export function LivePage() {
  const [slug, setSlug] = useState("");
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the query string is unknown at build time
  useEffect(() => setSlug(new URLSearchParams(location.search).get("slug") || "-"), []);
  return slug ? <PageView key={slug} slug={slug} /> : <div className="min-h-[60vh]" />;
}
