import Typography from '@mui/material/Typography';
import React from 'react';
import Muggu from './Muggu';

interface Props {
  title: React.ReactNode;
  text?: React.ReactNode;
  /** The colours, such as "bg-leaf text-rice". */
  color: string;
  /** Any number. Every page has its own muggu. */
  muggu: number;
  children?: React.ReactNode;
}

/** The coloured top of a page. */
export default function PageHeader({ title, text, color, muggu, children }: Props) {
  return (
    <section className={`relative overflow-hidden transition-colors duration-500 ${color}`}>
      <Muggu
        drawing={muggu}
        className="absolute -bottom-14 -right-12 h-56 opacity-25 md:-bottom-20 md:right-4 md:h-80"
      />
      <div className="wrap relative py-6 lg:py-9">
        <Typography variant="h1">{title}</Typography>
        {text && (
          <Typography component="div" sx={{ mt: 0.5, maxWidth: '38rem', fontSize: '1.0625rem', lineHeight: 1.625 }}>
            {text}
          </Typography>
        )}
        {children}
      </div>
    </section>
  );
}
