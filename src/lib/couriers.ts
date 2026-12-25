export const COURIERS = ['Delhivery', 'Blue Dart', 'DTDC', 'DHL', 'FedEx', 'Speed Post'];

/** The courier's own tracking page, or a web search for couriers we don't know. */
export function courierTrackingUrl(courier: string, trackingId: string) {
  const name = courier.toLowerCase();
  const id = encodeURIComponent(trackingId);
  if (name.includes('delhivery')) return `https://www.delhivery.com/track/package/${id}`;
  if (name.includes('dhl')) return `https://www.dhl.com/en/express/tracking.html?AWB=${id}`;
  if (name.includes('fedex')) return `https://www.fedex.com/apps/fedextrack/?tracknumbers=${id}`;
  if (name.includes('bluedart') || name.includes('blue dart')) return 'https://www.bluedart.com/';
  if (name.includes('dtdc')) return 'https://www.dtdc.in/';
  if (name.includes('speed post') || name.includes('india post')) return 'https://www.indiapost.gov.in/';
  return `https://www.google.com/search?q=${encodeURIComponent(`${courier} tracking ${trackingId}`)}`;
}
