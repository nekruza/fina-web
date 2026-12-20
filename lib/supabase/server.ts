import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { isAuthDisabled, TEMPORARY_AUTH_USER } from "@/lib/auth-config";

export async function createClient() {
  const cookieStore = await cookies();

  const client = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // The `setAll` method was called from a Server Component.
          // This can be ignored if you have middleware refreshing sessions.
        }
      },
    },
  });

  if (isAuthDisabled()) {
    Object.assign(client.auth, {
      getUser: async () => ({ data: { user: TEMPORARY_AUTH_USER }, error: null }),
    });
  }

  return client;
}
