import { notFound } from 'next/navigation';

/** Unknown addresses get the styled 404 inside the site layout. */
export default function Missing() {
  notFound();
}
