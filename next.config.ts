import type { NextConfig } from "next";

// Static export: the "out" folder runs on any Hostinger plan, without a Node server.
const config: NextConfig = { output: "export", trailingSlash: true, images: { unoptimized: true }, reactStrictMode: true };
export default config;
