/** How customers can reach the studio without the website. */
export const INSTAGRAM_URL = 'https://www.instagram.com/raaga.artspace/';
export const YOUTUBE_URL = 'https://www.youtube.com/@RaagaArtspace';

/** A link that opens a WhatsApp chat, or null if this is not an Indian mobile number. */
export function whatsappUrl(phone: string | undefined, message: string) {
  const number = (phone ?? '').replace(/\D/g, '').slice(-10);
  if (!/^[6-9]\d{9}$/.test(number)) return null;
  return `https://wa.me/91${number}?text=${encodeURIComponent(message)}`;
}
