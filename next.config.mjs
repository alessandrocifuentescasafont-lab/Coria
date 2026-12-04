/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Cover art will come from external sources (Open Library, TMDB, MAL, Spotify...).
    // Add their hostnames here as integrations are wired up.
    remotePatterns: [
      { protocol: "https", hostname: "covers.openlibrary.org" },
      { protocol: "https", hostname: "image.tmdb.org" },
      { protocol: "https", hostname: "*.supabase.co" },
    ],
  },
};

export default nextConfig;
