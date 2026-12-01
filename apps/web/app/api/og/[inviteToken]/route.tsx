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

    // Берем данные напрямую через публичный URL или внутренний API
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
    
    const res = await fetch(`${apiUrl}/i/${cleanToken}`, { cache: 'no-store' });
    if (!res.ok) {
      return new Response(`Event not found (API: ${apiUrl})`, { status: 404 });
    }

    const data = await res.json();
    const { event } = data;

    const title = event.title || 'Приглашение';
    const location = event.location || '';
    const formattedDate = new Date(event.dateTime).toLocaleString('ru-RU', {
      day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit',
    });

    const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://bsbt-d92r-y79f.gw-1a.dockhost.net';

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
            fontFamily: 'sans-serif',
            padding: '80px',
          }}
        >
          {/* Затемнение убрано, теперь здесь просто прозрачный слой или ничего */}

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', zIndex: 10, textAlign: 'center' }}>
            <div style={{ 
                display: 'flex', 
                fontSize: 64, 
                fontWeight: 'bold', 
                color: '#000000', // Черный цвет
                marginBottom: '24px', 
                lineHeight: 1.2, 
                textAlign: 'center',
                textShadow: '0 0 8px rgba(255,255,255,0.8)' // Белая тень вокруг черного текста
            }}>
              {title}
            </div>
            <div style={{ 
                display: 'flex', 
                fontSize: 36, 
                color: '#000000', // Черный цвет
                marginBottom: '12px',
                textShadow: '0 0 6px rgba(255,255,255,0.8)' 
            }}>
              {formattedDate}
            </div>
            {location && (
              <div style={{ 
                  display: 'flex', 
                  fontSize: 32, 
                  color: '#000000', // Черный цвет
                  textShadow: '0 0 6px rgba(255,255,255,0.8)'
              }}>
                {location}
              </div>
            )}
          </div>

          <div style={{ position: 'absolute', bottom: '40px', right: '60px', display: 'flex', fontSize: 32, color: '#000000', fontWeight: 'bold', zIndex: 10, textShadow: '0 0 4px rgba(255,255,255,0.8)' }}>
            ✨ Зови
          </div>
        </div>
      ),
      {
        width: 768, 
        height: 1024,
        // Мы убрали массив fonts, теперь Satori использует стандартный системный sans-serif
      }
    );
  } catch (e: any) {
    console.error("OG Error:", e);
    return new Response(`Failed to generate the image: ${e.message}`, { status: 500 });
  }
}