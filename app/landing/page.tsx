/**
 * Landing Page
 *
 * Public landing page for non-authenticated users
 * Shows platform features and encourages sign up
 */

'use client';

import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { ArrowRight, Menu, X } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useTranslation } from '@/lib/useTranslation';
import { DemoMockup } from '@/components/landing/DemoMockups';

export default function LandingPage() {
  const { t, translationsReady } = useTranslation();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeDemo, setActiveDemo] = useState('flashcards');
  const [demoAnimating, setDemoAnimating] = useState(false);
  const [indicatorPosition, setIndicatorPosition] = useState({ left: 0, top: 0, width: 0, height: 0 });
  const demoContainerRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const heroContentRef = useRef<HTMLDivElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);

  // Consolidated scroll handler with parallax effects
  useEffect(() => {
    let rafId: number | null = null;
    let ticking = false;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const handleScroll = () => {
      if (ticking) return;
      ticking = true;

      rafId = requestAnimationFrame(() => {
        // Update navbar scroll state
        setIsScrolled(window.scrollY > 50);

        if (!prefersReducedMotion) {
          // Hero parallax effect
          if (heroRef.current && heroContentRef.current) {
            const heroRect = heroRef.current.getBoundingClientRect();
            const progress = Math.max(0, Math.min(1, -heroRect.top / (heroRect.height * 0.8)));
            
            const translateY = progress * 40;
            const scale = 1 - progress * 0.08;
            const opacity = Math.max(0, 1 - progress * 1.1);

            heroContentRef.current.style.transform = `translateY(${translateY}px) scale(${scale})`;
            heroContentRef.current.style.opacity = opacity.toString();
          }

          // Preview parallax effect
          if (previewRef.current) {
            const previewRect = previewRef.current.getBoundingClientRect();
            const progress = Math.max(0, Math.min(1, (window.innerHeight - previewRect.top) / (window.innerHeight * 0.9)));
            
            const scale = 0.94 + progress * 0.06;
            previewRef.current.style.transform = `scale(${scale})`;
          }
        }

        ticking = false;
      });
    };

    window.addEventListener('scroll', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
      }
    };
  }, []);

  // Scroll reveal animations
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
          }
        });
      },
      { threshold: 0.1 }
    );

    // Small delay to ensure DOM is ready
    const timeout = setTimeout(() => {
      document.querySelectorAll('.reveal').forEach((el) => {
        el.classList.add('animate');
        observer.observe(el);
      });
    }, 50);

    return () => {
      clearTimeout(timeout);
      observer.disconnect();
      // Clean up animations on unmount
      document.querySelectorAll('.reveal').forEach((el) => {
        el.classList.remove('animate', 'visible');
      });
    };
  }, []);

  // Update sliding indicator position
  useEffect(() => {
    const updateIndicator = () => {
      const activeButton = document.querySelector(`[data-demo="${activeDemo}"]`) as HTMLButtonElement;
      const container = demoContainerRef.current;
      
      if (activeButton && container) {
        setIndicatorPosition({
          left: activeButton.offsetLeft,
          top: activeButton.offsetTop,
          width: activeButton.offsetWidth,
          height: activeButton.offsetHeight,
        });
      }
    };

    updateIndicator();
    
    // Update on window resize
    window.addEventListener('resize', updateIndicator);
    return () => window.removeEventListener('resize', updateIndicator);
  }, [activeDemo]);

  const demoOptions = [
    { id: 'flashcards', label: 'Flashcards' },
    { id: 'notities', label: t('landing_demo_notities') },
    { id: 'mind-maps', label: 'Mind Maps' },
    { id: 'artisan', label: 'Artisan' },
    { id: 'leersets', label: t('landing_demo_leersets') },
    { id: 'tekeningen', label: t('landing_demo_tekeningen') },
    { id: 'spelletjes', label: t('landing_demo_spelletjes') },
  ];

  const handleDemoChange = (id: string) => {
    if (activeDemo === id) return;
    setDemoAnimating(true);
    setActiveDemo(id);
    setTimeout(() => setDemoAnimating(false), 500);
  };

  // While translations load, show skeletons — never raw i18n keys
  if (!translationsReady) {
    return (
      <div className="min-h-screen bg-background">
        <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/80 backdrop-blur">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-2">
              <img src="/icons/aetherlearn/icon-96x96.png" alt="" className="h-4 w-4" />
              <span className="font-display text-xl font-semibold">AetherLearn</span>
            </div>
            <div className="hidden items-center gap-8 md:flex">
              <span className="h-4 w-14 animate-pulse rounded bg-muted" />
              <span className="h-8 w-24 animate-pulse rounded-md bg-muted" />
            </div>
          </div>
        </nav>

        <section className="px-4 pb-20 pt-40 md:pb-32 md:pt-56">
          <div className="mx-auto max-w-4xl space-y-6 text-center">
            <div className="mx-auto h-8 w-44 animate-pulse rounded-full bg-muted" />
            <div className="mx-auto h-14 w-3/4 animate-pulse rounded-lg bg-muted md:h-20" />
            <div className="mx-auto h-14 w-2/3 animate-pulse rounded-lg bg-muted md:h-20" />
            <div className="mx-auto h-5 w-1/2 animate-pulse rounded bg-muted" />
            <div className="mx-auto mt-8 h-12 w-48 animate-pulse rounded-md bg-muted" />
          </div>
        </section>

        <section className="border-t border-border px-4 py-20 md:py-32">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto mb-16 h-10 w-72 animate-pulse rounded-lg bg-muted" />
            <div className="flex flex-col gap-8 lg:flex-row">
              <div className="hidden w-48 flex-col gap-2 lg:flex">
                {Array.from({ length: 7 }).map((_, i) => (
                  <div key={i} className="h-11 animate-pulse rounded-lg bg-muted" />
                ))}
              </div>
              <div className="aspect-video flex-1 animate-pulse rounded-2xl bg-muted" />
            </div>
          </div>
        </section>

        <section className="border-t border-border bg-secondary/20 px-4 py-20 md:py-32">
          <div className="mx-auto max-w-2xl space-y-6">
            <div className="mx-auto mb-12 h-10 w-64 animate-pulse rounded-lg bg-muted" />
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-5 animate-pulse rounded bg-muted" style={{ width: `${85 - i * 8}%` }} />
            ))}
          </div>
        </section>

        <section className="border-t border-border px-4 py-20 md:py-32">
          <div className="mx-auto max-w-2xl space-y-4 text-center">
            <div className="mx-auto h-12 w-56 animate-pulse rounded-lg bg-muted" />
            <div className="mx-auto h-5 w-2/3 animate-pulse rounded bg-muted" />
            <div className="mx-auto mt-8 h-12 w-48 animate-pulse rounded-md bg-muted" />
          </div>
        </section>

        <footer className="border-t border-border px-4 py-12">
          <div className="mx-auto flex h-5 max-w-6xl animate-pulse rounded bg-muted" />
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background scrollbar-hide">
      <style>{`
        @keyframes heroFadeUp {
          from {
            opacity: 0;
            transform: translateY(32px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .reveal {
          opacity: 1;
          transform: translateY(0);
        }

        .reveal.animate {
          opacity: 0;
          transform: translateY(32px);
          transition: opacity 1s cubic-bezier(0.16,1,0.3,1), transform 1s cubic-bezier(0.16,1,0.3,1);
        }

        .reveal.visible {
          opacity: 1;
          transform: translateY(0);
        }

        .demo-button {
          transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .demo-button:active {
          transform: scale(0.95);
        }

        .demo-indicator {
          position: absolute;
          left: 0;
          top: 0;
          background: white;
          border-radius: 0.5rem;
          transition: top 0.3s cubic-bezier(0.4, 0, 0.2, 1), height 0.3s cubic-bezier(0.4, 0, 0.2, 1), left 0.3s cubic-bezier(0.4, 0, 0.2, 1), width 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          z-index: 0;
          box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
        }

        .glass-nav {
          background: var(--background);
          background: color-mix(in oklch, var(--background) 88%, transparent);
          backdrop-filter: blur(20px) saturate(140%);
          -webkit-backdrop-filter: blur(20px) saturate(140%);
          border-bottom: 1px solid var(--border);
        }

        @media (prefers-reduced-motion: reduce) {
          .reveal,
          .reveal.visible,
          .demo-button,
          .demo-indicator {
            animation: none;
            transition: none;
            opacity: 1;
            transform: none;
          }
        }

        .will-change-transform {
          will-change: transform;
        }
      `}</style>

      {/* Navbar */}
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled ? 'glass-nav' : 'bg-transparent'
      }`}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-2">
              <img 
                src="/icons/aetherlearn/icon-96x96.png" 
                alt="AetherLearn" 
                className="h-4 w-4"
              />
              <span className="font-display text-xl font-semibold">AetherLearn</span>
            </div>
            
            <div className="hidden md:flex items-center gap-8">
              <Link href="/login" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                {t('home_login')}
              </Link>
              <Button asChild size="sm">
                <Link href="/register">
                  {t('landing_nav_signup')}
                </Link>
              </Button>
            </div>

            <button
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-border bg-background p-4">
            <div className="flex flex-col gap-4">
              <Link href="/login" className="text-sm text-muted-foreground hover:text-foreground">
                {t('home_login')}
              </Link>
              <Button asChild size="sm" className="w-full">
                <Link href="/register">
                  {t('landing_nav_signup')}
                </Link>
              </Button>
            </div>
          </div>
        )}
      </nav>

      {/* Hero Section */}
      <section ref={heroRef} className="relative overflow-hidden px-4 py-32 md:py-48 pt-32 scroll-smooth">
        <div 
          ref={heroContentRef}
          className="mx-auto max-w-4xl text-center will-change-transform"
          style={{ transformOrigin: 'center top' }}
        >
          <div className="reveal inline-flex items-center gap-2 rounded-full border border-border bg-secondary/50 px-4 py-2 text-sm text-muted-foreground mb-6" style={{ transitionDelay: '0.1s' }}>
            <img src="/icons/aetherlearn/icon-96x96.png" alt="AetherLearn" className="h-4 w-4" />
            <span>{t('landing_badge')}</span>
          </div>
          <h1 className="reveal font-display text-5xl font-semibold leading-tight md:text-7xl" style={{ transitionDelay: '0.2s' }}>
            {t('landing_hero_title_1')}
            <br />
            {t('landing_hero_title_2')}
          </h1>
          <p className="reveal mt-6 text-lg text-muted-foreground md:text-xl" style={{ transitionDelay: '0.35s' }}>
            {t('landing_hero_subtitle')}
          </p>
          <div className="reveal mt-10 flex flex-col gap-4 sm:flex-row sm:justify-center" style={{ transitionDelay: '0.5s' }}>
            <Button 
              asChild 
              size="lg" 
              className="text-base hover:scale-102 active:scale-100 transition-transform duration-150"
            >
              <Link href="/register">
                {t('register_submit')}
                <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Interactive Demo Section */}
      <section id="demo" className="border-t border-border px-4 py-20 md:py-32">
        <div className="mx-auto max-w-6xl">
          <h2 className="font-display text-3xl font-semibold text-center md:text-4xl mb-4">
            {t('landing_demo_title')}
          </h2>
          <p className="text-center text-muted-foreground mb-16">
            {t('landing_demo_subtitle')}
          </p>

          <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
            {/* Tab Navigation — horizontal scrollable pills on mobile, vertical list on desktop */}
            <div 
              ref={demoContainerRef}
              className="relative flex flex-row gap-2 w-full overflow-x-auto lg:flex-col lg:w-48 lg:flex-shrink-0 lg:overflow-visible"
            >
              {/* Sliding Indicator */}
              <div 
                className="demo-indicator"
                style={{
                  left: indicatorPosition.left,
                  top: indicatorPosition.top,
                  width: indicatorPosition.width,
                  height: indicatorPosition.height,
                }}
              />
              
              {demoOptions.map((option, index) => (
                <button
                  key={option.id}
                  data-demo={option.id}
                  onClick={() => handleDemoChange(option.id)}
                  className={`demo-button relative z-10 shrink-0 whitespace-nowrap text-left px-4 py-3 rounded-lg transition-all lg:shrink ${
                    activeDemo === option.id
                      ? 'text-black font-medium'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {/* Big Preview with Animation */}
            <div 
              ref={previewRef}
              className={`flex-1 aspect-video bg-secondary rounded-2xl overflow-hidden flex items-stretch justify-center min-w-0 transition-all duration-300 ${
                demoAnimating ? 'border-white/40 shadow-[0_0_40px_rgba(255,255,255,0.03)]' : ''
              }`}
            >
              <div
                className={`h-full w-full transition-all duration-300 ${
                  demoAnimating ? 'opacity-0 translate-y-1' : 'opacity-100 translate-y-0'
                }`}
              >
                <DemoMockup id={activeDemo} />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section - Minimal Bullet Points with Scroll Reveal */}
      <section className="border-t border-border bg-secondary/20 px-4 py-20 md:py-32">
        <div className="mx-auto max-w-4xl">
          <h2 className="font-display text-3xl font-semibold text-center md:text-4xl mb-16">
            {t('landing_features_title')}
          </h2>
          
          <div className="space-y-6 max-w-2xl mx-auto">
            {[1, 2, 4, 5, 7].map((featureNum, index) => (
              <div
                key={featureNum}
                className="reveal flex gap-4"
                style={{ transitionDelay: `${index * 70}ms` }}
              >
                <div className="w-2 h-2 rounded-full bg-primary mt-2 flex-shrink-0" />
                <p className="text-muted-foreground">
                  {t(`landing_feature_${featureNum}`)}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="border-t border-border bg-gradient-to-b from-secondary/30 to-background px-4 py-20 md:py-32">
        <div className="mx-auto max-w-2xl text-center">
          <img 
            src="/icons/aetherlearn/icon-96x96.png" 
            alt="AetherLearn" 
            className="h-10 w-10 mx-auto mb-6"
          />
          <h2 className="font-display text-3xl font-semibold md:text-4xl">
            {t('landing_cta_title')}
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            {t('landing_cta_subtitle')}
          </p>
          <Button 
            asChild 
            size="lg" 
            className="mt-8 text-base hover:scale-102 active:scale-100 transition-transform duration-150"
          >
            <Link href="/register">
              {t('register_submit')}
              <ArrowRight className="ml-2 h-5 w-5" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border px-4 py-12">
        <div className="mx-auto max-w-6xl flex flex-col gap-4 md:flex-row md:justify-between md:items-center text-sm text-muted-foreground">
          <div className="flex items-center gap-2">
            <img 
              src="/icons/aetherlearn/icon-96x96.png" 
              alt="AetherLearn" 
              className="h-5 w-5"
            />
            <span className="font-display font-semibold">AetherLearn</span>
          </div>
          <p>{t('landing_footer_rights')}</p>
          <div className="flex gap-6">
            <Link href="/terms" className="hover:text-foreground">
              {t('home_footer_terms')}
            </Link>
            <Link href="/privacy" className="hover:text-foreground">
              Privacy
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
