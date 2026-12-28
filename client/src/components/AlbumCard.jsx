import { useNavigate } from 'react-router-dom';
import { photoSrc, dateRange } from '../utils/photo';

const STACK = '4px 4px 0 -1px #fff, 4px 4px 0 0 #e0e0e0, 8px 8px 0 -1px #fff, 8px 8px 0 0 #e0e0e0';

// An album in the gallery grid: its cover with two cards peeking out behind, opening the album page.
// `spottings` are the album's spottings, newest first.
export default function AlbumCard({ album, spottings }) {
    const navigate = useNavigate();
    const cover = photoSrc(album.coverUrl || spottings[0]?.photoUrl);
    const airlines = [...new Set(spottings.map(s => s.airline?.airlineName).filter(Boolean))];

    return (
        <div
            onClick={() => navigate(`/album/${album.id}`)}
            style={{
                background: '#fff', borderRadius: '10px', border: '1px solid #eee', overflow: 'hidden',
                cursor: 'pointer', transition: 'box-shadow 0.2s, transform 0.2s', margin: '0 8px 8px 0',
                boxShadow: STACK,
            }}
            onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = `${STACK}, 0 10px 20px rgba(0,0,0,0.08)`;
            }}
            onMouseLeave={(e) => { e.currentTarget.style.transform = 'none'; e.currentTarget.style.boxShadow = STACK; }}
        >
            <div style={{ width: '100%', aspectRatio: '16 / 9', background: '#f0f0f0', overflow: 'hidden', position: 'relative' }}>
                {cover ? (
                    <img src={cover} alt={album.name} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                ) : (
                    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#ccc', fontSize: '40px' }}>📷</div>
                )}
                <span style={{
                    position: 'absolute', left: '8px', bottom: '8px', fontSize: '11px', fontWeight: 700,
                    padding: '3px 8px', borderRadius: '999px', background: 'rgba(26,26,46,0.88)', color: '#fff',
                    pointerEvents: 'none',
                }}>🎞️ Album · {spottings.length} photo{spottings.length !== 1 ? 's' : ''}</span>
            </div>
            <div style={{ padding: '14px 16px' }}>
                <div style={{
                    fontWeight: 700, fontSize: '15px', color: '#1a1a1a', marginBottom: '6px',
                    overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                }}>{album.name}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', fontSize: '13px', color: '#555' }}>
                    <span style={{ whiteSpace: 'nowrap' }}>{dateRange(spottings)}</span>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {airlines.slice(0, 2).join(', ')}{airlines.length > 2 ? '…' : ''}
                    </span>
                </div>
            </div>
        </div>
    );
}
