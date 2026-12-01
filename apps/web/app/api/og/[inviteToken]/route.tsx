import { ImageResponse } from 'next/og';
import { NextRequest } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ inviteToken: string }> }
) {
  try {
    const { inviteToken } = await params;
    const cleanToken = inviteToken.split(/[^a-zA-Z0-9]/)[0];

    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
    
    const res = await fetch(`${apiUrl}/i/${cleanToken}`, { cache: 'no-store' });
    if (!res.ok) return new Response('Event not found', { status: 404 });

    const data = await res.json();
    const { event } = data;

    const title = event.title || 'Приглашение';
    const location = event.location || '';
    const formattedDate = new Date(event.dateTime).toLocaleString('ru-RU', {
      day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit',
    });

    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://bsbt-d92r-y79f.gw-1a.dockhost.net';

    // Скачиваем шрифт с надежного источника с таймаутом/проверкой
    const fontRes = await fetch('https://cdn.jsdelivr.net/npm/@fontsource/montserrat@5.0.8/files/montserrat-russian-700-normal.woff');
    if (!fontRes.ok) {
      throw new Error(`Failed to fetch font: ${fontRes.statusText}`);
    }
    const fontData = await fontRes.arrayBuffer();

    // Обработка фоновой картинки (если она относительная, добавляем домен)
    let bgStyle: any = {
      backgroundColor: '#0a0a0a',
      backgroundImage: 'linear-gradient(135deg, #6366f1 0%, #a855f7 50%, #ec4899 100%)',
    };

    if (event.coverImage) {
      const imageUrl = event.coverImage.startsWith('http') 
        ? event.coverImage 
        : `${baseUrl}${event.coverImage}`;
      
      bgStyle = {
        backgroundColor: '#0a0a0a',
        backgroundImage: `url(${imageUrl})`,
        backgroundSize: 'cover',
        backgroundPosition: 'center',
      };
    }

    return new ImageResponse(
      (
        <div
          style={{
            height: '100%', 
            width: '100%', 
            display: 'flex', 
            flexDirection: 'column',
            alignItems: 'center', 
            justifyContent: 'center',
            ...bgStyle,
            fontFamily: 'Montserrat', 
            padding: '80px',
          }}
        >
          {/* Затемнение фона для читаемости */}
          <div style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0, 0, 0, 0.6)', display: 'flex' }} />

          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 10, textAlign: 'center' }}>
            <div style={{ display: 'flex', fontSize: 64, fontWeight: 700, color: 'white', marginBottom: '24px', lineHeight: 1.2, textAlign: 'center' }}>
              {title}
            </div>
            <div style={{ display: 'flex', fontSize: 36, color: '#e5e5e5', marginBottom: '12px' }}>
              {formattedDate}
            </div>
            {location && (
              <div style={{ display: 'flex', fontSize: 32, color: '#a3a3a3' }}>
                {location}
              </div>
            )}
          </div>

          <div style={{ position: 'absolute', bottom: '40px', right: '60px', display: 'flex', fontSize: 32, color: 'rgba(255,255,255,0.7)', fontWeight: 700, zIndex: 10 }}>
            ✨ Зови
          </div>
        </div>
      ),
      {
        width: 768, 
        height: 1024,
        fonts: [{ name: 'Montserrat', data: fontData, style: 'normal', weight: 700 }],
      }
    );
  } catch (e: any) {
    console.error("OG Error:", e);
    return new Response(`Failed to generate the image: ${e.message}`, { status: 500 });
  }
}