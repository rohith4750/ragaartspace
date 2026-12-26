// The shop and the admin can run as two websites, made from this same code.
// SITE="shop" or SITE="admin" says which one this is. Without it, one website does both.
// next.config.ts checks these settings, and puts SITE and SHOP_URL in the code when it is built.

export const SITE = process.env.SITE || 'both';
export const IS_SHOP_ONLY = SITE === 'shop';
export const IS_ADMIN_ONLY = SITE === 'admin';

const join = (base: string, path: string) => base.replace(/\/+$/, '') + path;

/** A link to a page of the shop, from any page. */
export const shopLink = (path: string) => (IS_ADMIN_ONLY ? join(process.env.SHOP_URL ?? '', path) : path);

// Full addresses, for links in emails. Only for the server.
const thisSite = () => process.env.NEXTAUTH_URL || 'http://localhost:3000';
export const shopUrl = (path: string) => join((SITE !== 'both' && process.env.SHOP_URL) || thisSite(), path);
export const adminUrl = (path: string) => join((SITE !== 'both' && process.env.ADMIN_URL) || thisSite(), path);
