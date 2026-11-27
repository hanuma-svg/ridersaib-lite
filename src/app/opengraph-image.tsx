import { ImageResponse } from 'next/og';

export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: '#1C1917',
          color: '#F6F5F2',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '64px',
          fontFamily: 'sans-serif',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div
            style={{
              width: '48px',
              height: '48px',
              borderRadius: '10px',
              background: '#EA580C',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#1C1917',
              fontSize: '28px',
              fontWeight: 800,
            }}
          >
            R
          </div>
          <span style={{ fontSize: '32px', fontWeight: 700, letterSpacing: '-0.02em' }}>
            RiderSaib
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', maxWidth: '920px' }}>
          <div style={{ fontSize: '64px', fontWeight: 800, lineHeight: 1.08 }}>
            The Only App You Need.
          </div>
          <div style={{ fontSize: '28px', color: '#D6D3D1', lineHeight: 1.4 }}>
            Pickup wait times across Bengaluru gates, multi-app rupee math, and dark-store shift
            dispatch.
          </div>
        </div>

        <div style={{ display: 'flex', gap: '24px', fontSize: '22px', color: '#EA580C' }}>
          <span>Koramangala 5th Block</span>
          <span>·</span>
          <span>HSR Sector 2</span>
          <span>·</span>
          <span>Indiranagar 100ft Rd</span>
        </div>
      </div>
    ),
    { ...size },
  );
}
