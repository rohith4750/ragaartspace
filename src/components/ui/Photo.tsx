import Image from 'next/image';

// Next.js only resizes photos of our own site and from the places in next.config.ts, without "?" in
// the address. It would refuse to show the page for anything else.
const CAN_RESIZE = /^(\/(?!\/)|https:\/\/res\.cloudinary\.com\/)[^?]*$/;

interface Props {
  src: string;
  alt: string;
  /** How wide the photo is shown, for the "sizes" of the image. */
  sizes: string;
  className?: string;
  /** For the photo at the top of a page. */
  isFirst?: boolean;
}

/** A photo of a product. It is sent in the size it is shown, so the shop opens fast on phones. */
export default function Photo({ src, alt, sizes, className, isFirst }: Props) {
  return (
    <Image
      src={src}
      alt={alt}
      width={1200}
      height={1200}
      sizes={sizes}
      unoptimized={!CAN_RESIZE.test(src)}
      loading={isFirst ? 'eager' : 'lazy'}
      fetchPriority={isFirst ? 'high' : undefined}
      className={className}
    />
  );
}
