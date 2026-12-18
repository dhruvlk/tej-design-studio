import { NextResponse, type NextRequest } from 'next/server';
import { createSessionClient } from '@/lib/supabase/server';

/** Landing point for links in Supabase emails. */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get('code');
  const next = searchParams.get('next');
  if (code) {
    const { error } = await (await createSessionClient()).auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next === '/admin/account' ? next : '/admin', request.url));
  }
  return NextResponse.redirect(new URL('/admin/login?error=link', request.url));
}
