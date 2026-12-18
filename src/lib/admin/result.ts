import 'server-only';
import { unstable_rethrow } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { ActionError } from '@/lib/auth';

export type Result<T = unknown> = { ok: true; data?: T; message?: string } | { ok: false; message: string; errors?: Record<string, string> };

/** Turns anything thrown inside a Server Action into a message that is safe to show. */
export async function run<T>(work: () => Promise<Result<T>>): Promise<Result<T>> {
  try {
    return await work();
  } catch (error) {
    unstable_rethrow(error);
    if (error instanceof ActionError) return { ok: false, message: error.message };
    console.error('Admin action failed:', error);
    return { ok: false, message: 'Something went wrong. Nothing was saved. Please try again.' };
  }
}

type DbError = { code?: string; message: string } | null;
export function check(error: DbError) {
  if (!error) return;
  if (error.code === '23505') throw new ActionError('That slug or name is already in use. Please choose another.');
  if (error.code === '42501') throw new ActionError('Your role does not allow this action.');
  if (error.code === '23503') throw new ActionError('A linked item no longer exists. Refresh the page and try again.');
  if (error.message.includes('super admin')) throw new ActionError('At least one active super admin is required.');
  throw new Error(`${error.code}: ${error.message}`);
}

/** Public pages are cached, so every content change refreshes the whole site. */
export const refreshSite = () => revalidatePath('/', 'layout');
