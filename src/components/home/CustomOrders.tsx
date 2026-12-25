import Image from 'next/image';
import Link from 'next/link';
import Steps from '@/components/ui/Steps';
import { whatsappUrl } from '@/lib/contact';
import { CUSTOM_ORDER_STEPS } from '@/lib/shop';
import styles from './home.module.css';
import tenFrames from './photos/ten-frames.webp';

export default function CustomOrders() {
  const chatUrl = whatsappUrl(process.env.SHOP_WHATSAPP, 'Hello! I would like a custom order.');

  return (
    <section
      aria-labelledby="custom-orders"
      className={`bg-leaf text-rice [--focus:var(--turmeric)] ${styles.half}`}
    >
      <div>
        <h2 id="custom-orders" className="title">
          Have an idea? We will paint it.
        </h2>
        <p className="mt-3 max-w-[30rem] text-[1.0625rem] leading-relaxed">
          One piece for your home, or many as gifts. These ten round frames are one order.
        </p>
        <Steps steps={CUSTOM_ORDER_STEPS} className="mt-4" />
        <div className="mt-5 flex flex-wrap gap-3">
          <Link href="/custom-orders" className="btn btn-sun">
            Start a custom order
          </Link>
          {chatUrl && (
            <a href={chatUrl} target="_blank" rel="noopener noreferrer" className="btn btn-line">
              Ask on WhatsApp
            </a>
          )}
        </div>
      </div>
      <Image
        src={tenFrames}
        alt="A stack of ten round frames, with a woman and her bow painted on the top one"
        sizes="(min-width: 44rem) 15rem, 7rem"
        className={styles.halfPhoto}
      />
    </section>
  );
}
