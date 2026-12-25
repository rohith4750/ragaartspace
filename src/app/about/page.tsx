'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  Sparkles,
  Brush,
  HeartHandshake,
  ShieldCheck,
  ArrowRight,
  Play,
  Compass,
} from 'lucide-react';

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, amount: 0.15 },
  transition: { duration: 0.55, ease: 'easeOut' as const },
};

const pillars = [
  {
    icon: Brush,
    title: 'Handcrafted Intention',
    desc: 'Every canvas begins with quiet breathwork and deliberate brushwork—blending sacred geometry, earth tones, and spiritual symbolism.',
  },
  {
    icon: Sparkles,
    title: 'Visual Meditation',
    desc: 'Designed not just as wall decor, but as an anchor of stillness for prayer corners, yoga rooms, living spaces, and studios.',
  },
  {
    icon: ShieldCheck,
    title: 'Archival Quality',
    desc: 'Created on museum-grade textured canvas with rich, fade-resistant pigments and protective corner-guarded packaging.',
  },
  {
    icon: HeartHandshake,
    title: 'Made for Your Space',
    desc: 'From intimate 12×12 mandalas to statement 24×30 spiritual canvases, each piece is proportioned to harmonize modern homes.',
  },
];

export default function AboutPage() {
  return (
    <div className="flex flex-col min-h-screen bg-background">
      {/* Hero */}
      <section className="relative overflow-hidden bg-brand-light border-b border-[#EAE3DB] py-14 md:py-24 px-4 md:px-8">
        <div className="max-w-5xl mx-auto text-center space-y-5">
          <motion.div
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.45 }}
            className="inline-flex items-center gap-2 bg-[#EAE3DB]/85 px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-widest text-brand-dark/80"
          >
            <Sparkles className="w-3.5 h-3.5 text-brand-accent" />
            <span>Our Story &amp; Sanctuary</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.08 }}
            className="font-serif text-3xl sm:text-5xl md:text-6xl text-brand-dark leading-tight tracking-tight"
          >
            About <span className="italic text-brand-accent">Raaga Artspace</span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, delay: 0.16 }}
            className="text-sm md:text-base text-brand-dark/70 max-w-2xl mx-auto leading-relaxed"
          >
            Born from a love for Indian spirituality, classical rhythm, and minimalist calm, Raaga Artspace creates soulful paintings that transform everyday walls into spaces of peace.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.24 }}
            className="flex flex-wrap items-center justify-center gap-3 pt-2"
          >
            <Link
              href="/"
              className="bg-brand-accent hover:bg-brand-accent-hover text-white text-xs font-bold uppercase tracking-widest px-6 py-3.5 rounded-full transition-all flex items-center gap-2 shadow-xs"
            >
              <Compass className="w-4 h-4" />
              <span>Shop Paintings</span>
            </Link>
            <Link
              href="/blog"
              className="bg-brand-card hover:bg-white border border-[#EAE3DB] text-brand-dark text-xs font-bold uppercase tracking-widest px-6 py-3.5 rounded-full transition-all flex items-center gap-2"
            >
              <Play className="w-3.5 h-3.5 text-brand-accent" />
              <span>Watch Process Reels</span>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Brand Story Split */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 py-14 md:py-20 w-full">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12 items-center">
          <motion.div {...fadeUp} className="lg:col-span-6">
            <div className="relative rounded-2xl overflow-hidden border border-[#EAE3DB] bg-brand-light shadow-sm aspect-[4/3]">
              <img
                src="/images/spiritual_painting.png"
                alt="Raaga Artspace Studio Canvas"
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-4 left-4 right-4 bg-white/90 backdrop-blur-md border border-[#EAE3DB] rounded-xl p-4">
                <p className="font-serif italic text-sm text-brand-dark">
                  &ldquo;Just as a raaga evokes a distinct mood in music, every painting carries a quiet emotional resonance.&rdquo;
                </p>
              </div>
            </div>
          </motion.div>

          <motion.div {...fadeUp} className="lg:col-span-6 space-y-5">
            <span className="text-xs font-bold uppercase tracking-widest text-brand-accent">
              Why Raaga?
            </span>
            <h2 className="font-serif text-2xl md:text-4xl text-brand-dark leading-snug">
              Where Ancient Calm Meets Modern Living
            </h2>
            <p className="text-sm text-brand-dark/75 leading-relaxed">
              In a fast, noisy world, your home should feel like a sanctuary. At Raaga Artspace, we craft original spiritual artworks, sacred mandalas, and serene minimalist line art using soothing earth palettes—sage, sand, warm beige, and muted gold.
            </p>
            <p className="text-sm text-brand-dark/75 leading-relaxed">
              Each piece is paired with a Mindful Resonance Guide—suggesting ideal placement and a short 5-minute visual meditation so your art becomes part of your daily wellbeing.
            </p>

            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-3 pt-4 border-t border-[#EAE3DB]">
              <div className="bg-brand-card border border-[#EAE3DB] rounded-xl p-3.5 text-center">
                <div className="font-serif text-xl md:text-2xl font-bold text-brand-dark">100%</div>
                <div className="text-[11px] text-brand-dark/60 mt-0.5">Original Art</div>
              </div>
              <div className="bg-brand-card border border-[#EAE3DB] rounded-xl p-3.5 text-center">
                <div className="font-serif text-xl md:text-2xl font-bold text-brand-dark">4.9★</div>
                <div className="text-[11px] text-brand-dark/60 mt-0.5">Collector Rating</div>
              </div>
              <div className="bg-brand-card border border-[#EAE3DB] rounded-xl p-3.5 text-center">
                <div className="font-serif text-xl md:text-2xl font-bold text-brand-dark">Pan-India</div>
                <div className="text-[11px] text-brand-dark/60 mt-0.5">Safe Shipping</div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Four Pillars */}
      <section className="bg-brand-light border-y border-[#EAE3DB] py-14 md:py-20 px-4 md:px-8">
        <div className="max-w-7xl mx-auto">
          <motion.div {...fadeUp} className="text-center max-w-xl mx-auto mb-10 space-y-2">
            <span className="text-xs font-bold uppercase tracking-widest text-brand-accent">
              Our Craft
            </span>
            <h2 className="font-serif text-2xl md:text-4xl text-brand-dark">
              The Raaga Promise
            </h2>
          </motion.div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {pillars.map((item, idx) => {
              const Icon = item.icon;
              return (
                <motion.div
                  key={item.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.45, delay: idx * 0.08 }}
                  className="bg-brand-card border border-[#EAE3DB] rounded-2xl p-6 space-y-3 shadow-2xs hover:shadow-md transition-shadow"
                >
                  <div className="w-10 h-10 rounded-full bg-brand-accent/15 text-brand-accent flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-serif text-lg text-brand-dark">{item.title}</h3>
                  <p className="text-xs text-brand-dark/70 leading-relaxed">{item.desc}</p>
                </motion.div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="max-w-5xl mx-auto px-4 md:px-8 py-14 md:py-20 text-center space-y-5">
        <motion.div {...fadeUp} className="space-y-4">
          <h2 className="font-serif text-2xl md:text-4xl text-brand-dark">
            Find the Canvas That Speaks to You
          </h2>
          <p className="text-sm text-brand-dark/65 max-w-lg mx-auto">
            Browse our curated gallery of spiritual, mandala, and minimalist artworks—or watch behind-the-scenes studio reels.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/"
              className="bg-brand-dark hover:bg-brand-dark/90 text-white text-xs font-bold uppercase tracking-widest px-7 py-3.5 rounded-full transition-all inline-flex items-center gap-2"
            >
              <span>Explore Gallery</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </motion.div>
      </section>
    </div>
  );
}
