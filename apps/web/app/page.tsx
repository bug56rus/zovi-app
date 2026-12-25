import Link from 'next/link';

/**
 * Главная страница «Зови»: выбор типа события.
 * Свадьба — премиум (пейволл), остальные — бесплатно с лимитами.
 * Вход по email, пробный период 3 дня на первый адрес.
 */

const EVENTS = [
  {
    id: 'wedding',
    title: 'Свадьба',
    subtitle: 'Утончённые приглашения для самого важного дня',
    icon: '💍',
    premium: true,
    price: '299₽/мес',
    href: '/wedding',
    gradient: 'from-rose-50 to-pink-100',
    accent: '#be185d',
  },
  {
    id: 'birthday',
    title: 'День рождения',
    subtitle: 'Яркие открытки для праздника',
    icon: '🎂',
    premium: false,
    href: '/birthday',
    gradient: 'from-amber-50 to-orange-100',
    accent: '#c2410c',
  },
  {
    id: 'corporate',
    title: 'Корпоратив',
    subtitle: 'Деловые приглашения с стилем',
    icon: '🏢',
    premium: false,
    href: '/corporate',
    gradient: 'from-slate-50 to-blue-100',
    accent: '#1e40af',
  },
  {
    id: 'party',
    title: 'Вечеринка',
    subtitle: 'Неформальные зови для друзей',
    icon: '🎉',
    premium: false,
    href: '/party',
    gradient: 'from-violet-50 to-purple-100',
    accent: '#7c3aed',
  },
];

function EventCard({ event }: { event: typeof EVENTS[number] }) {
  return (
    <Link
      href={event.href}
      className={`group relative flex flex-col items-center rounded-3xl border border-stone-200 bg-gradient-to-br ${event.gradient} p-8 text-center shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl`}
    >
      {event.premium ? (
        <span className="absolute -top-3 right-4 rounded-full bg-rose-600 px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-white shadow-lg">
          Премиум
        </span>
      ) : null}
      
      <span className="mb-4 text-5xl transition-transform duration-300 group-hover:scale-110" aria-hidden="true">
        {event.icon}
      </span>
      
      <h2 className="text-xl font-bold text-stone-900">{event.title}</h2>
      <p className="mt-2 text-sm leading-relaxed text-stone-600">{event.subtitle}</p>
      
      {event.premium ? (
        <div className="mt-4 flex items-center gap-2">
          <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-bold" style={{ color: event.accent }}>
            {event.price}
          </span>
          <svg className="h-4 w-4 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
          </svg>
        </div>
      ) : (
        <span className="mt-4 rounded-full bg-white/80 px-3 py-1 text-xs font-bold text-emerald-700">
          Бесплатно
        </span>
      )}
      
      <span className="mt-6 inline-flex items-center gap-1 text-sm font-semibold text-stone-700 transition-colors group-hover:text-stone-900">
        Создать
        <svg className="h-4 w-4 transition-transform group-hover:translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </span>
    </Link>
  );
}

export default function HomePage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-gradient-to-br from-stone-50 via-white to-stone-100">
      {/* Фоновый узор */}
      <div 
        className="pointer-events-none absolute inset-0 opacity-[0.02]" 
        style={{ 
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%239C92AC' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} 
        aria-hidden="true" 
      />
      
      {/* Хедер */}
      <header className="relative z-10 px-4 py-12 text-center sm:py-16">
        <div className="mx-auto max-w-2xl">
          <h1 className="text-5xl font-bold tracking-tight text-stone-900 sm:text-6xl">
            Зови
          </h1>
          <p className="mt-4 text-lg leading-relaxed text-stone-600 sm:text-xl">
            Приглашения, которые хочется открыть
          </p>
          <p className="mt-2 text-sm text-stone-500">
            Создайте красивое приглашение за 5 минут — свадьба, день рождения, корпоратив или вечеринка
          </p>
        </div>
      </header>
      
      {/* Карточки событий */}
      <section className="relative z-10 mx-auto max-w-5xl px-4 pb-16">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {EVENTS.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      </section>
      
      {/* Преимущества */}
      <section className="relative z-10 border-t border-stone-200 bg-white/50 px-4 py-12 backdrop-blur-sm">
        <div className="mx-auto max-w-4xl">
          <h2 className="text-center text-2xl font-bold text-stone-900">Почему Зови?</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-3">
            <div className="text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-100 text-2xl">
                ✨
              </div>
              <h3 className="font-bold text-stone-900">Красиво</h3>
              <p className="mt-1 text-sm text-stone-600">Утончённый дизайн, кружево, тиснение, анимации</p>
            </div>
            <div className="text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-100 text-2xl">
                ⚡
              </div>
              <h3 className="font-bold text-stone-900">Быстро</h3>
              <p className="mt-1 text-sm text-stone-600">Готовое приглашение за 5 минут, без дизайнера</p>
            </div>
            <div className="text-center">
              <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-100 text-2xl">
                📱
              </div>
              <h3 className="font-bold text-stone-900">Удобно</h3>
              <p className="mt-1 text-sm text-stone-600">Работает на телефоне, гости отвечают в один клик</p>
            </div>
          </div>
        </div>
      </section>
      
      {/* Футер */}
      <footer className="relative z-10 border-t border-stone-200 bg-stone-50 px-4 py-8 text-center text-sm text-stone-500">
        <p>© 2025 Зови. Сделано с любовью в России.</p>
        <div className="mt-2 flex justify-center gap-4">
          <a href="/pricing" className="hover:text-stone-700">Тарифы</a>
          <a href="/about" className="hover:text-stone-700">О проекте</a>
          <a href="/support" className="hover:text-stone-700">Поддержка</a>
        </div>
      </footer>
    </main>
  );
}
