import {
  ArrowLeft,
  Layers,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import { TIER_SPECS } from '../data/seed';

export function HowEarningsView({
  onBack,
  onGoDeposit,
}: {
  onBack: () => void;
  onGoDeposit: () => void;
}) {
  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back"
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#dbe8e8] bg-white text-[#08333a] hover:border-[#0f766e] cursor-pointer card-shadow"
        >
          <ArrowLeft className="h-4.5 w-4.5" />
        </button>
        <span className="text-sm font-bold text-[#08333a]">Platform Guide</span>
        <div className="w-10" aria-hidden="true" />
      </div>

      {/* Hero Header matching reference layout in DropifyCommerce Teal */}
      <section className="relative overflow-hidden rounded-3xl hero-teal-card p-6 sm:p-8 text-white card-shadow space-y-4">
        <svg
          aria-hidden="true"
          viewBox="0 0 420 220"
          className="pointer-events-none absolute right-0 top-0 h-full w-auto opacity-15"
        >
          <circle cx="340" cy="40" r="110" fill="none" stroke="white" strokeWidth="24" />
          <circle cx="350" cy="175" r="140" fill="none" stroke="#5de6d3" strokeWidth="18" />
        </svg>

        <div className="relative z-10 space-y-3 max-w-xl">
          <span className="inline-flex items-center rounded-full bg-white/15 border border-white/25 px-3.5 py-1 text-xs font-bold tracking-wide text-white">
            How It Works
          </span>
          <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight leading-tight">
            How Earning Works On DropifyCommerce
          </h1>
          <p className="text-sm sm:text-base text-white/85 leading-relaxed">
            Understand order cycles, displayed commission, account eligibility and responsible
            platform use.
          </p>
        </div>
      </section>

      {/* Card 1: How Users Start Earning */}
      <article className="rounded-3xl border border-[#dbe8e8] bg-white p-6 sm:p-7 card-shadow space-y-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#edf8f6] text-[#0b5159]">
            <Sparkles className="h-5 w-5" />
          </div>
          <h2 className="text-xl font-extrabold text-[#08333a]">How Users Start Earning</h2>
        </div>
        <p className="text-sm text-[#4e6f74] leading-relaxed">
          DropifyCommerce is an intelligent product promotion and order-matching workspace designed
          to connect merchants with global catalog operators. Using smart cloud-matching workflows,
          merchants improve product visibility, order throughput, and catalog rankings while users
          receive commission rewards for completing assigned order cycles.
        </p>
        <p className="text-sm text-[#4e6f74] leading-relaxed">
          To start earning, users are required to maintain an available account balance of at least{' '}
          <span className="font-bold text-[#08333a]">20 USDT</span>. Once the required balance is
          available, the system assigns orders to the account across its eligible tier. Each user
          can receive up to <span className="font-bold text-[#08333a]">25 orders per cycle</span>,
          and completed rewards appear in Pending Task Rewards until reviewed via Payment Approval.
        </p>
      </article>

      {/* Card 2: Normal and Combined Orders */}
      <article className="rounded-3xl border border-[#dbe8e8] bg-white p-6 sm:p-7 card-shadow space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e5f1f6] text-[#1c5f7a]">
            <Layers className="h-5 w-5" />
          </div>
          <h2 className="text-xl font-extrabold text-[#08333a]">Normal and Combined Orders</h2>
        </div>
        <p className="text-sm text-[#4e6f74] leading-relaxed">
          Within the 25 assigned orders of an order cycle, tasks are allocated as single-item or
          multi-item entries based on catalog allocation and account eligibility:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-2xl border border-[#e6efef] bg-[#f8fbfb] p-4 space-y-1.5">
            <h3 className="text-sm font-bold text-[#08333a]">Normal Orders</h3>
            <p className="text-xs text-[#4e6f74] leading-relaxed">
              Contain a single catalog product per assignment and carry the standard simulated
              commission rate for your active VIP tier.
            </p>
          </div>
          <div className="rounded-2xl border border-[#cde7e3] bg-[#edf8f6] p-4 space-y-1.5">
            <h3 className="text-sm font-bold text-[#0b5159]">Combined Orders</h3>
            <p className="text-xs text-[#315459] leading-relaxed">
              Group multiple merchant products inside a single assignment. Because combined orders
              carry higher merchant value, they generally offer higher commission rewards during a
              cycle.
            </p>
          </div>
        </div>
        <p className="text-xs text-[#6c8a8f] leading-relaxed">
          The allocation of normal and combined orders is managed automatically based on merchant
          requirements and your account tier.
        </p>
      </article>

      {/* Card 3: Levels and Commission */}
      <article className="rounded-3xl border border-[#dbe8e8] bg-white p-6 sm:p-7 card-shadow space-y-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fef3dc] text-[#a36205]">
            <TrendingUp className="h-5 w-5" />
          </div>
          <h2 className="text-xl font-extrabold text-[#08333a]">Levels and Commission</h2>
        </div>
        <p className="text-sm text-[#4e6f74] leading-relaxed">
          When users complete assigned orders, they receive commissions based on the workspace tier
          associated with the order. The current commission structure is:
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {TIER_SPECS.map((tier) => (
            <div
              key={tier.id}
              className="rounded-2xl border border-[#dbe8e8] bg-[#f8fbfb] p-4 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span
                  className={`inline-flex items-center rounded-lg px-2.5 py-1 text-[11px] font-bold ${tier.accentBg} ${tier.accentText}`}
                >
                  {tier.id}
                </span>
                <span className="text-lg font-extrabold text-[#0b5159] tabular-nums">
                  {tier.ratePercent}%
                </span>
              </div>
              <h3 className="text-sm font-bold text-[#08333a]">{tier.name}</h3>
              <p className="text-xs text-[#6c8a8f] font-mono tabular-nums">{tier.rangeLabel}</p>
              <p className="text-[11px] text-[#4e6f74] leading-relaxed">
                Starts at {tier.minBalance} USDT with rates beginning from {tier.ratePercent}% based
                on order allocation and category.
              </p>
            </div>
          ))}
        </div>

        <p className="text-sm text-[#4e6f74] leading-relaxed">
          As users progress to higher VIP levels, they unlock higher-value catalog orders and
          increased commission percentages. The matching workflow assigns orders according to the
          user&apos;s account level and available balance.
        </p>
      </article>

      {/* Card 4: Responsible Use */}
      <article className="rounded-3xl border border-[#dbe8e8] bg-white p-6 sm:p-7 card-shadow space-y-3.5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#e6f7f2] text-[#047857]">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h2 className="text-xl font-extrabold text-[#08333a]">Responsible Use</h2>
        </div>
        <p className="text-sm text-[#4e6f74] leading-relaxed">
          DropifyCommerce is committed to maintaining a secure and transparent environment for all
          users. To protect workspace integrity, only one account is permitted per user, and all
          activity should follow anti-fraud, anti-money laundering (AML), and platform compliance
          guidelines. Completing orders responsibly keeps account records clean and review processing
          smooth.
        </p>
        <div className="pt-2 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={onGoDeposit}
            className="h-11 px-5 rounded-xl btn-teal-primary text-white text-sm font-semibold cursor-pointer"
          >
            Go to Deposit
          </button>
          <button
            type="button"
            onClick={onBack}
            className="h-11 px-5 rounded-xl border border-[#dbe8e8] bg-white text-sm font-semibold text-[#08333a] hover:border-[#0f766e] cursor-pointer"
          >
            Back to Workspace
          </button>
        </div>
      </article>
    </div>
  );
}
