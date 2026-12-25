import { connection } from 'next/server';
import Shop from './Shop';

export default async function Home() {
  // Makes this page for every visit. If it is only made once, Next.js 16.2 keeps going back to
  // the address the visitor came in with. After opening a link to one category, "Shop All"
  // would show that category again.
  await connection();
  return <Shop />;
}
