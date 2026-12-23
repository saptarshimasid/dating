'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, CheckCircle2, ShieldCheck, Sparkles } from 'lucide-react';
import { INTERESTS_CATALOG, LANGUAGES_CATALOG } from '@vybeme/config';
import { VybemeLogo } from '@/components/brand-ui';
import { apiFetch } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import type { SafeUserProfile } from '@vybeme/types';

const AVATAR_CHOICES = [
  '/images/portrait-elena.jpg',
  '/images/portrait-marcus.jpg',
  '/images/portrait-aria.jpg',
  '/images/portrait-julian.jpg',
  '/images/portrait-sora.jpg',
];

const STEPS = [
  'Account Details',
  'Name & Portrait',
  'Date of Birth (18+)',
  'Gender & Preferences',
  'Interests & Hobbies',
  'Languages',
  'Location Preferences',
  'Profile Bio',
  'Verification',
  'Ready to Vibe',
];

export default function OnboardingPage() {
  const router = useRouter();
  const user = useAppStore((s) => s.user);
  const hydrated = useAppStore((s) => s.hydrated);
  const updateUser = useAppStore((s) => s.updateUser);
  const pushToast = useAppStore((s) => s.pushToast);

  const [step, setStep] = useState(0);
  const [saving, setSaving] = useState(false);

  const [displayName, setDisplayName] = useState('');
  const [handle, setHandle] = useState('');
  const [avatarUrl, setAvatarUrl] = useState(AVATAR_CHOICES[0]);
  const [dateOfBirth, setDateOfBirth] = useState('1998-06-15');
  const [gender, setGender] = useState<'Woman' | 'Man' | 'Non-binary' | 'Prefer not to say'>('Woman');
  const [lookingFor, setLookingFor] = useState<string[]>(['Everyone']);
  const [interests, setInterests] = useState<string[]>(['Music & Vinyl', 'Travel & Cities', 'Late-Night Cinema']);
  const [languages, setLanguages] = useState<string[]>(['English']);
  const [country, setCountry] = useState('India');
  const [cityLabel, setCityLabel] = useState('Mumbai, IN');
  const [locationConsent, setLocationConsent] = useState(false);
  const [bio, setBio] = useState('Love late-night conversations, rooftop music, and discovering new cities.');
  const [verificationRequested, setVerificationRequested] = useState(true);

  useEffect(() => {
    if (hydrated && !user) router.push('/login');
    if (user) {
      setDisplayName(user.displayName || '');
      setHandle(user.handle || 'vybemember');
      if (user.avatarUrl) setAvatarUrl(user.avatarUrl);
    }
  }, [hydrated, user, router]);

  function toggleItem(list: string[], item: string, setter: (v: string[]) => void, max = 8) {
    if (list.includes(item)) {
      if (list.length > 1) setter(list.filter((i) => i !== item));
    } else if (list.length < max) {
      setter([...list, item]);
    }
  }

  async function finish() {
    setSaving(true);
    try {
      const updated = await apiFetch<SafeUserProfile & { email?: string }>('/profile/onboarding', {
        method: 'PATCH',
        body: JSON.stringify({
          displayName,
          handle,
          avatarUrl,
          dateOfBirth,
          gender,
          lookingFor,
          bio,
          interests,
          languages,
          country,
          cityLabel,
          locationConsent,
          verificationRequested,
        }),
      });
      updateUser(updated);
      pushToast({ title: 'Welcome to VYBEME!', description: 'Your profile is live.', tone: 'success' });
      router.push('/app');
    } catch (err) {
      pushToast({ title: 'Check your details', description: (err as Error).message, tone: 'error' });
    } finally {
      setSaving(false);
    }
  }

  const pct = Math.round(((step + 1) / STEPS.length) * 100);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-bg px-4 py-10">
      <div className="w-full max-w-xl">
        <div className="mb-6 flex items-center justify-between">
          <VybemeLogo />
          <span className="text-xs font-medium text-muted">
            Step {step + 1} of {STEPS.length} · {pct}%
          </span>
        </div>

        {/* Animated progress bar */}
        <div className="mb-6 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
          <motion.div
            className="h-full bg-vybe-gradient"
            initial={false}
            animate={{ width: `${pct}%` }}
            transition={{ duration: 0.35 }}
          />
        </div>

        <div className="glass-strong rounded-[2rem] p-7 sm:p-9">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 18 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -18 }}
              transition={{ duration: 0.22 }}
              className="min-h-[250px]"
            >
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-primary">
                {STEPS[step]}
              </p>

              {step === 0 && (
                <div className="mt-3 space-y-3">
                  <h1 className="font-display text-2xl font-bold text-white">Let&apos;s craft your presence.</h1>
                  <p className="text-sm text-muted">Signed in as <strong className="text-white">{user?.email}</strong>. These quick steps tailor AI matching, language translation, and safety preferences.</p>
                  <div className="rounded-2xl border border-success/30 bg-success/10 p-4 text-xs text-success">
                    <ShieldCheck className="mb-1 h-4 w-4" />
                    Your exact GPS coordinates are never shared. Only coarse city/region labels appear on your profile.
                  </div>
                </div>
              )}

              {step === 1 && (
                <div className="mt-3 space-y-4">
                  <h1 className="font-display text-2xl font-bold text-white">Pick your name & portrait</h1>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Display name" className="rounded-xl border border-white/10 bg-surface-2 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary" />
                    <input value={handle} onChange={(e) => setHandle(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))} placeholder="username_handle" className="rounded-xl border border-white/10 bg-surface-2 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary" />
                  </div>
                  <div className="grid grid-cols-5 gap-2.5">
                    {AVATAR_CHOICES.map((url) => (
                      <button key={url} type="button" onClick={() => setAvatarUrl(url)} className={`overflow-hidden rounded-xl border-2 transition ${avatarUrl === url ? 'border-primary scale-105' : 'border-transparent opacity-70 hover:opacity-100'}`}>
                        <img src={url} alt="Avatar option" className="h-20 w-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="mt-3 space-y-4">
                  <h1 className="font-display text-2xl font-bold text-white">Confirm you&apos;re 18+</h1>
                  <p className="text-sm text-muted">VYBEME enforces strict adult-only eligibility server-side.</p>
                  <input type="date" value={dateOfBirth} onChange={(e) => setDateOfBirth(e.target.value)} className="w-full rounded-xl border border-white/10 bg-surface-2 px-4 py-3 text-sm text-white outline-none focus:border-primary" />
                </div>
              )}

              {step === 3 && (
                <div className="mt-3 space-y-4">
                  <h1 className="font-display text-2xl font-bold text-white">Identity & preferences</h1>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(['Woman', 'Man', 'Non-binary', 'Prefer not to say'] as const).map((g) => (
                      <button key={g} type="button" onClick={() => setGender(g)} className={`rounded-xl border py-2.5 text-sm font-medium transition ${gender === g ? 'border-primary bg-primary/20 text-white' : 'border-white/10 bg-surface-2 text-muted'}`}>
                        {g}
                      </button>
                    ))}
                  </div>
                  <div>
                    <p className="mb-2 text-xs text-muted">Open to connecting with:</p>
                    <div className="flex flex-wrap gap-2">
                      {['Women', 'Men', 'Non-binary', 'Everyone'].map((opt) => (
                        <button key={opt} type="button" onClick={() => toggleItem(lookingFor, opt, setLookingFor, 4)} className={`rounded-full px-4 py-1.5 text-xs font-medium ${lookingFor.includes(opt) ? 'bg-secondary text-white' : 'bg-white/5 text-muted'}`}>
                          {opt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="mt-3 space-y-4">
                  <h1 className="font-display text-2xl font-bold text-white">What lights you up?</h1>
                  <p className="text-xs text-muted">Choose 2–8 interests to power your compatibility score.</p>
                  <div className="flex flex-wrap gap-2">
                    {INTERESTS_CATALOG.map((item) => (
                      <button key={item} type="button" onClick={() => toggleItem(interests, item, setInterests, 8)} className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition ${interests.includes(item) ? 'bg-primary text-white' : 'border border-white/10 bg-surface-2 text-muted hover:text-white'}`}>
                        {item}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="mt-3 space-y-4">
                  <h1 className="font-display text-2xl font-bold text-white">Languages you speak</h1>
                  <div className="flex flex-wrap gap-2">
                    {LANGUAGES_CATALOG.map((lang) => (
                      <button key={lang} type="button" onClick={() => toggleItem(languages, lang, setLanguages, 6)} className={`rounded-full px-4 py-2 text-xs font-medium transition ${languages.includes(lang) ? 'bg-secondary text-white' : 'border border-white/10 bg-surface-2 text-muted'}`}>
                        {lang}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {step === 6 && (
                <div className="mt-3 space-y-4">
                  <h1 className="font-display text-2xl font-bold text-white">City & location privacy</h1>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Country" className="rounded-xl border border-white/10 bg-surface-2 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary" />
                    <input value={cityLabel} onChange={(e) => setCityLabel(e.target.value)} placeholder="City, CC (e.g. Mumbai, IN)" className="rounded-xl border border-white/10 bg-surface-2 px-3.5 py-2.5 text-sm text-white outline-none focus:border-primary" />
                  </div>
                  <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] p-3.5 text-xs text-muted">
                    <input type="checkbox" checked={locationConsent} onChange={(e) => setLocationConsent(e.target.checked)} className="accent-primary" />
                    Allow approximate city-level matching (never exact GPS coordinates)
                  </label>
                </div>
              )}

              {step === 7 && (
                <div className="mt-3 space-y-4">
                  <h1 className="font-display text-2xl font-bold text-white">Write your short intro</h1>
                  <textarea value={bio} onChange={(e) => setBio(e.target.value)} rows={4} maxLength={300} className="w-full rounded-xl border border-white/10 bg-surface-2 p-4 text-sm text-white outline-none focus:border-primary" />
                  <p className="text-right text-[11px] text-muted">{bio.length}/300</p>
                </div>
              )}

              {step === 8 && (
                <div className="mt-3 space-y-4">
                  <h1 className="font-display text-2xl font-bold text-white">Profile verification</h1>
                  <p className="text-sm text-muted">Verified profiles receive higher match visibility and a trusted badge.</p>
                  <label className="flex cursor-pointer items-center gap-3 rounded-2xl border border-primary/40 bg-primary/10 p-4 text-sm text-white">
                    <input type="checkbox" checked={verificationRequested} onChange={(e) => setVerificationRequested(e.target.checked)} className="accent-primary" />
                    Request moderator verification review after entering the app
                  </label>
                </div>
              )}

              {step === 9 && (
                <div className="mt-4 text-center">
                  <Sparkles className="mx-auto h-10 w-10 text-accent" />
                  <h1 className="mt-4 font-display text-2xl font-bold text-white">You&apos;re all set, {displayName}!</h1>
                  <p className="mt-2 text-sm text-muted">
                    Your profile is ready with {interests.length} interests and {languages.length} language{languages.length > 1 ? 's' : ''}. Enter VYBEME to discover live rooms, matches, and video calls.
                  </p>
                  <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-success/15 px-4 py-1.5 text-xs font-medium text-success">
                    <CheckCircle2 className="h-4 w-4" />
                    100 Starter Coins added via ledger
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="mt-8 flex items-center justify-between border-t border-white/10 pt-5">
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              disabled={step === 0}
              className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm text-muted hover:text-white disabled:opacity-30"
            >
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}
                className="btn-primary inline-flex items-center gap-1.5 rounded-full px-6 py-2.5 text-sm font-semibold"
              >
                Continue <ArrowRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={saving}
                onClick={finish}
                className="btn-primary inline-flex items-center gap-1.5 rounded-full px-7 py-2.5 text-sm font-semibold disabled:opacity-60"
              >
                {saving ? 'Entering...' : 'Enter Dashboard'} <ArrowRight className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
