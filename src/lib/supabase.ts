import { createClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined) || 'https://oclpqvmlwuqenocppxae.supabase.co';
const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined) || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9jbHBxdm1sd3VxZW5vY3BweGFlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODUyNTU0NzAsImV4cCI6MjEwMDgzMTQ3MH0.JcdTPuVVvMCy60ydi28rRhvsZiCJbKnntF0JpUtHJI4';

export const supabase = createClient(
  url,
  anonKey,
  {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
  },
);
