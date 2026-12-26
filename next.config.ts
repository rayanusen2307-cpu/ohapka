import type { NextConfig } from "next";

// GitHub Pages serves plain files from /<repo>; everywhere else the site is a regular Next app at the root
const base = process.env.NEXT_PUBLIC_BASE ?? "";
const nextConfig: NextConfig = base ? { output: "export", basePath: base } : {};

export default nextConfig;
