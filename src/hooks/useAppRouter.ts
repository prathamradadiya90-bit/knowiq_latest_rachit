import { useCallback, useEffect, useState } from 'react';

export type AppTabId = 'home' | 'growth' | 'friends' | 'me';
export type InfoPageId = 'science' | 'privacy' | 'terms';

export interface ParsedRoute {
  tab: AppTabId;
  infoPage: InfoPageId | null;
  duelCode: string | null;
  inviteCode: string | null;
  openDaily: boolean;
  dailyNumber: number | null;
  pathname: string;
}

export function parseAppPathname(pathname: string, search = ''): ParsedRoute {
  const clean = (pathname || '/').replace(/\/+$/, '') || '/';
  const lower = clean.toLowerCase();

  let refCode: string | null = null;
  if (search) {
    try {
      const params = new URLSearchParams(search);
      const rawRef = params.get('ref')?.trim().toUpperCase();
      if (rawRef && /^[A-Z0-9_-]{4,24}$/.test(rawRef)) {
        refCode = rawRef;
      }
    } catch {
      // Ignore malformed query strings
    }
  }

  const inviteMatch = clean.match(/^\/invite\/([a-zA-Z0-9_-]{4,24})$/i);
  if (inviteMatch) {
    return {
      tab: 'home',
      infoPage: null,
      duelCode: null,
      inviteCode: inviteMatch[1].toUpperCase(),
      openDaily: false,
      dailyNumber: null,
      pathname: clean,
    };
  }

  if (lower === '/science') {
    return { tab: 'home', infoPage: 'science', duelCode: null, inviteCode: refCode, openDaily: false, dailyNumber: null, pathname: clean };
  }
  if (lower === '/privacy') {
    return { tab: 'home', infoPage: 'privacy', duelCode: null, inviteCode: refCode, openDaily: false, dailyNumber: null, pathname: clean };
  }
  if (lower === '/terms') {
    return { tab: 'home', infoPage: 'terms', duelCode: null, inviteCode: refCode, openDaily: false, dailyNumber: null, pathname: clean };
  }
  if (lower === '/growth') {
    return { tab: 'growth', infoPage: null, duelCode: null, inviteCode: refCode, openDaily: false, dailyNumber: null, pathname: clean };
  }
  if (lower === '/friends' || lower === '/leagues' || lower === '/duels') {
    return { tab: 'friends', infoPage: null, duelCode: null, inviteCode: refCode, openDaily: false, dailyNumber: null, pathname: clean };
  }
  if (lower === '/me' || lower === '/profile' || lower === '/settings') {
    return { tab: 'me', infoPage: null, duelCode: null, inviteCode: refCode, openDaily: false, dailyNumber: null, pathname: clean };
  }
  const duelMatch = clean.match(/^\/duel\/([a-zA-Z0-9_-]{3,24})$/i);
  if (duelMatch) {
    return {
      tab: 'friends',
      infoPage: null,
      duelCode: duelMatch[1].toUpperCase(),
      inviteCode: refCode,
      openDaily: false,
      dailyNumber: null,
      pathname: clean,
    };
  }
  const dailyNumMatch = clean.match(/^\/daily\/(\d{1,5})$/i);
  if (dailyNumMatch) {
    return {
      tab: 'home',
      infoPage: null,
      duelCode: null,
      inviteCode: refCode,
      openDaily: true,
      dailyNumber: parseInt(dailyNumMatch[1], 10),
      pathname: clean,
    };
  }
  if (lower === '/daily') {
    return { tab: 'home', infoPage: null, duelCode: null, inviteCode: refCode, openDaily: true, dailyNumber: null, pathname: clean };
  }

  return { tab: 'home', infoPage: null, duelCode: null, inviteCode: refCode, openDaily: false, dailyNumber: null, pathname: clean };
}

export function tabToPath(tab: AppTabId): string {
  switch (tab) {
    case 'home':
      return '/';
    case 'growth':
      return '/growth';
    case 'friends':
      return '/friends';
    case 'me':
      return '/me';
  }
}

