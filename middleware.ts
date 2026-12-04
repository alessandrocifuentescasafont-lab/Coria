import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function middleware(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const fallback = () => NextResponse.next({ request });

  // The middleware only refreshes auth cookies. Let the page load so the client
  // can display a useful configuration/login message when env vars are missing.
  if (!url || !key) return fallback();

  try {
    new URL(url);
    let response = fallback();
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = fallback();
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });

    // Refresh the session when needed. Auth failures should not take down the page.
    await supabase.auth.getUser();
    return response;
  } catch (error) {
    console.error("Supabase middleware failed; continuing without a refreshed session.", error);
    return fallback();
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
