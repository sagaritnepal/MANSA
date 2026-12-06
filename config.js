// Supabase connection for the store and admin panel.
// Fill these in from Supabase: Project Settings → API (or "Connect").
// Use the Project URL and the anon / publishable key. NEVER put the service_role / secret key here:
// this file is public.
// Leave both empty to run on the local Python server instead (server.py, store.json, ad.json).
window.MANSA_SUPABASE = {
  url: "",
  anonKey: "",
};

// Google sign-in for the Hanuman chat and for ordering (auth.js). Paste the OAuth Web Client ID here
// (Google Cloud Console, APIs & Services, Credentials; add https://mansa.com.np as an authorized JavaScript origin).
// Leave it empty and nobody is asked to sign in. It is safe to be public.
window.MANSA_GOOGLE_CLIENT_ID = "727276342777-ad34eufd7od9rt2le4m8h34e0gfvtoid.apps.googleusercontent.com";
