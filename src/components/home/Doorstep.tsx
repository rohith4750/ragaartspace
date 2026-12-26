import Instagram from '@mui/icons-material/Instagram';
import Button from '@mui/material/Button';
import Typography from '@mui/material/Typography';
import NextLink from '@/components/ui/NextLink';
import Image from 'next/image';
import Link from 'next/link';
import { INSTAGRAM_URL } from '@/lib/contact';
import { indianDay } from '@/lib/dates';
import { drawMuggu } from '@/lib/muggu';
import { categoryUrl } from '@/lib/shop';
import TodaysMuggu from './TodaysMuggu';
import styles from './home.module.css';
import trayDancer from './photos/tray-dancer.webp';
import trayMuggu from './photos/tray-muggu.webp';
import trayParrot from './photos/tray-parrot.webp';

const TRAYS = [
  { photo: trayMuggu, alt: 'Tray with a woman drawing a muggu', place: styles.trayLeft },
  { photo: trayParrot, alt: 'Tray with a woman and her parrot', place: styles.trayRight },
  { photo: trayDancer, alt: 'Yellow tray with a woman beside a white muggu', place: styles.trayMiddle },
];

/** The top of the home page: our trays on a red floor, with a new muggu every day. */
export default function Doorstep() {
  return (
    <section className={styles.doorstep}>
      <div className={`wrap ${styles.doorstepGrid}`}>
        <div className={styles.welcome}>
          <p lang="te" className={styles.telugu}>
            మన ఇంటికి మన కళ
          </p>
          <Typography variant="h1" className={styles.headline}>
            Hand-painted Telugu art for your home
          </Typography>
        </div>

        <TodaysMuggu today={drawMuggu(indianDay())}>
          <Link href={categoryUrl('Chitra Charm')} className={styles.trays}>
            {TRAYS.map(({ photo, alt, place }) => (
              <span key={alt} className={`${styles.tray} ${place}`}>
                <Image
                  src={photo}
                  alt={alt}
                  sizes="(min-width: 1024px) 18vw, 34vw"
                  loading="eager"
                  fetchPriority={photo === trayDancer ? 'high' : 'auto'}
                />
              </span>
            ))}
          </Link>
        </TodaysMuggu>

        <div className={styles.invite}>
          <Typography className="max-w-[31rem] text-[1.0625rem] leading-relaxed lg:text-lg">
            Trays, Little Ganeshas, frames and paintings, all made by hand. Pick one that is ready, or
            ask us to paint your idea.
          </Typography>
          <div className="flex flex-wrap gap-3 max-lg:order-first">
            <Button variant="contained" color="secondary" size="large" component={NextLink} href="/shop">
              Shop all art
            </Button>
            <Button variant="outlined" color="inherit" size="large" component={NextLink} href="/custom-orders">
              Custom order
            </Button>
          </div>
          <Button
            color="inherit"
            startIcon={<Instagram />}
            href={INSTAGRAM_URL}
            target="_blank"
            rel="noopener noreferrer"
            sx={{ alignSelf: 'flex-start', px: 1, fontWeight: 500, whiteSpace: 'normal' }}
          >
            3,900+ people follow our work on Instagram
          </Button>
        </div>
      </div>
    </section>
  );
}
