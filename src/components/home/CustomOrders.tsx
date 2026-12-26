import WhatsApp from '@mui/icons-material/WhatsApp';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import NextLink from '@/components/ui/NextLink';
import Image from 'next/image';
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
        <Typography variant="h1" component="h2" id="custom-orders">
          Have an idea? We will paint it.
        </Typography>
        <Typography sx={{ mt: 1.5, maxWidth: '30rem', fontSize: '1.0625rem', lineHeight: 1.625 }}>
          One piece for your home, or many as gifts. These ten round frames are one order.
        </Typography>
        <Steps steps={CUSTOM_ORDER_STEPS} className="mt-4" />
        <div className="mt-5 flex flex-wrap gap-3">
          <Button variant="contained" color="secondary" size="large" component={NextLink} href="/custom-orders">
            Start a custom order
          </Button>
          {chatUrl && (
            <Button
              variant="outlined"
              color="inherit"
              size="large"
              startIcon={<WhatsApp />}
              href={chatUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Ask on WhatsApp
            </Button>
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
