import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  Mail,
  X,
} from 'lucide-react';
import { LightBeamButton } from './LightBeamButton';
import ShinyText from './ShinyText';
import { ExportResolution } from '../utils/exportHighResJpg';

interface ContactModalProps {
  isOpen: boolean;
  onClose: () => void;
  resolution?: ExportResolution;
  initialBrief?: string;
}

const DISCIPLINES = [
  'Films & Episodic',
  'Advertising Campaign',
] as const;

const BUDGET_RANGES = [
  'Under $10k',
  '$10k – $25k',
  '$25k – $75k',
  '$75k+',
  'Custom / TBD',
] as const;

const BOOKING_OPTIONS = [
  {
    value: '1st Hold' as const,
    label: 'Place a 1st Hold',
    hint: 'Soft-reserve dates with first right of refusal before project award.',
  },
  {
    value: 'Hard Book' as const,
    label: 'Book Dates (Hard Book)',
    hint: 'Confirm and lock dates directly on the production schedule.',
  },
] as const;

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;

type DisciplineOption = (typeof DISCIPLINES)[number];
type BudgetOption = (typeof BUDGET_RANGES)[number];
type BookingOption = (typeof BOOKING_OPTIONS)[number]['value'];
type ContactSlide = 'inquiry' | 'booking';

const PRIMARY_CONTACT_EMAIL = 'jonvfxandchill@gmail.com';
const CC_CONTACT_EMAIL = 'jonspaz@hotmail.com';
const FORMSUBMIT_ENDPOINT = `https://formsubmit.co/ajax/${PRIMARY_CONTACT_EMAIL}`;

const MODAL_BEAM_GRADIENT =
  'conic-gradient(from 0deg, transparent 0deg, transparent 235deg, #2F7356 285deg, #D7F4E5 348deg, #2F7356 356deg, transparent 360deg)';

function toDateKey(date: Date): number {
  return (
    date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate()
  );
}

function formatShortDate(date: Date, includeYear = false): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    ...(includeYear ? { year: 'numeric' } : {}),
  });
}

function formatDateRangeLabel(
  start: Date | null,
  end: Date | null
): string | null {
  if (!start) return null;
  if (!end || toDateKey(start) === toDateKey(end)) {
    return formatShortDate(start, true);
  }
  const sameYear = start.getFullYear() === end.getFullYear();
  const sameMonth = sameYear && start.getMonth() === end.getMonth();
  const dayCount =
    Math.round(
      (new Date(end.getFullYear(), end.getMonth(), end.getDate()).getTime() -
        new Date(
          start.getFullYear(),
          start.getMonth(),
          start.getDate()
        ).getTime()) /
        86400000
    ) + 1;

  const rangeText = sameMonth
    ? `${start.toLocaleDateString('en-US', { month: 'short' })} ${start.getDate()} – ${end.getDate()}, ${end.getFullYear()}`
    : `${formatShortDate(start, !sameYear)} – ${formatShortDate(end, true)}`;

  return `${rangeText} (${dayCount} days)`;
}

function formatCompactRangeLabel(
  start: Date | null,
  end: Date | null
): string | null {
  if (!start) return null;
  if (!end || toDateKey(start) === toDateKey(end)) {
    return formatShortDate(start);
  }
  const sameMonth =
    start.getFullYear() === end.getFullYear() &&
    start.getMonth() === end.getMonth();
  return sameMonth
    ? `${start.toLocaleDateString('en-US', { month: 'short' })} ${start.getDate()}–${end.getDate()}`
    : `${formatShortDate(start)} – ${formatShortDate(end)}`;
}

