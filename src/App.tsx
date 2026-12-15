import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {
  Award,
  CheckCircle2,
  Coffee,
  Menu,
  Moon,
  RefreshCw,
  Search,
  Sun,
  X,
  AlertCircle,
} from 'lucide-react';

interface CoffeeItem {
  id: number;
  name: string;
  votes: number;
}

interface ToastMessage {
  id: number;
  type: 'success' | 'error';
  text: string;
}

const COFFEE_MEDIA: Record<string, {image: string; notes: string}> = {
  Cappuccino: {
    image: '/src/assets/images/coffee_cappuccino_1797322572277.jpg',
    notes: 'Velvety microfoam, double espresso, and delicate cocoa dusting.',
  },
  Espresso: {
    image: '/src/assets/images/coffee_espresso_1797322571853.jpg',
    notes: 'Rich single-origin extraction crowned with golden tiger-striped crema.',
  },
  Latte: {
    image: '/src/assets/images/coffee_latte_1797322573111.jpg',
    notes: 'Silky steamed milk folded smoothly over balanced espresso.',
  },
  Mocha: {
    image: '/src/assets/images/coffee_mocha_1797322572871.jpg',
    notes: 'Dark artisan chocolate melted into espresso and steamed cream.',
  },
  Americano: {
    image: '/src/assets/images/coffee_americano_1797322572573.jpg',
    notes: 'Crisp hot water poured beneath aromatic espresso for clean depth.',
  },
  Macchiato: {
    image: '/src/assets/images/coffee_macchiato_1797322573365.jpg',
    notes: 'Bold espresso shot marked with a spoonful of sweet microfoam.',
  },
};

function getCoffeeVisual(name: string) {
  return (
    COFFEE_MEDIA[name] ?? {
      image: '/src/assets/images/coffee_espresso_1797322571853.jpg',
      notes: 'Signature house-roasted coffee contender.',
    }
  );
}

