import Link from 'next/link';

/**
 * Страница свадьбы: пейволл для бесплатных пользователей,
 * переход в админку для Pro. Пока заглушка — все идут в админку.
 */

export default function WeddingPage() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-gradient-to-br from-rose-50 via-pink-50 to-stone-100">
      {/* Фоновый узор */}
      <div 
        className="pointer-events-none absolute inset-0 opacity-[0.03]" 
        style={{ 
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='80' height='80' viewBox='0 0 80 80' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23be185d' fill-opacity='0.4'%3E%3Cpath d='M50 50c0-5.523 4.477-10 10-10s10 4.477 10 10-4.477 10-10 10c0 5.523-4.477 10-10 10s-10-4.477-10-10 4.477-10 10-10zM10 10c0-5.523 4.477-10 10-10s10 4.477 10 10-4.477 10-10 10c0 5.523-4.477 10-10 10S0 25.523 0 20s4.477-10 10-10zm10 8c4.418 0 8-3.582 8-8s-3.582-8-8-8-8 3.582-8 8 3.582 8 8 8zm40 40c4.418 0 8-3.582 8-8s-3.582-8-8-8-8 3.582-8 8 3.582 8 8 8z' /%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} 
        aria-hidden="true" 
      />
      
      <div className="relative z-10 mx-auto max-w-2xl px-4 py-16 text-center">
        {/* Иконка */}
        <div className="mx-auto mb-8 flex h-24 w-24 items-center justify-center rounded-full bg-white shadow-xl">
          <span className="text-5xl">💍</span>
        </div>
        
        {/* Заголовок */}
        <h1 className="text-4xl font-bold text-stone-900 sm:text-5xl">
          Свадебное приглашение
        </h1>
        <p className="mt-4 text-lg leading-relaxed text-stone-600">
          Создайте утончённое приглашение для самого важного дня. 
          Кружево, тиснение, анимация раскрытия — всё, чтобы гости сказали «Вау».
        </p>
        
        {/* Преимущества */}
        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-rose-100 bg-white/80 p-4 backdrop-blur-sm">
            <div className="text-2xl">✨</div>
            <p className="mt-2 text-sm font-semibold text-stone-900">Премиум-шаблоны</p>
          </div>
          <div className="rounded-2xl border border-rose-100 bg-white/80 p-4 backdrop-blur-sm">
            <div className="text-2xl">📱</div>
            <p className="mt-2 text-sm font-semibold text-stone-900">QR для гостей</p>
          </div>
          <div className="rounded-2xl border border-rose-100 bg-white/80 p-4 backdrop-blur-sm">
            <div className="text-2xl">📄</div>
            <p className="mt-2 text-sm font-semibold text-stone-900">PDF-экспорт</p>
          </div>
        </div>
        
        {/* Кнопка создания */}
        <div className="mt-10">
          <Link
            href="/admin/new?type=wedding"
            className="inline-flex items-center gap-2 rounded-full bg-rose-600 px-8 py-4 text-base font-bold text-white shadow-lg transition-all hover:bg-rose-700 hover:shadow-xl active:scale-95"
          >
            Создать приглашение
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </Link>
        </div>
        
        {/* Примеры */}
        <div className="mt-12 rounded-3xl border border-stone-200 bg-white/60 p-6 backdrop-blur-sm">
          <p className="text-sm font-semibold uppercase tracking-wider text-stone-500">Как это выглядит</p>
          <div className="mt-4 aspect-[3/4] overflow-hidden rounded-2xl bg-gradient-to-br from-stone-100 to-stone-200">
            <div className="flex h-full items-center justify-center text-stone-400">
              <div className="text-center">
                <div className="text-4xl">💌</div>
                <p className="mt-2 text-sm">Превью приглашения</p>
              </div>
            </div>
          </div>
        </div>
        
        {/* Назад */}
        <div className="mt-8">
          <Link href="/" className="text-sm text-stone-500 transition-colors hover:text-stone-700">
            ← Выбрать другой тип события
          </Link>
        </div>
      </div>
    </main>
  );
}