export function ContactModal({
  isOpen,
  onClose,
  initialBrief = '',
}: ContactModalProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [discipline, setDiscipline] = useState<DisciplineOption | null>(null);
  const [budget, setBudget] = useState<BudgetOption | null>(null);
  const [customBudget, setCustomBudget] = useState('');
  const [message, setMessage] = useState('');
  const [activeSlide, setActiveSlide] = useState<ContactSlide>('inquiry');
  const [bookingType, setBookingType] = useState<BookingOption | null>(null);
  const [startDate, setStartDate] = useState<Date | null>(null);
  const [endDate, setEndDate] = useState<Date | null>(null);
  const [calendarMonth, setCalendarMonth] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  const shellRef = useRef<HTMLDivElement>(null);

  const resolvedBudgetLabel =
    budget === null
      ? null
      : budget === 'Custom / TBD' && customBudget.trim()
        ? customBudget.trim()
        : budget;

  const fullDateRangeLabel = formatDateRangeLabel(startDate, endDate);
  const compactDateRangeLabel = formatCompactRangeLabel(startDate, endDate);
  const scheduleSummaryLabel = [bookingType, compactDateRangeLabel]
    .filter(Boolean)
    .join(' · ');
  const fullScheduleLabel = [bookingType, fullDateRangeLabel]
    .filter(Boolean)
    .join(' · ');
  const todayKey = toDateKey(new Date());
  const currentMonthStart = new Date(
    new Date().getFullYear(),
    new Date().getMonth(),
    1
  );
  const canGoPrevMonth =
    calendarMonth.getFullYear() > currentMonthStart.getFullYear() ||
    (calendarMonth.getFullYear() === currentMonthStart.getFullYear() &&
      calendarMonth.getMonth() > currentMonthStart.getMonth());

  const calendarDays = (() => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: (Date | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let day = 1; day <= daysInMonth; day++) {
      cells.push(new Date(year, month, day));
    }
    return cells;
  })();

  const handleSelectCalendarDate = (date: Date) => {
    const clickedKey = toDateKey(date);
    if (clickedKey < todayKey) return;

    if (!startDate || (startDate && endDate)) {
      setStartDate(date);
      setEndDate(null);
      return;
    }

    const startKey = toDateKey(startDate);
    if (clickedKey < startKey) {
      setEndDate(startDate);
      setStartDate(date);
    } else if (clickedKey === startKey) {
      setEndDate(null);
    } else {
      setEndDate(date);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    if (initialBrief) {
      setMessage(initialBrief);
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setSubmitted(false);
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, initialBrief, onClose]);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    if (!mq) return;
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const handleShellPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'touch') return;
    const el = shellRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    el.style.setProperty('--cursor-x', `${(event.clientX - rect.left).toFixed(1)}px`);
    el.style.setProperty('--cursor-y', `${(event.clientY - rect.top).toFixed(1)}px`);
  };

  const handleShellPointerLeave = () => {
    const el = shellRef.current;
    if (!el) return;
    el.style.setProperty('--cursor-x', '50%');
    el.style.setProperty('--cursor-y', '50%');
  };

  const buildFallbackMailtoHref = () => {
    const focusText = discipline ?? 'Not specified';
    const budgetText = resolvedBudgetLabel ?? 'Not specified';
    const bookingText = bookingType ?? 'Not specified';
    const datesText = fullDateRangeLabel ?? 'Not specified';
    const briefText =
      message.trim() ||
      (activeSlide === 'booking'
        ? 'Direct booking / 1st Hold request (no additional brief provided).'
        : '');
    const subject =
      activeSlide === 'booking' && !message.trim()
        ? `${bookingType ?? 'Booking'} Request${fullDateRangeLabel ? ` — ${fullDateRangeLabel}` : ''}${name.trim() ? ` (${name.trim()})` : ''}`
        : `Project Inquiry${bookingType ? ` [${bookingType}]` : ''} — ${focusText}${name.trim() ? ` (${name.trim()})` : ''}`;
    const body = [
      `Name: ${name.trim()}`,
      `Email: ${email.trim()}`,
      `Booking Status: ${bookingText}`,
      `Requested Dates: ${datesText}`,
      `Project Focus: ${focusText}`,
      `Estimated Budget: ${budgetText}`,
      '',
      'Project Brief:',
      briefText,
    ].join('\n');

    return `mailto:${PRIMARY_CONTACT_EMAIL}?cc=${encodeURIComponent(CC_CONTACT_EMAIL)}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    if (activeSlide === 'booking' && !bookingType && !startDate) {
      setSubmitError(
        'Please select Place a 1st Hold, Book Dates, or pick dates on the calendar.'
      );
      return;
    }
    setSubmitting(true);
    setSubmitError(null);

    const trimmedName = name.trim();
    const trimmedEmail = email.trim();
    const trimmedMessage = message.trim();
    const focusSummary = discipline ?? 'Not specified';
    const budgetSummary = resolvedBudgetLabel ?? 'Not specified';
    const bookingSummary = bookingType ?? 'Not specified';
    const datesSummary = fullDateRangeLabel ?? 'Not specified';
    const briefSummary =
      trimmedMessage ||
      'Direct booking / 1st Hold request (no additional brief provided).';
    const subject =
      activeSlide === 'booking' && !trimmedMessage
        ? `New ${bookingType ?? 'Booking'} Request${fullDateRangeLabel ? ` — ${fullDateRangeLabel}` : ''} (${trimmedName})`
        : `New Project Inquiry${bookingType ? ` [${bookingType}]` : ''} — ${focusSummary} (${trimmedName})`;

    try {
      const response = await fetch(FORMSUBMIT_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          Name: trimmedName,
          Email: trimmedEmail,
          'Booking Status': bookingSummary,
          'Requested Dates': datesSummary,
          'Project Focus': focusSummary,
          'Estimated Budget': budgetSummary,
          'Project Brief': briefSummary,
          _subject: subject,
          _replyto: trimmedEmail,
          _cc: CC_CONTACT_EMAIL,
          _template: 'table',
          _captcha: 'false',
        }),
      });

      const data = await response.json().catch(() => null);
      if (
        !response.ok ||
        (data && data.success !== true && data.success !== 'true')
      ) {
        throw new Error('Delivery failed');
      }

      setSubmitted(true);
    } catch {
      setSubmitError(
        'Could not send automatically right now. You can send it directly from your email app.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = () => {
    setSubmitted(false);
    setSubmitting(false);
    setSubmitError(null);
    setName('');
    setEmail('');
    setDiscipline(null);
    setBudget(null);
    setCustomBudget('');
    setMessage('');
    setActiveSlide('inquiry');
    setBookingType(null);
    setStartDate(null);
    setEndDate(null);
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="contact-modal-title"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
          onClick={handleClose}
          className="fixed inset-0 z-40 flex items-center justify-center bg-[#020705]/74 px-3 pt-[82px] pb-3 backdrop-blur-lg sm:px-6 sm:pt-[96px] sm:pb-6"
        >
          {/* LightBeam Architectural Modal Frame */}
          <motion.div
            ref={shellRef}
            initial={{ opacity: 0, y: 14, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.985 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
            onClick={(event) => event.stopPropagation()}
            onPointerMove={handleShellPointerMove}
            onPointerLeave={handleShellPointerLeave}
            className="glow-cta group/modal relative isolate w-full max-w-[880px] overflow-hidden rounded-[28px] p-[1px] shadow-[0_32px_110px_rgba(0,0,0,0.92),0_0_56px_-14px_rgba(84,166,131,0.34)]"
          >
            {/* Static Emerald Hairline Base */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -z-20 rounded-[28px] bg-[#A9DEC2]/14"
            />

            {/* Rotating Conic Light-Beam Border matching LightBeamButton */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[1600px] w-[1600px] -translate-x-1/2 -translate-y-1/2"
            >
              <span
                className="animate-beam-orbit-slow block h-full w-full"
                style={{ background: MODAL_BEAM_GRADIENT }}
              />
            </span>

            {/* Inner Obsidian-Forest Canvas */}
            <div className="relative max-h-[calc(100vh-98px)] overflow-y-auto rounded-[27px] bg-[#050F0B] sm:max-h-[calc(100vh-116px)]">
              {/* Subtle Ambient Emerald Depth */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_62%_56%_at_12%_14%,rgba(22,88,65,0.28),transparent_68%),radial-gradient(ellipse_54%_48%_at_92%_88%,rgba(34,122,90,0.18),transparent_68%)]"
              />

              {/* Cursor-Driven Internal Spotlight */}
              <div
                aria-hidden="true"
                className="modal-beam-spotlight pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover/modal:opacity-100"
              />

              {/* Top-Right Close Control */}
              <div className="absolute right-5 top-5 z-20 flex items-center gap-2 sm:right-6 sm:top-6">
                <button
                  type="button"
                  onClick={handleClose}
                  aria-label="Close inquiry dialog"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#A9DEC2]/14 bg-[#06130E]/90 text-[#83AC9A] transition-all duration-150 hover:border-[#7CC6A4]/55 hover:text-[#EEF7F2] hover:shadow-[0_0_20px_-6px_rgba(124,198,164,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7CC6A4]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {submitted ? (
                <div className="relative z-10 flex flex-col items-center px-6 py-14 text-center sm:px-12 sm:py-16">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full border border-[#8DD3B2]/45 bg-[#0D2B1F] text-[#D7F4E5] shadow-[0_0_28px_-6px_rgba(124,198,164,0.5)]">
                    <Check className="h-5 w-5" />
                  </div>

                  <p className="mt-6 font-sans text-[11px] font-light tracking-[0.22em] text-[#7CC6A4]">
                    Films &amp; Advertising
                  </p>
                  <h2
                    id="contact-modal-title"
                    className="mt-2 bg-gradient-to-r from-[#F4FBF7] via-[#CBEAD9] to-[#7BC4A2] bg-clip-text font-display text-3xl font-medium tracking-[-0.035em] text-transparent"
                  >
                    Inquiry Received
                  </h2>
                  <p className="mt-3 max-w-md font-sans text-sm leading-relaxed text-[#8EB8A6]">
                    Thank you, <span className="text-[#EEF7F2]">{name}</span>.
                    Your production inquiry is logged and I will follow up
                    shortly with schedule availability.
                  </p>

                  {/* Clean Unboxed Summary Strip */}
                  <div className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 border-y border-[#A9DEC2]/12 px-4 py-4 font-sans text-xs text-[#83AC9A]">
                    <span>
                      Scope:{' '}
                      <strong className="font-medium text-[#E5F6EC]">
                        {discipline ?? 'Not specified'}
                      </strong>
                    </span>
                    <span aria-hidden="true" className="text-[#4B9B79]">
                      ·
                    </span>
                    <span className="tabular-nums">
                      Budget:{' '}
                      <strong className="font-medium text-[#E5F6EC]">
                        {resolvedBudgetLabel ?? 'Not specified'}
                      </strong>
                    </span>
                    {fullScheduleLabel && (
                      <>
                        <span aria-hidden="true" className="text-[#4B9B79]">
                          ·
                        </span>
                        <span className="tabular-nums">
                          Schedule:{' '}
                          <strong className="font-medium text-[#E5F6EC]">
                            {fullScheduleLabel}
                          </strong>
                        </span>
                      </>
                    )}
                  </div>

                  <div className="mt-9">
                    <LightBeamButton
                      type="button"
                      onClick={handleClose}
                      gradientColors={['#357D5E', '#D7F4E5', '#357D5E']}
                    >
                      <span>Back to Page</span>
                    </LightBeamButton>
                  </div>
                </div>
              ) : (
                <div className="relative z-10 grid grid-cols-1 md:grid-cols-12">
                  {/* Left Editorial Column */}
                  <aside className="flex flex-col justify-between border-b border-[#A9DEC2]/10 p-5 pt-16 sm:p-8 sm:pt-18 md:col-span-5 md:border-b-0 md:border-r md:p-9">
                    <div className="pr-10 md:pr-0">
                      <p className="font-sans text-[11px] font-light tracking-[0.2em] text-[#7CC6A4]">
                        Films &amp; Advertising
                      </p>

                      <h2
                        id="contact-modal-title"
                        className="mt-4 font-display text-[1.4rem] font-medium leading-[1.16] tracking-[-0.035em] sm:text-[1.52rem]"
                      >
                        <span className="block bg-gradient-to-r from-[#F4FBF7] via-[#CBEAD9] to-[#7BC4A2] bg-clip-text text-transparent">
                          Got a project in mind?
                        </span>
                        <span className="mt-1 block bg-gradient-to-r from-[#E2F5EB] via-[#9FD7BA] to-[#5AA986] bg-clip-text text-transparent">
                          Would you like to hire me?
                        </span>
                        <span className="mt-4 block">
                          <ShinyText
                            text="Drop me a message"
                            color="#6FB897"
                            shineColor="#F2FBF6"
                            speed={3.8}
                            delay={1.0}
                            spread={115}
                          />
                        </span>
                      </h2>

                      <div className="mt-5">
                        <a
                          href={`mailto:${PRIMARY_CONTACT_EMAIL}`}
                          className="group/mail inline-flex items-center gap-2 font-sans text-[13px] font-light tracking-[0.01em] text-[#CFEAD9] transition-colors duration-200 hover:text-[#F4FBF7] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7CC6A4]"
                        >
                          <Mail
                            aria-hidden="true"
                            className="h-3.5 w-3.5 shrink-0 text-[#7CC6A4] transition-transform duration-200 group-hover/mail:scale-105 group-hover/mail:text-[#A9DEC2]"
                          />
                          <span className="border-b border-[#84c9a0]/30 pb-0.5 transition-colors duration-200 group-hover/mail:border-[#D7F4E5]">
                            {PRIMARY_CONTACT_EMAIL}
                          </span>
                        </a>
                      </div>

                      <div className="mt-5 border-t border-[#A9DEC2]/10 pt-5">
                        <button
                          type="button"
                          onClick={() => setActiveSlide('booking')}
                          className="group/book inline-flex cursor-pointer items-center gap-1.5 font-sans text-[10px] font-light tracking-[0.22em] text-[#7CC6A4] uppercase transition-colors duration-200 hover:text-[#D7F4E5] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7CC6A4]"
                        >
                          <Calendar
                            aria-hidden="true"
                            className="h-3 w-3 shrink-0 text-[#7CC6A4]"
                          />
                          <span>Booking &amp; 1st Hold</span>
                          <ChevronRight
                            aria-hidden="true"
                            className="h-3 w-3 shrink-0 text-[#7CC6A4] transition-transform duration-200 group-hover/book:translate-x-0.5"
                          />
                        </button>

                        <p className="mt-2 font-sans text-[12px] font-light leading-relaxed text-[#CFEAD9]">
                          You can book me or place a 1st Hold directly from here.
                        </p>

                        <ul className="mt-2.5 space-y-1.5 font-sans text-[11px] font-light leading-relaxed text-[#6E9685]">
                          <li>
                            <span className="font-medium text-[#A9DEC2]">
                              1st Hold
                            </span>
                            <span
                              aria-hidden="true"
                              className="mx-1.5 text-[#4B7564]"
                            >
                              ·
                            </span>
                            Soft-reserve dates with first right of refusal
                            before project award.
                          </li>
                          <li>
                            <span className="font-medium text-[#A9DEC2]">
                              Hard Book
                            </span>
                            <span
                              aria-hidden="true"
                              className="mx-1.5 text-[#4B7564]"
                            >
                              ·
                            </span>
                            Confirm and lock dates directly on the production
                            schedule.
                          </li>
                        </ul>
                      </div>
                    </div>

                    {/* Baseline-Anchored Live Selection Summary */}
                    <div className="mt-7 space-y-4 border-t border-[#A9DEC2]/10 pt-5 md:mt-8">
                      <dl className="space-y-2.5 font-sans text-xs">
                        <div className="flex items-baseline justify-between gap-4">
                          <dt className="text-[#638C7B]">Focus</dt>
                          <dd
                            className={`text-right font-medium ${
                              discipline ? 'text-[#DFF4E8]' : 'text-[#4F7364]'
                            }`}
                          >
                            {discipline ?? 'Not selected'}
                          </dd>
                        </div>
                        <div className="flex items-baseline justify-between gap-4">
                          <dt className="text-[#638C7B]">Budget</dt>
                          <dd
                            className={`text-right font-medium tabular-nums ${
                              resolvedBudgetLabel
                                ? 'text-[#DFF4E8]'
                                : 'text-[#4F7364]'
                            }`}
                          >
                            {resolvedBudgetLabel ?? 'Not selected'}
                          </dd>
                        </div>
                        {scheduleSummaryLabel && (
                          <div className="flex items-baseline justify-between gap-4">
                            <dt className="text-[#638C7B]">Schedule</dt>
                            <dd className="text-right font-medium tabular-nums text-[#DFF4E8]">
                              {scheduleSummaryLabel}
                            </dd>
                          </div>
                        )}
                      </dl>

                      <p className="font-sans text-[11px] leading-relaxed text-[#5E8675]">
                        Compositing · Environment &amp; Lighting · AI Workflows
                      </p>
                    </div>
                  </aside>

                  {/* Right Structured Inquiry & Booking Slide Panel */}
                  <form
                    onSubmit={handleSubmit}
                    className="flex flex-col justify-between p-5 sm:p-8 md:col-span-7 md:p-9 md:pt-8"
                  >
                    {/* Minimal Editorial Slide Switcher */}
                    <div
                      role="tablist"
                      aria-label="Contact sections"
                      className="mb-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-[#A9DEC2]/12 pb-3 md:pr-44"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeSlide === 'inquiry'}
                        onClick={() => setActiveSlide('inquiry')}
                        className={`relative inline-flex cursor-pointer items-center gap-1.5 pb-0.5 font-sans text-[11px] font-medium tracking-[0.04em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7CC6A4] ${
                          activeSlide === 'inquiry'
                            ? 'text-[#EEF7F2]'
                            : 'text-[#5E8575] hover:text-[#B5D6C7]'
                        }`}
                      >
                        <span className="tabular-nums text-[10px] text-[#6CA38B]">
                          01
                        </span>
                        <span>Inquiry</span>
                        {activeSlide === 'inquiry' && (
                          <span className="absolute right-0 -bottom-[13px] left-0 h-px bg-gradient-to-r from-[#8DD3B2] via-[#D7F4E5] to-[#8DD3B2]/40" />
                        )}
                      </button>

                      <button
                        type="button"
                        role="tab"
                        aria-selected={activeSlide === 'booking'}
                        onClick={() => setActiveSlide('booking')}
                        className={`relative inline-flex cursor-pointer items-center gap-1.5 pb-0.5 font-sans text-[11px] font-medium tracking-[0.04em] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7CC6A4] ${
                          activeSlide === 'booking'
                            ? 'text-[#EEF7F2]'
                            : 'text-[#5E8575] hover:text-[#B5D6C7]'
                        }`}
                      >
                        <span className="tabular-nums text-[10px] text-[#6CA38B]">
                          02
                        </span>
                        <span>Booking &amp; 1st Hold</span>
                        {scheduleSummaryLabel && (
                          <span
                            aria-hidden="true"
                            className="ml-0.5 h-1.5 w-1.5 rounded-full bg-[#8DD3B2] shadow-[0_0_8px_rgba(141,211,178,0.85)]"
                          />
                        )}
                        {activeSlide === 'booking' && (
                          <span className="absolute right-0 -bottom-[13px] left-0 h-px bg-gradient-to-r from-[#8DD3B2] via-[#D7F4E5] to-[#8DD3B2]/40" />
                        )}
                      </button>
                    </div>

                    <div className="flex-1">
                      <AnimatePresence mode="wait" initial={false}>
                        {activeSlide === 'inquiry' ? (
                          <motion.div
                            key="slide-inquiry"
                            initial={
                              reducedMotion
                                ? { opacity: 0 }
                                : { opacity: 0, x: -14 }
                            }
                            animate={{ opacity: 1, x: 0 }}
                            exit={
                              reducedMotion
                                ? { opacity: 0 }
                                : { opacity: 0, x: -14 }
                            }
                            transition={{
                              duration: 0.22,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            className="space-y-5"
                          >
                            {/* 01. Project Focus */}
                            <fieldset className="space-y-2.5">
                              <legend className="flex items-center gap-2 font-sans text-xs font-medium text-[#C9E5D7]">
                                <span className="tabular-nums text-[11px] font-normal text-[#5E8B78]">
                                  01
                                </span>
                                <span>Project Focus</span>
                              </legend>
                              <div className="flex flex-wrap gap-2">
                                {DISCIPLINES.map((item) => {
                                  const selected = item === discipline;
                                  return (
                                    <button
                                      key={item}
                                      type="button"
                                      aria-pressed={selected}
                                      onClick={() =>
                                        setDiscipline((prev) =>
                                          prev === item ? null : item
                                        )
                                      }
                                      className={`min-h-[40px] cursor-pointer whitespace-nowrap rounded-full border px-4 py-2 font-sans text-xs font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7CC6A4] ${
                                        selected
                                          ? 'border-[#8DD3B2]/75 bg-[#0D2A1F] text-[#EEF7F2] opacity-100 shadow-[0_0_22px_-6px_rgba(124,198,164,0.52)]'
                                          : 'border-[#A9DEC2]/10 bg-[#040B08]/80 text-[#587A6B] opacity-75 hover:border-[#7CC6A4]/35 hover:text-[#C4E4D4] hover:opacity-100'
                                      }`}
                                    >
                                      {item}
                                    </button>
                                  );
                                })}
                              </div>
                            </fieldset>

                            {/* 02. Budget */}
                            <fieldset className="space-y-2.5">
                              <legend className="flex items-center gap-2 font-sans text-xs font-medium text-[#C9E5D7]">
                                <span className="tabular-nums text-[11px] font-normal text-[#5E8B78]">
                                  02
                                </span>
                                <span>Estimated Budget</span>
                              </legend>
                              <div className="flex flex-wrap gap-2">
                                {BUDGET_RANGES.map((range) => {
                                  const selected = range === budget;
                                  return (
                                    <button
                                      key={range}
                                      type="button"
                                      aria-pressed={selected}
                                      onClick={() =>
                                        setBudget((prev) =>
                                          prev === range ? null : range
                                        )
                                      }
                                      className={`min-h-[40px] cursor-pointer whitespace-nowrap rounded-full border px-4 py-2 font-sans text-xs font-medium tabular-nums transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7CC6A4] ${
                                        selected
                                          ? 'border-[#8DD3B2]/75 bg-[#0D2A1F] text-[#EEF7F2] opacity-100 shadow-[0_0_22px_-6px_rgba(124,198,164,0.52)]'
                                          : 'border-[#A9DEC2]/10 bg-[#040B08]/80 text-[#587A6B] opacity-75 hover:border-[#7CC6A4]/35 hover:text-[#C4E4D4] hover:opacity-100'
                                      }`}
                                    >
                                      {range}
                                    </button>
                                  );
                                })}
                              </div>

                              {budget === 'Custom / TBD' && (
                                <div className="pt-1">
                                  <label
                                    className="sr-only"
                                    htmlFor="custom-budget-input"
                                  >
                                    Custom budget or day rate
                                  </label>
                                  <input
                                    id="custom-budget-input"
                                    type="text"
                                    value={customBudget}
                                    onChange={(e) =>
                                      setCustomBudget(e.target.value)
                                    }
                                    placeholder="Optional — specify target range or day rate (e.g. $40k)"
                                    className="w-full rounded-xl border border-[#A9DEC2]/16 bg-[#040C09]/90 px-4 py-2.5 font-sans text-sm text-[#EEF7F2] placeholder-[#4D6E5F] transition-all duration-150 focus:border-[#7CC6A4]/75 focus:bg-[#06150F] focus:shadow-[0_0_24px_-8px_rgba(124,198,164,0.35)] focus:outline-none"
                                  />
                                </div>
                              )}
                            </fieldset>

                            {/* 03. Contact Details */}
                            <div className="space-y-2.5">
                              <p className="flex items-center gap-2 font-sans text-xs font-medium text-[#C9E5D7]">
                                <span className="tabular-nums text-[11px] font-normal text-[#5E8B78]">
                                  03
                                </span>
                                <span>Contact Details</span>
                              </p>
                              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                                <label className="block space-y-1.5">
                                  <span className="font-sans text-[11px] text-[#7DA694]">
                                    Name
                                  </span>
                                  <input
                                    type="text"
                                    required
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Your name"
                                    className="w-full rounded-xl border border-[#A9DEC2]/14 bg-[#040C09]/90 px-4 py-2.5 font-sans text-sm text-[#EEF7F2] placeholder-[#4B6B5C] transition-all duration-150 focus:border-[#7CC6A4]/75 focus:bg-[#06150F] focus:shadow-[0_0_24px_-8px_rgba(124,198,164,0.35)] focus:outline-none"
                                  />
                                </label>

                                <label className="block space-y-1.5">
                                  <span className="font-sans text-[11px] text-[#7DA694]">
                                    Email
                                  </span>
                                  <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="you@studio.com"
                                    className="w-full rounded-xl border border-[#A9DEC2]/14 bg-[#040C09]/90 px-4 py-2.5 font-sans text-sm text-[#EEF7F2] placeholder-[#4B6B5C] transition-all duration-150 focus:border-[#7CC6A4]/75 focus:bg-[#06150F] focus:shadow-[0_0_24px_-8px_rgba(124,198,164,0.35)] focus:outline-none"
                                  />
                                </label>
                              </div>
                            </div>

                            {/* 04. Project Brief */}
                            <div className="space-y-2.5">
                              <label
                                htmlFor="project-brief-textarea"
                                className="flex items-center gap-2 font-sans text-xs font-medium text-[#C9E5D7]"
                              >
                                <span className="tabular-nums text-[11px] font-normal text-[#5E8B78]">
                                  04
                                </span>
                                <span>Project Brief</span>
                              </label>
                              <textarea
                                id="project-brief-textarea"
                                rows={3}
                                required
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                placeholder="Delivery dates, shot count, or creative notes."
                                className="w-full resize-none rounded-xl border border-[#A9DEC2]/14 bg-[#040C09]/90 px-4 py-3 font-sans text-sm text-[#EEF7F2] placeholder-[#4B6B5C] transition-all duration-150 focus:border-[#7CC6A4]/75 focus:bg-[#06150F] focus:shadow-[0_0_24px_-8px_rgba(124,198,164,0.35)] focus:outline-none"
                              />
                            </div>
                          </motion.div>
                        ) : (
                          <motion.div
                            key="slide-booking"
                            initial={
                              reducedMotion
                                ? { opacity: 0 }
                                : { opacity: 0, x: 14 }
                            }
                            animate={{ opacity: 1, x: 0 }}
                            exit={
                              reducedMotion
                                ? { opacity: 0 }
                                : { opacity: 0, x: 14 }
                            }
                            transition={{
                              duration: 0.22,
                              ease: [0.16, 1, 0.3, 1],
                            }}
                            className="space-y-5"
                          >
                            {/* Booking / 1st Hold Status */}
                            <fieldset className="space-y-2.5">
                              <legend className="flex items-center gap-2 font-sans text-xs font-medium text-[#C9E5D7]">
                                <span className="tabular-nums text-[11px] font-normal text-[#5E8B78]">
                                  01
                                </span>
                                <span>
                                  Looking to book or place a 1st Hold?
                                </span>
                              </legend>

                              <div className="flex flex-wrap gap-2">
                                {BOOKING_OPTIONS.map((option) => {
                                  const selected = bookingType === option.value;
                                  return (
                                    <button
                                      key={option.value}
                                      type="button"
                                      aria-pressed={selected}
                                      onClick={() =>
                                        setBookingType((prev) =>
                                          prev === option.value
                                            ? null
                                            : option.value
                                        )
                                      }
                                      className={`min-h-[40px] cursor-pointer whitespace-nowrap rounded-full border px-4 py-2 font-sans text-xs font-medium transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#7CC6A4] ${
                                        selected
                                          ? 'border-[#8DD3B2]/75 bg-[#0D2A1F] text-[#EEF7F2] opacity-100 shadow-[0_0_22px_-6px_rgba(124,198,164,0.52)]'
                                          : 'border-[#A9DEC2]/10 bg-[#040B08]/80 text-[#587A6B] opacity-75 hover:border-[#7CC6A4]/35 hover:text-[#C4E4D4] hover:opacity-100'
                                      }`}
                                    >
                                      {option.label}
                                    </button>
                                  );
                                })}
                              </div>

                              <p className="font-sans text-[11.5px] font-light text-[#6E9685]">
                                {bookingType
                                  ? BOOKING_OPTIONS.find(
                                      (o) => o.value === bookingType
                                    )?.hint
                                  : 'Place a 1st Hold to soft-reserve dates, or Hard Book to lock the schedule.'}
                              </p>
                            </fieldset>

                            {/* Interactive Schedule Calendar */}
                            <div className="space-y-2.5">
                              <div className="flex items-center justify-between">
                                <p className="flex items-center gap-2 font-sans text-xs font-medium text-[#C9E5D7]">
                                  <span className="tabular-nums text-[11px] font-normal text-[#5E8B78]">
                                    02
                                  </span>
                                  <span>Select Production Dates</span>
                                </p>

                                {(startDate || endDate) && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setStartDate(null);
                                      setEndDate(null);
                                    }}
                                    className="cursor-pointer font-sans text-[11px] font-light text-[#79A693] transition-colors hover:text-[#EEF7F2]"
                                  >
                                    Clear dates
                                  </button>
                                )}
                              </div>

                              <div className="rounded-2xl border border-[#A9DEC2]/14 bg-[#040C09]/90 p-3.5 sm:p-4">
                                {/* Month Header */}
                                <div className="mb-3 flex items-center justify-between">
                                  <button
                                    type="button"
                                    disabled={!canGoPrevMonth}
                                    aria-label="Previous month"
                                    onClick={() =>
                                      setCalendarMonth(
                                        (prev) =>
                                          new Date(
                                            prev.getFullYear(),
                                            prev.getMonth() - 1,
                                            1
                                          )
                                      )
                                    }
                                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#A9DEC2]/12 bg-[#06130E] text-[#83AC9A] transition-colors hover:border-[#7CC6A4]/45 hover:text-[#EEF7F2] disabled:cursor-not-allowed disabled:opacity-30"
                                  >
                                    <ChevronLeft className="h-3.5 w-3.5" />
                                  </button>

                                  <span className="font-sans text-xs font-medium tracking-[0.06em] text-[#DFF4E8] uppercase">
                                    {calendarMonth.toLocaleDateString('en-US', {
                                      month: 'long',
                                      year: 'numeric',
                                    })}
                                  </span>

                                  <button
                                    type="button"
                                    aria-label="Next month"
                                    onClick={() =>
                                      setCalendarMonth(
                                        (prev) =>
                                          new Date(
                                            prev.getFullYear(),
                                            prev.getMonth() + 1,
                                            1
                                          )
                                      )
                                    }
                                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-[#A9DEC2]/12 bg-[#06130E] text-[#83AC9A] transition-colors hover:border-[#7CC6A4]/45 hover:text-[#EEF7F2]"
                                  >
                                    <ChevronRight className="h-3.5 w-3.5" />
                                  </button>
                                </div>

                                {/* Weekday Labels */}
                                <div className="mb-1.5 grid grid-cols-7 text-center">
                                  {WEEKDAYS.map((day) => (
                                    <span
                                      key={day}
                                      className="font-sans text-[10px] font-light tracking-[0.12em] text-[#587D6D] uppercase"
                                    >
                                      {day}
                                    </span>
                                  ))}
                                </div>

                                {/* Day Cells */}
                                <div className="grid grid-cols-7 gap-1">
                                  {calendarDays.map((date, idx) => {
                                    if (!date) {
                                      return (
                                        <span
                                          key={`empty-${idx}`}
                                          aria-hidden="true"
                                          className="h-8"
                                        />
                                      );
                                    }

                                    const key = toDateKey(date);
                                    const isPast = key < todayKey;
                                    const isToday = key === todayKey;
                                    const startKey = startDate
                                      ? toDateKey(startDate)
                                      : null;
                                    const endKey = endDate
                                      ? toDateKey(endDate)
                                      : null;
                                    const isStart =
                                      startKey !== null && key === startKey;
                                    const isEnd =
                                      endKey !== null && key === endKey;
                                    const isInRange =
                                      startKey !== null &&
                                      endKey !== null &&
                                      key > startKey &&
                                      key < endKey;
                                    const isEndpoint = isStart || isEnd;

                                    return (
                                      <button
                                        key={key}
                                        type="button"
                                        disabled={isPast}
                                        aria-pressed={isEndpoint || isInRange}
                                        onClick={() =>
                                          handleSelectCalendarDate(date)
                                        }
                                        className={`flex h-8 w-full items-center justify-center rounded-lg font-sans text-xs tabular-nums transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#7CC6A4] ${
                                          isPast
                                            ? 'cursor-not-allowed text-[#2F473C]'
                                            : isEndpoint
                                              ? 'cursor-pointer border border-[#8DD3B2]/80 bg-[#0F3124] font-medium text-[#F4FBF7] shadow-[0_0_16px_-4px_rgba(124,198,164,0.6)]'
                                              : isInRange
                                                ? 'cursor-pointer bg-[#0D2A1F]/65 text-[#D2EFE0]'
                                                : isToday
                                                  ? 'cursor-pointer text-[#BFE6D4] ring-1 ring-[#7CC6A4]/40 hover:bg-[#0B2219]'
                                                  : 'cursor-pointer text-[#89B09F] hover:bg-[#0B2219] hover:text-[#EEF7F2]'
                                        }`}
                                      >
                                        {date.getDate()}
                                      </button>
                                    );
                                  })}
                                </div>

                                {/* Selected Window Readout */}
                                <div className="mt-3 flex items-center justify-between border-t border-[#A9DEC2]/10 pt-2.5 font-sans text-[11px]">
                                  <span className="text-[#628978]">
                                    {fullDateRangeLabel
                                      ? 'Selected window'
                                      : 'Click start and end date'}
                                  </span>
                                  <span
                                    className={`tabular-nums ${
                                      fullDateRangeLabel
                                        ? 'font-medium text-[#DFF4E8]'
                                        : 'text-[#4B6B5C]'
                                    }`}
                                  >
                                    {fullDateRangeLabel ?? 'No dates selected'}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* 03. Producer / Contact Details for Direct Booking */}
                            <div className="space-y-2">
                              <p className="flex items-center gap-2 font-sans text-xs font-medium text-[#C9E5D7]">
                                <span className="tabular-nums text-[11px] font-normal text-[#5E8B78]">
                                  03
                                </span>
                                <span>Your Details</span>
                              </p>
                              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                <label className="block space-y-1">
                                  <span className="font-sans text-[11px] text-[#7DA694]">
                                    Name
                                  </span>
                                  <input
                                    type="text"
                                    required
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="Your name"
                                    className="w-full rounded-xl border border-[#A9DEC2]/14 bg-[#040C09]/90 px-3.5 py-2 font-sans text-sm text-[#EEF7F2] placeholder-[#4B6B5C] transition-all duration-150 focus:border-[#7CC6A4]/75 focus:bg-[#06150F] focus:shadow-[0_0_24px_-8px_rgba(124,198,164,0.35)] focus:outline-none"
                                  />
                                </label>

                                <label className="block space-y-1">
                                  <span className="font-sans text-[11px] text-[#7DA694]">
                                    Email
                                  </span>
                                  <input
                                    type="email"
                                    required
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="you@studio.com"
                                    className="w-full rounded-xl border border-[#A9DEC2]/14 bg-[#040C09]/90 px-3.5 py-2 font-sans text-sm text-[#EEF7F2] placeholder-[#4B6B5C] transition-all duration-150 focus:border-[#7CC6A4]/75 focus:bg-[#06150F] focus:shadow-[0_0_24px_-8px_rgba(124,198,164,0.35)] focus:outline-none"
                                  />
                                </label>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Footer Action Bar with Slide Control & Matching LightBeamButton */}
                    <div className="mt-6 flex flex-col gap-3 border-t border-[#A9DEC2]/10 pt-5 sm:flex-row sm:items-center sm:justify-between">
                      <div className="min-h-[20px] flex-1">
                        {submitError ? (
                          <p
                            role="alert"
                            className="font-sans text-[11.5px] leading-relaxed text-[#B9D8C7]"
                          >
                            {submitError}{' '}
                            {name.trim() && email.trim() && (
                              <a
                                href={buildFallbackMailtoHref()}
                                className="border-b border-[#8DD3B2]/60 text-[#E5F6EC] transition-colors hover:text-white"
                              >
                                Open Email App
                              </a>
                            )}
                          </p>
                        ) : activeSlide === 'inquiry' ? (
                          <button
                            type="button"
                            onClick={() => {
                              setSubmitError(null);
                              setActiveSlide('booking');
                            }}
                            className="group/cal inline-flex cursor-pointer items-center gap-2 font-sans text-[11.5px] font-light text-[#84B39E] transition-colors duration-150 hover:text-[#EEF7F2] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7CC6A4]"
                          >
                            <Calendar
                              aria-hidden="true"
                              className="h-3.5 w-3.5 shrink-0 text-[#7CC6A4]"
                            />
                            <span>
                              {scheduleSummaryLabel
                                ? scheduleSummaryLabel
                                : 'Book or place a 1st Hold'}
                            </span>
                            <ChevronRight
                              aria-hidden="true"
                              className="h-3.5 w-3.5 shrink-0 text-[#7CC6A4] transition-transform duration-200 group-hover/cal:translate-x-0.5"
                            />
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              setSubmitError(null);
                              setActiveSlide('inquiry');
                            }}
                            className="group/back inline-flex cursor-pointer items-center gap-1.5 font-sans text-[11.5px] font-light text-[#84B39E] transition-colors duration-150 hover:text-[#EEF7F2] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#7CC6A4]"
                          >
                            <ChevronLeft
                              aria-hidden="true"
                              className="h-3.5 w-3.5 shrink-0 text-[#7CC6A4] transition-transform duration-200 group-hover/back:-translate-x-0.5"
                            />
                            <span>Back to Inquiry</span>
                          </button>
                        )}
                      </div>

                      <LightBeamButton
                        type="submit"
                        disabled={submitting}
                        aria-label="Submit VFX Project Inquiry or Booking to Jon Chilling With VFX — High-End Visual Effects, On-Set Supervision, Remote Outsourcing, Travel & Relocation"
                        gradientColors={['#357D5E', '#D7F4E5', '#357D5E']}
                        className="self-end disabled:opacity-60"
                      >
                        <span>
                          {submitting
                            ? 'Sending…'
                            : activeSlide === 'booking'
                              ? bookingType === '1st Hold'
                                ? 'Place 1st Hold'
                                : bookingType === 'Hard Book'
                                  ? 'Book Dates'
                                  : 'Submit Booking'
                              : 'Submit'}
                        </span>
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 20 20"
                          fill="none"
                          className="h-4 w-4 shrink-0 text-[#8DD3B2] transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:translate-x-1 group-hover:text-[#E6F7EE]"
                        >
                          <path
                            d="M3.75 10H15.75"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                          />
                          <path
                            d="M11.25 5.5L15.75 10L11.25 14.5"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </LightBeamButton>
                    </div>
                  </form>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