function CoffeeImage({
  src,
  alt,
  title,
  className = '',
}: {
  src: string;
  alt: string;
  title: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex h-full w-full flex-col items-center justify-center gap-2 bg-[#EFE6DA] text-[#6B5344] dark:bg-[#241A13] dark:text-[#CBB8A6] ${className}`}
      >
        <Coffee className="h-8 w-8 opacity-70" aria-hidden="true" />
        <span className="font-display text-lg font-semibold">{title}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export default function App() {
  const [items, setItems] = useState<CoffeeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [pendingCounts, setPendingCounts] = useState<Record<number, number>>({});
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = window.localStorage.getItem('brew-battle-theme');
      if (saved === 'dark') return true;
      if (saved === 'light') return false;
      return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    try {
      window.localStorage.setItem('brew-battle-theme', isDark ? 'dark' : 'light');
    } catch {
      // Ignore storage failures
    }
  }, [isDark]);

  const pushToast = useCallback((type: 'success' | 'error', text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 10000);
    setToasts((prev) => [...prev.slice(-3), {id, type, text}]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }, []);

  const fetchItems = useCallback(async () => {
    setErrorMsg(null);
    try {
      const res = await fetch('/items', {
        method: 'GET',
        headers: {Accept: 'application/json'},
      });
      if (!res.ok) {
        throw new Error(`Server returned HTTP ${res.status}`);
      }
      const data = await res.json();
      if (!Array.isArray(data)) {
        throw new Error('Unexpected response format from /items');
      }
      setItems(
        data.map((entry: CoffeeItem) => ({
          id: Number(entry.id),
          name: String(entry.name),
          votes: Number(entry.votes),
        }))
      );
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Unable to reach the coffee voting database.';
      setErrorMsg(msg);
      pushToast('error', 'Could not load coffee standings from the server.');
    } finally {
      setLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    fetchItems();
  }, [fetchItems]);

  const handleVote = useCallback(
    async (itemId: number) => {
      setPendingCounts((prev) => ({
        ...prev,
        [itemId]: (prev[itemId] ?? 0) + 1,
      }));

      try {
        const res = await fetch(`/items/${encodeURIComponent(itemId)}/vote`, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
          },
        });

        const payload = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(payload.error || `Vote failed (HTTP ${res.status})`);
        }

        const updated: CoffeeItem = {
          id: Number(payload.id),
          name: String(payload.name),
          votes: Number(payload.votes),
        };

        setItems((prev) => {
          const exists = prev.some((entry) => entry.id === updated.id);
          if (!exists) return [...prev, updated];
          return prev.map((entry) => (entry.id === updated.id ? updated : entry));
        });

        pushToast(
          'success',
          `Vote recorded for ${updated.name} (${updated.votes} ${updated.votes === 1 ? 'vote' : 'votes'}).`
        );
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : 'Network error while casting vote.';
        pushToast('error', msg);
      } finally {
        setPendingCounts((prev) => ({
          ...prev,
          [itemId]: Math.max(0, (prev[itemId] ?? 1) - 1),
        }));
      }
    },
    [pushToast]
  );

  const sortedItems = useMemo(() => {
    return [...items].sort((a, b) => {
      if (b.votes !== a.votes) return b.votes - a.votes;
      return a.id - b.id;
    });
  }, [items]);

  const totalVotes = useMemo(
    () => sortedItems.reduce((sum, item) => sum + item.votes, 0),
    [sortedItems]
  );

  const leader = sortedItems[0] ?? null;
  const runnerUp = sortedItems[1] ?? null;
  const leaderId = leader && leader.votes > 0 ? leader.id : null;
  const leaderShare =
    leader && totalVotes > 0 ? Math.round((leader.votes / totalVotes) * 100) : 0;
  const leadMargin = leader && runnerUp ? leader.votes - runnerUp.votes : leader?.votes ?? 0;
  const topThree = sortedItems.slice(0, 3);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return sortedItems;
    return sortedItems.filter((item) => item.name.toLowerCase().includes(q));
  }, [sortedItems, searchQuery]);

  const leaderVisual = leader ? getCoffeeVisual(leader.name) : getCoffeeVisual('Cappuccino');

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#1F150E] transition-colors duration-200 dark:bg-[#140E0A] dark:text-[#F6EFE6]">
      {/* Strict 3-Zone Top Navigation Bar */}
      <header className="sticky top-0 z-40 border-b border-[#1F150E]/10 bg-[#FAF7F2]/95 backdrop-blur-md dark:border-[#F6EFE6]/12 dark:bg-[#140E0A]/95">
        <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-8 px-6">
          <a
            href="#top"
            className="font-display shrink-0 whitespace-nowrap text-xl font-bold tracking-tight text-[#1F150E] dark:text-[#F6EFE6]"
          >
            BREW BATTLE
          </a>

          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-7 md:flex"
          >
            <a
              href="#contenders"
              className="shrink-0 whitespace-nowrap border-b-2 border-transparent py-1 text-sm font-medium text-[#5C4637] transition-colors hover:border-[#9A4608] hover:text-[#1F150E] dark:text-[#CBB8A6] dark:hover:border-[#D98A3C] dark:hover:text-[#F6EFE6]"
            >
              Contenders
            </a>
            <a
              href="#leaderboard"
              className="shrink-0 whitespace-nowrap border-b-2 border-transparent py-1 text-sm font-medium text-[#5C4637] transition-colors hover:border-[#9A4608] hover:text-[#1F150E] dark:text-[#CBB8A6] dark:hover:border-[#D98A3C] dark:hover:text-[#F6EFE6]"
            >
              Leaderboard
            </a>
            <a
              href="#analytics"
              className="shrink-0 whitespace-nowrap border-b-2 border-transparent py-1 text-sm font-medium text-[#5C4637] transition-colors hover:border-[#9A4608] hover:text-[#1F150E] dark:text-[#CBB8A6] dark:hover:border-[#D98A3C] dark:hover:text-[#F6EFE6]"
            >
              Analytics
            </a>
            <a
              href="#about"
              className="shrink-0 whitespace-nowrap border-b-2 border-transparent py-1 text-sm font-medium text-[#5C4637] transition-colors hover:border-[#9A4608] hover:text-[#1F150E] dark:text-[#CBB8A6] dark:hover:border-[#D98A3C] dark:hover:text-[#F6EFE6]"
            >
              Craft
            </a>
          </nav>

          <div className="flex shrink-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setIsDark((prev) => !prev)}
              aria-label="Toggle dark and light mode"
              className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-[#1F150E]/12 bg-white px-4 py-2 text-sm font-semibold text-[#1F150E] transition-colors hover:bg-[#F3ECE2] dark:border-[#F6EFE6]/14 dark:bg-[#211812] dark:text-[#F6EFE6] dark:hover:bg-[#2A1F17]"
            >
              {isDark ? (
                <>
                  <Sun className="h-4 w-4 text-[#D98A3C]" aria-hidden="true" />
                  <span>Light Mode</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 text-[#9A4608]" aria-hidden="true" />
                  <span>Dark Mode</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
              className="inline-flex h-11 w-11 items-center justify-center rounded-lg border border-[#1F150E]/12 bg-white text-[#1F150E] md:hidden dark:border-[#F6EFE6]/14 dark:bg-[#211812] dark:text-[#F6EFE6]"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            aria-label="Mobile Navigation"
            className="flex flex-col border-t border-[#1F150E]/10 bg-[#FAF7F2] px-6 py-3 md:hidden dark:border-[#F6EFE6]/12 dark:bg-[#140E0A]"
          >
            {[
              {href: '#contenders', label: 'Contenders'},
              {href: '#leaderboard', label: 'Leaderboard'},
              {href: '#analytics', label: 'Analytics'},
              {href: '#about', label: 'Craft'},
            ].map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileMenuOpen(false)}
                className="border-b border-[#1F150E]/8 py-3 text-base font-medium text-[#5C4637] last:border-b-0 dark:border-[#F6EFE6]/10 dark:text-[#CBB8A6]"
              >
                {link.label}
              </a>
            ))}
          </nav>
        )}
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="py-12 lg:py-16">
          <div className="mx-auto grid max-w-7xl grid-cols-1 items-stretch gap-10 px-6 lg:grid-cols-12 lg:gap-12">
            <div className="flex flex-col justify-center lg:col-span-7">
              <p className="mb-3 text-sm font-semibold text-[#9A4608] dark:text-[#D98A3C]">
                Every Cup Has a Champion.
              </p>
              <h1 className="font-display mb-5 max-w-[18ch] text-balance text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl lg:text-[3.5rem]">
                Cast Your Vote in the Roast House Championship
              </h1>
              <p className="mb-7 max-w-[54ch] text-base leading-relaxed text-[#5C4637] sm:text-lg dark:text-[#CBB8A6]">
                Six signature espresso and milk pours compete head-to-head. Every vote is written directly to our SQLite database and ranked instantaneously across the live leaderboard.
              </p>

              <div className="mb-9 flex flex-wrap items-center gap-3.5">
                <a
                  href="#contenders"
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center whitespace-nowrap rounded-lg bg-[#9A4608] px-6 py-2.5 text-sm font-semibold text-white transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#7D3805] dark:bg-[#D98A3C] dark:text-[#140E0A] dark:hover:bg-[#E59C52]"
                >
                  Vote for a Coffee
                </a>
                <a
                  href="#leaderboard"
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-[#1F150E]/14 bg-white px-6 py-2.5 text-sm font-semibold text-[#1F150E] transition-colors hover:bg-[#F3ECE2] dark:border-[#F6EFE6]/16 dark:bg-[#211812] dark:text-[#F6EFE6] dark:hover:bg-[#2A1F17]"
                >
                  View Top 3 Podium
                </a>
              </div>

              <div className="grid grid-cols-3 gap-5 border-t border-[#1F150E]/10 pt-6 dark:border-[#F6EFE6]/12">
                <div>
                  <span className="block text-xs font-medium text-[#7A6353] dark:text-[#9E8978]">
                    Total Votes Cast
                  </span>
                  <strong className="font-mono-nums mt-1 block text-2xl font-bold">
                    {totalVotes}
                  </strong>
                </div>
                <div>
                  <span className="block text-xs font-medium text-[#7A6353] dark:text-[#9E8978]">
                    Current Leader
                  </span>
                  <strong className="mt-1 block truncate text-2xl font-bold">
                    {leader && leader.votes > 0 ? leader.name : leader ? 'Tied at 0' : '—'}
                  </strong>
                </div>
                <div>
                  <span className="block text-xs font-medium text-[#7A6353] dark:text-[#9E8978]">
                    Active Contenders
                  </span>
                  <strong className="font-mono-nums mt-1 block text-2xl font-bold">
                    {sortedItems.length}
                  </strong>
                </div>
              </div>
            </div>

            {/* Hero Spotlight: Current Leader */}
            <aside
              aria-label="Current Coffee Champion Spotlight"
              className="flex flex-col overflow-hidden rounded-2xl border border-[#1F150E]/12 bg-white shadow-sm lg:col-span-5 dark:border-[#F6EFE6]/12 dark:bg-[#211812]"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#F3ECE2] dark:bg-[#1B130E]">
                <CoffeeImage
                  src={leaderVisual.image}
                  alt={leader ? `${leader.name} specialty coffee` : 'Coffee Champion'}
                  title={leader?.name ?? 'BREW BATTLE'}
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                <div className="absolute inset-x-6 bottom-5 text-white">
                  <p className="mb-1 text-xs font-semibold text-[#F3D2A8]">
                    {leader && leader.votes > 0
                      ? 'Rank #1 · Coffee Champion'
                      : 'Rank #1 · Opening Contender'}
                  </p>
                  <h2 className="font-display text-3xl font-bold leading-tight">
                    {leader ? leader.name : 'Loading...'}
                  </h2>
                </div>
              </div>

              <div className="flex flex-1 items-center justify-between gap-4 p-6">
                <div>
                  <span className="block text-xs text-[#7A6353] dark:text-[#9E8978]">
                    Recorded Votes
                  </span>
                  <strong className="font-mono-nums text-2xl font-bold">
                    {leader?.votes ?? 0}
                  </strong>
                </div>
                <button
                  type="button"
                  disabled={!leader}
                  onClick={() => leader && handleVote(leader.id)}
                  className="inline-flex min-h-[44px] shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-lg bg-[#9A4608] px-5 py-2.5 text-sm font-semibold text-white transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#7D3805] disabled:cursor-not-allowed disabled:opacity-60 dark:bg-[#D98A3C] dark:text-[#140E0A] dark:hover:bg-[#E59C52]"
                >
                  {leader ? `Vote for ${leader.name}` : 'Loading...'}
                </button>
              </div>
            </aside>
          </div>
        </section>

        {/* Top 3 Leaderboard & Voting Analytics */}
        <section
          id="leaderboard"
          className="border-t border-[#1F150E]/10 py-14 lg:py-16 dark:border-[#F6EFE6]/12"
        >
          <div className="mx-auto max-w-7xl px-6">
            <div className="mb-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="mb-1.5 text-sm font-semibold text-[#9A4608] dark:text-[#D98A3C]">
                  Live Standings
                </p>
                <h2 className="font-display text-2xl font-bold sm:text-4xl">
                  Top 3 Leaderboard &amp; Voting Analytics
                </h2>
              </div>
              <button
                type="button"
                onClick={fetchItems}
                className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border border-[#1F150E]/14 bg-white px-4 py-2 text-sm font-semibold text-[#1F150E] transition-colors hover:bg-[#F3ECE2] dark:border-[#F6EFE6]/16 dark:bg-[#211812] dark:text-[#F6EFE6] dark:hover:bg-[#2A1F17]"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Refresh Standings</span>
              </button>
            </div>

            <div className="grid grid-cols-1 gap-7 lg:grid-cols-2">
              {/* Top 3 Podium */}
              <div className="rounded-2xl border border-[#1F150E]/12 bg-white p-6 shadow-sm dark:border-[#F6EFE6]/12 dark:bg-[#211812]">
                <div className="mb-5 flex items-baseline justify-between border-b border-[#1F150E]/10 pb-4 dark:border-[#F6EFE6]/12">
                  <h3 className="text-lg font-bold">Top 3 Coffee Podium</h3>
                  <span className="text-xs text-[#7A6353] dark:text-[#9E8978]">
                    Updated from SQLite
                  </span>
                </div>

                <div className="flex flex-col gap-3">
                  {topThree.map((item, idx) => {
                    const isChampion = idx === 0 && item.votes > 0;
                    const share =
                      totalVotes > 0 ? Math.round((item.votes / totalVotes) * 100) : 0;
                    const visual = getCoffeeVisual(item.name);

                    return (
                      <div
                        key={item.id}
                        className={`flex items-center gap-4 rounded-xl border p-3.5 transition-colors ${
                          isChampion
                            ? 'border-[#9A4608]/35 bg-[#FFF8EE] dark:border-[#D98A3C]/45 dark:bg-[#291D14]'
                            : 'border-[#1F150E]/10 bg-[#FAF7F2] dark:border-[#F6EFE6]/10 dark:bg-[#140E0A]'
                        }`}
                      >
                        <span
                          className={`font-mono-nums w-8 shrink-0 text-base font-bold ${
                            isChampion
                              ? 'text-[#9A4608] dark:text-[#D98A3C]'
                              : 'text-[#7A6353] dark:text-[#9E8978]'
                          }`}
                        >
                          #{idx + 1}
                        </span>

                        <div className="h-11 w-14 shrink-0 overflow-hidden rounded-md bg-[#F3ECE2] dark:bg-[#1B130E]">
                          <CoffeeImage
                            src={visual.image}
                            alt={item.name}
                            title={item.name}
                            className="h-full w-full object-cover"
                          />
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate font-bold">{item.name}</span>
                            {isChampion && (
                              <span className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-[#9A4608] dark:text-[#D98A3C]">
                                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Champion</span>
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[#7A6353] dark:text-[#9E8978]">
                            {share}% of all votes
                          </p>
                        </div>

                        <div className="shrink-0 text-right">
                          <strong className="font-mono-nums block text-lg font-bold leading-tight">
                            {item.votes}
                          </strong>
                          <span className="text-xs text-[#7A6353] dark:text-[#9E8978]">
                            {item.votes === 1 ? 'vote' : 'votes'}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Voting Analytics */}
              <div
                id="analytics"
                className="rounded-2xl border border-[#1F150E]/12 bg-white p-6 shadow-sm dark:border-[#F6EFE6]/12 dark:bg-[#211812]"
              >
                <div className="mb-5 flex items-baseline justify-between border-b border-[#1F150E]/10 pb-4 dark:border-[#F6EFE6]/12">
                  <h3 className="text-lg font-bold">Voting Analytics</h3>
                  <span className="text-xs text-[#7A6353] dark:text-[#9E8978]">
                    Share of total votes
                  </span>
                </div>

                <div className="mb-6 grid grid-cols-3 gap-4 border-b border-[#1F150E]/10 pb-5 dark:border-[#F6EFE6]/12">
                  <div>
                    <span className="block text-xs text-[#7A6353] dark:text-[#9E8978]">
                      Total Votes
                    </span>
                    <strong className="font-mono-nums mt-0.5 block text-2xl font-bold">
                      {totalVotes}
                    </strong>
                  </div>
                  <div>
                    <span className="block text-xs text-[#7A6353] dark:text-[#9E8978]">
                      Leader Share
                    </span>
                    <strong className="font-mono-nums mt-0.5 block text-2xl font-bold">
                      {leaderShare}%
                    </strong>
                  </div>
                  <div>
                    <span className="block text-xs text-[#7A6353] dark:text-[#9E8978]">
                      Lead Margin
                    </span>
                    <strong className="font-mono-nums mt-0.5 block text-2xl font-bold">
                      +{leadMargin}
                    </strong>
                  </div>
                </div>

                <div className="flex flex-col gap-3.5">
                  {sortedItems.map((item) => {
                    const pct =
                      totalVotes > 0 ? Math.round((item.votes / totalVotes) * 100) : 0;
                    return (
                      <div key={item.id} className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between text-sm">
                          <span className="font-semibold">{item.name}</span>
                          <span className="font-mono-nums text-xs text-[#7A6353] dark:text-[#9E8978]">
                            {item.votes} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-[#F3ECE2] dark:bg-[#140E0A]">
                          <div
                            className="h-full rounded-full bg-[#9A4608] transition-all duration-300 dark:bg-[#D98A3C]"
                            style={{width: `${pct}%`}}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Contenders Grid */}
        <section
          id="contenders"
          className="border-t border-[#1F150E]/10 bg-[#F3ECE2] py-14 lg:py-16 dark:border-[#F6EFE6]/12 dark:bg-[#1B130E]"
        >
          <div className="mx-auto max-w-7xl px-6">
            <div className="mb-8 flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
              <div>
                <p className="mb-1.5 text-sm font-semibold text-[#9A4608] dark:text-[#D98A3C]">
                  Roast Lineup
                </p>
                <h2 className="font-display text-2xl font-bold sm:text-4xl">
                  Vote for Your Favorite Pour
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <div className="relative w-full sm:w-72">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#7A6353] dark:text-[#9E8978]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search coffee by name..."
                    aria-label="Search coffee by name"
                    className="min-h-[42px] w-full rounded-lg border border-[#1F150E]/14 bg-white py-2 pr-3.5 pl-10 text-sm text-[#1F150E] placeholder:text-[#7A6353] focus:outline-2 focus:outline-[#9A4608] dark:border-[#F6EFE6]/16 dark:bg-[#211812] dark:text-[#F6EFE6] dark:placeholder:text-[#9E8978] dark:focus:outline-[#D98A3C]"
                  />
                </div>
                <span className="whitespace-nowrap text-sm text-[#5C4637] dark:text-[#CBB8A6]">
                  {searchQuery.trim()
                    ? `${filteredItems.length} of ${sortedItems.length} coffees shown`
                    : 'Sorted by highest votes'}
                </span>
              </div>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#8F221B]/25 bg-[#FDF1F0] px-5 py-4 text-[#8F221B] dark:border-[#F69B93]/28 dark:bg-[#2C1514] dark:text-[#F69B93]"
              >
                <div>
                  <strong className="block text-sm font-bold">
                    Unable to load coffee standings
                  </strong>
                  <p className="mt-0.5 text-sm">{errorMsg}</p>
                </div>
                <button
                  type="button"
                  onClick={fetchItems}
                  className="min-h-[40px] cursor-pointer rounded-lg border border-current px-4 py-1.5 text-sm font-semibold"
                >
                  Retry
                </button>
              </div>
            )}

            {loading ? (
              <div
                aria-label="Loading coffee items"
                className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3"
              >
                {Array.from({length: 6}).map((_, i) => (
                  <div
                    key={i}
                    className="h-[380px] animate-pulse rounded-2xl border border-[#1F150E]/10 bg-white/70 dark:border-[#F6EFE6]/10 dark:bg-[#211812]/70"
                  />
                ))}
              </div>
            ) : filteredItems.length === 0 && sortedItems.length > 0 ? (
              <div className="rounded-2xl border border-[#1F150E]/12 bg-white px-6 py-12 text-center dark:border-[#F6EFE6]/12 dark:bg-[#211812]">
                <h3 className="font-display mb-2 text-2xl font-bold">
                  No matching coffee found
                </h3>
                <p className="mb-5 text-sm text-[#5C4637] dark:text-[#CBB8A6]">
                  No coffee items matched &ldquo;{searchQuery.trim()}&rdquo;.
                </p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="min-h-[40px] cursor-pointer rounded-lg border border-[#1F150E]/14 bg-[#FAF7F2] px-5 py-2 text-sm font-semibold text-[#1F150E] hover:bg-[#F3ECE2] dark:border-[#F6EFE6]/16 dark:bg-[#140E0A] dark:text-[#F6EFE6]"
                >
                  Clear Search
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {filteredItems.map((item) => {
                  const rank = sortedItems.findIndex((entry) => entry.id === item.id) + 1;
                  const isLeader = item.id === leaderId;
                  const share =
                    totalVotes > 0 ? Math.round((item.votes / totalVotes) * 100) : 0;
                  const visual = getCoffeeVisual(item.name);
                  const pending = (pendingCounts[item.id] ?? 0) > 0;

                  return (
                    <article
                      key={item.id}
                      className={`group flex flex-col overflow-hidden rounded-2xl border transition-transform duration-150 hover:-translate-y-0.5 ${
                        isLeader
                          ? 'border-[#9A4608]/40 bg-[#FFF8EE] shadow-sm dark:border-[#D98A3C]/45 dark:bg-[#291D14]'
                          : 'border-[#1F150E]/12 bg-white shadow-sm dark:border-[#F6EFE6]/12 dark:bg-[#211812]'
                      }`}
                    >
                      <div className="aspect-[4/3] w-full overflow-hidden bg-[#EFE6DA] dark:bg-[#140E0A]">
                        <CoffeeImage
                          src={visual.image}
                          alt={`${item.name} coffee`}
                          title={item.name}
                          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                        />
                      </div>

                      <div className="flex flex-1 flex-col p-5">
                        <div className="mb-1.5 flex flex-wrap items-center gap-2 text-xs text-[#7A6353] dark:text-[#9E8978]">
                          <span className="font-mono-nums">Rank #{rank}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-nums">{share}% share</span>
                          {isLeader && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 font-bold text-[#9A4608] dark:text-[#D98A3C]">
                                <Award className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Coffee Champion</span>
                              </span>
                            </>
                          )}
                        </div>

                        <h3 className="font-display mb-1.5 text-2xl font-bold leading-snug">
                          {item.name}
                        </h3>
                        <p className="mb-5 flex-1 text-sm leading-relaxed text-[#5C4637] dark:text-[#CBB8A6]">
                          {visual.notes}
                        </p>

                        <div className="flex items-center justify-between gap-4 border-t border-[#1F150E]/10 pt-4 dark:border-[#F6EFE6]/12">
                          <div>
                            <strong className="font-mono-nums block text-2xl font-bold leading-none">
                              {item.votes}
                            </strong>
                            <span className="mt-1 block text-xs text-[#7A6353] dark:text-[#9E8978]">
                              {item.votes === 1 ? 'database vote' : 'database votes'}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleVote(item.id)}
                            className="inline-flex min-h-[44px] min-w-[112px] shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-lg bg-[#9A4608] px-5 py-2.5 text-sm font-semibold text-white transition-transform duration-150 hover:-translate-y-0.5 hover:bg-[#7D3805] active:translate-y-0 dark:bg-[#D98A3C] dark:text-[#140E0A] dark:hover:bg-[#E59C52]"
                          >
                            {pending ? 'Voting...' : 'Vote'}
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Craft / How It Works */}
        <section
          id="about"
          className="border-t border-[#1F150E]/10 py-14 lg:py-16 dark:border-[#F6EFE6]/12"
        >
          <div className="mx-auto grid max-w-7xl grid-cols-1 gap-10 px-6 lg:grid-cols-2 lg:gap-14">
            <div>
              <p className="mb-1.5 text-sm font-semibold text-[#9A4608] dark:text-[#D98A3C]">
                How It Works
              </p>
              <h2 className="font-display mb-4 text-2xl font-bold sm:text-4xl">
                Every Vote Persists in Real Time
              </h2>
              <p className="max-w-[54ch] text-base leading-relaxed text-[#5C4637] dark:text-[#CBB8A6]">
                BREW BATTLE pairs specialty coffee culture with a persistent SQLite voting engine. Every vote button dispatches an atomic database increment so rapid community clicks are accurately counted and preserved across server restarts.
              </p>
            </div>

            <div className="flex flex-col gap-5">
              {[
                {
                  num: '01.',
                  title: 'Atomic Vote Counting',
                  desc: 'Each tap runs an atomic SQLite increment so rapid consecutive clicks are always recorded.',
                },
                {
                  num: '02.',
                  title: 'Live Ranking Order',
                  desc: 'Standings automatically re-sort from highest to lowest votes after every ballot.',
                },
                {
                  num: '03.',
                  title: 'Coffee Champion Spotlight',
                  desc: 'The top-voted brew claims the Champion crown and lead share across the dashboard.',
                },
              ].map((step) => (
                <div
                  key={step.num}
                  className="flex gap-4 border-b border-[#1F150E]/10 pb-5 last:border-b-0 last:pb-0 dark:border-[#F6EFE6]/12"
                >
                  <span className="font-mono-nums shrink-0 font-bold text-[#9A4608] dark:text-[#D98A3C]">
                    {step.num}
                  </span>
                  <div>
                    <h3 className="mb-1 text-base font-bold">{step.title}</h3>
                    <p className="text-sm text-[#5C4637] dark:text-[#CBB8A6]">{step.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-[#1F150E]/10 py-8 dark:border-[#F6EFE6]/12">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-display font-bold">BREW BATTLE</span>
            <span aria-hidden="true" className="text-[#7A6353] dark:text-[#9E8978]">
              ·
            </span>
            <span className="text-sm text-[#5C4637] dark:text-[#CBB8A6]">
              Every Cup Has a Champion.
            </span>
          </div>
          <div className="flex items-center gap-5 text-sm text-[#5C4637] dark:text-[#CBB8A6]">
            <a href="#contenders" className="hover:text-[#1F150E] dark:hover:text-[#F6EFE6]">
              Contenders
            </a>
            <a href="#leaderboard" className="hover:text-[#1F150E] dark:hover:text-[#F6EFE6]">
              Leaderboard
            </a>
            <a href="#analytics" className="hover:text-[#1F150E] dark:hover:text-[#F6EFE6]">
              Analytics
            </a>
            <a href="#top" className="hover:text-[#1F150E] dark:hover:text-[#F6EFE6]">
              Back to Top
            </a>
          </div>
        </div>
      </footer>

      {/* Toast Notifications */}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="fixed right-5 bottom-5 z-50 flex max-w-[360px] flex-col gap-2.5"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role={toast.type === 'error' ? 'alert' : 'status'}
            className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
              toast.type === 'error'
                ? 'border-[#8F221B]/25 bg-[#FDF1F0] text-[#8F221B] dark:border-[#F69B93]/28 dark:bg-[#2C1514] dark:text-[#F69B93]'
                : 'border-[#165B33]/25 bg-[#EEF7F1] text-[#165B33] dark:border-[#84DFB0]/25 dark:bg-[#13261B] dark:text-[#84DFB0]'
            }`}
          >
            {toast.type === 'error' ? (
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            <span>{toast.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
