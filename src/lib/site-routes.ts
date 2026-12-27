// Which website has which pages and actions, when the shop and the admin are apart (see site.ts).
// Anything that is not in these lists belongs to the shop.

type Route = [path: RegExp, methods?: string[]];

const ON_BOTH: Route[] = [
  [/^\/api\/auth\/(?!signup|forgot-password|reset-password)/],
  [/^\/api\/artworks(\/|$)/, ['GET']],
  [/^\/api\/reels$/, ['GET']],
  // Customers and admins can both cancel an order.
  [/^\/api\/orders\/[^/]+\/cancel$/],
  // Storefront product view and add-to-cart funnel events.
  [/^\/api\/analytics\/track$/, ['POST']],
];

const ONLY_ADMIN: Route[] = [
  [/^\/(dashboard|admin)(\/|$)/],
  [/^\/api\/(analytics|audit-logs|coupons|couriers|payments|profile|refunds|returns|settings|upload|users)(\/|$)/],
  [/^\/api\/auth\/(forgot|reset)-password$/],
  [/^\/api\/(artworks|reels)(\/|$)/],
  // Customers send custom orders, and the admin does the rest.
  [/^\/api\/custom-orders$/, ['GET']],
  [/^\/api\/custom-orders\//],
  // The list of all orders, and changing one.
  [/^\/api\/orders$/, ['GET']],
  [/^\/api\/orders\/[^/]+$/, ['PUT']],
];

/** The admin prints invoices with the same page as the customer. */
const INVOICE: Route = [/^\/orders\/[^/]+\/invoice$/];
export const isInvoice = (pathname: string) => INVOICE[0].test(pathname);

export function isOnSite(site: string, pathname: string, method: string) {
  if (site !== 'shop' && site !== 'admin') return true;
  const asked = method === 'HEAD' ? 'GET' : method;
  const isIn = (routes: Route[]) =>
    routes.some(([path, methods]) => path.test(pathname) && (!methods || methods.includes(asked)));

  if (isIn(ON_BOTH) || isIn([INVOICE])) return true;
  return isIn(ONLY_ADMIN) === (site === 'admin');
}
