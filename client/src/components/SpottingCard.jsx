import { useNavigate } from 'react-router-dom';
import { tagInfo } from '../utils/spottingTags';
import { photoSrc } from '../utils/photo';

// A spotting in the gallery grid or on an album page; opens the spotting's page.
// `albumName`: shown under it, for a photo from an album that a search or filter brought out
export default function SpottingCard({ spotting, onLike, albumName }) {
    const navigate = useNavigate();
    const photoUrl = photoSrc(spotting.photoUrl);

    return (
        <div style={{
            background: '#fff',
            borderRadius: '10px',
            border: '1px solid #eee',
            overflow: 'hidden',
            transition: 'box-shadow 0.2s',
            cursor: 'default',
        }}
            onClick={() => navigate(`/spotting/${spotting.id}`)}
            onMouseEnter={(e) => e.currentTarget.style.boxShadow = '0 4px 16px rgba(0,0,0,0.08)'}
            onMouseLeave={(e) => e.currentTarget.style.boxShadow = 'none'}
        >
            {/* Photo */}
            <div style={{
                width: '100%',
                aspectRatio: '16 / 9',
                background: '#f0f0f0',
                overflow: 'hidden',
                position: 'relative',
            }}>
                {/* categories, e.g. "🎨 Special livery" */}
                {spotting.tags?.length > 0 && (
                    <div style={{
                        position: 'absolute', left: '8px', bottom: '8px', right: '8px',
                        display: 'flex', flexWrap: 'wrap', gap: '4px', pointerEvents: 'none',
                    }}>
                        {spotting.tags.map(key => tagInfo(key)).filter(Boolean).map(tag => (
                            <span key={tag.key} style={{
                                fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '999px',
                                background: 'rgba(255,255,255,0.92)', color: '#1a1a2e',
                            }}>{tag.icon} {tag.label}</span>
                        ))}
                    </div>
                )}
                {photoUrl ? (
                    <img
                        src={photoUrl}
                        alt={spotting.registration}
                        loading="lazy"
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                ) : (
                    <div style={{
                        width: '100%', height: '100%',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        color: '#ccc', fontSize: '40px',
                    }}>📷</div>
                )}
            </div>

            {/* Details */}
            <div style={{ padding: '14px 16px' }}>
                <div style={{
                    display: 'flex', justifyContent: 'space-between',
                    alignItems: 'center', marginBottom: '6px',
                }}>
                    <span style={{ fontWeight: 700, fontSize: '14px', color: '#1a1a1a' }}>
                        {spotting.registration || '—'}
                    </span>
                    <span style={{ fontSize: '13px', color: '#555', fontWeight: 500 }}>
                        {spotting.airline?.airlineName || '—'}
                    </span>
                </div>

                <div style={{
                    display: 'flex', justifyContent: 'space-between',
                    alignItems: 'center',
                }}>
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                        <button
                            onClick={() => onLike(spotting.id)}
                            style={{
                                background: 'none', border: 'none', cursor: 'pointer',
                                padding: 0, display: 'flex', alignItems: 'center', gap: '4px',
                                color: '#666', fontSize: '13px',
                            }}
                        >
                            👍 {spotting.likes || 0}
                        </button>
                    </div>
                    <span style={{ fontSize: '13px', color: '#555' }}>
                        {spotting.aircraft?.typeName || '—'}
                    </span>
                </div>

                {albumName && (
                    <div style={{ marginTop: '6px', fontSize: '11px', color: '#888', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        in <span style={{ color: '#2a6cb6' }}>{albumName}</span>
                    </div>
                )}
            </div>
        </div>
    );
}