const ROUTE_META: Record<string, { title: string; description: string }> = {
  '/': {
    title: 'KnowIQ — Play smart. Grow sharper.',
    description:
      'Daily 5-minute cognitive skills training across 12 themed worlds, 13 cognitive skills across 4 core pillars, seeded multiplayer duels, and the Global Daily Puzzle.',
  },
  '/worlds': {
    title: 'KnowIQ — 12 Cognitive Worlds',
    description: 'Explore 12 themed learning worlds with adaptive puzzles, daily quests, and boss challenges.',
  },
  '/daily': {
    title: 'KnowIQ — Global Daily Puzzle',
    description: 'Solve today’s 5-puzzle Global Daily Challenge and compare shareable grids with friends.',
  },
  '/growth': {
    title: 'KnowIQ — Cognitive Radar, Mind Coach & Trophies',
    description: 'Inspect your 6-axis cognitive radar, 28-day consistency heatmap, Adaptive Mind Coach, and 12-trophy vault.',
  },
  '/friends': {
    title: 'KnowIQ — Seeded Duels & Weekly Leagues',
    description: 'Challenge friends to 1v1 seeded duels, claim weekly co-op quests, and climb 5 league tiers.',
  },
  '/me': {
    title: 'KnowIQ — Profile, Cloud Sync & Preferences',
    description: 'Manage your avatar, Google Cloud Sync, offline PWA app install, accessibility comfort, and backups.',
  },
  '/science': {
    title: 'KnowIQ — Methodology & Cognitive Science',
    description: 'How KnowIQ adapts puzzle difficulty with guessing-corrected Elo and spaced-repetition review.',
  },
  '/privacy': {
    title: 'KnowIQ — Privacy & Under-13 Safe Explorer',
    description: 'Local-first guest play, optional encrypted cloud sync, and COPPA-aligned Under-13 Safe Explorer Mode.',
  },
  '/terms': {
    title: 'KnowIQ — Terms & Non-Clinical Disclaimer',
    description: 'Educational framing, fair play rules, and non-clinical cognitive skill index disclosure.',
  },
};

function upsertMetaTag(selector: string, attr: 'name' | 'property', key: string, content: string) {
  let el = document.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function useAppRouter() {
  const [route, setRoute] = useState<ParsedRoute>(() =>
    parseAppPathname(
      typeof window !== 'undefined' ? window.location.pathname : '/',
      typeof window !== 'undefined' ? window.location.search : ''
    )
  );

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseAppPathname(window.location.pathname, window.location.search));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    const key = route.infoPage
      ? `/${route.infoPage}`
      : route.duelCode
        ? '/friends'
        : route.openDaily
          ? '/daily'
          : tabToPath(route.tab);

    const meta = ROUTE_META[key] ?? ROUTE_META['/'];
    const resolvedTitle = route.duelCode ? `KnowIQ — Duel ${route.duelCode}` : meta.title;
    document.title = resolvedTitle;

    const canonicalUrl = `${window.location.origin}${route.pathname || '/'}`;
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);

    upsertMetaTag('meta[name="description"]', 'name', 'description', meta.description);
    upsertMetaTag('meta[property="og:title"]', 'property', 'og:title', resolvedTitle);
    upsertMetaTag('meta[property="og:description"]', 'property', 'og:description', meta.description);
    upsertMetaTag('meta[property="og:url"]', 'property', 'og:url', canonicalUrl);
  }, [route]);

  const navigate = useCallback((to: string, replace = false) => {
    if (typeof window !== 'undefined' && `${window.location.pathname}${window.location.search}` !== to) {
      if (replace) {
        window.history.replaceState({}, '', to);
      } else {
        window.history.pushState({}, '', to);
      }
    }
    const [pathOnly, queryOnly = ''] = to.split('?');
    setRoute(parseAppPathname(pathOnly, queryOnly ? `?${queryOnly}` : ''));
  }, []);

  return { route, navigate };
}
