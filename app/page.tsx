// app/page.tsx
import Link from 'next/link'
import { HomeAuthButtons } from '@/components/HomeAuthButtons'

export default function HomePage() {
  return (
    <div className="min-h-dvh bg-ink flex flex-col overflow-hidden">
      {/* Decorations */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full bg-[var(--gold)] opacity-[0.04] blur-3xl translate-x-1/3 -translate-y-1/3" />
        <div className="absolute bottom-0 left-0 w-96 h-96 rounded-full bg-[var(--sage)] opacity-[0.05] blur-3xl -translate-x-1/2 translate-y-1/3" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full bg-[var(--gold)] opacity-[0.03] blur-2xl" />
      </div>

      {/* Nav */}
      <nav className="relative z-10 flex items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2">
          <span className="text-2xl">✂️</span>
          <span className="font-display text-2xl font-700 gradient-text-gold">CoifLib</span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/login"
            className="text-stone-300 text-sm font-medium hover:text-cream transition-colors"
          >
            Connexion
          </Link>
          <Link
            href="/register"
            className="gradient-gold text-ink text-sm font-semibold px-4 py-2 rounded-full active:scale-95 transition-all"
          >
            S'inscrire
          </Link>
        </div>
      </nav>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 text-center relative z-10 py-12">
        <div className="inline-flex items-center gap-2 glass border border-[var(--glass-border)] rounded-full px-4 py-2 text-xs text-[var(--gold-light)] mb-8">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
          100% gratuit · Aucun abonnement
        </div>

        <h1 className="font-display text-5xl md:text-7xl font-bold text-cream mb-6 leading-tight">
          La coiffure{' '}
          <span className="gradient-text-gold">bénévole</span>
          <br />
          près de chez vous
        </h1>

        <p className="text-stone-400 text-lg max-w-md mb-10 leading-relaxed">
          Trouvez un coiffeur passionné à proximité, ou proposez vos services gratuitement.
          Comme BlaBlaCar, mais pour la coiffure.
        </p>

        <HomeAuthButtons />

        {/* Features */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-20 w-full max-w-2xl">
          {[
            {
              icon: '🗺️',
              title: 'Carte interactive',
              desc: 'Trouvez les coiffeurs disponibles autour de vous en temps réel',
            },
            {
              icon: '📅',
              title: 'Réservation simple',
              desc: 'Choisissez un créneau et envoyez votre demande en 2 clics',
            },
            {
              icon: '💬',
              title: 'Chat intégré',
              desc: 'Discutez directement une fois la réservation confirmée',
            },
          ].map((f) => (
            <div key={f.title} className="glass rounded-3xl p-6 text-left">
              <div className="text-3xl mb-3">{f.icon}</div>
              <h3 className="font-display font-semibold text-cream mb-1.5">{f.title}</h3>
              <p className="text-stone-500 text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 text-center pb-8 pt-4">
        <p className="text-stone-700 text-xs">
          CoifLib · Entraide bénévole · 2025
        </p>
      </footer>
    </div>
  )
}
