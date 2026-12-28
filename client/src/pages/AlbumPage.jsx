import { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import api from '../api/axios';
import SpottingCard from '../components/SpottingCard';
import { readEntry, writeEntry } from '../utils/useBackState';
import { photoSrc, dateRange } from '../utils/photo';

function useIsMobile() {
    const [isMobile, setIsMobile] = useState(window.innerWidth < 640);
    useEffect(() => {
        const onResize = () => setIsMobile(window.innerWidth < 640);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, []);
    return isMobile;
}

// An album: its cover, name and description, then its spottings. Opening one and coming back lands
// at the same place on this page.
export default function AlbumPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const isMobile = useIsMobile();
    const [album, setAlbum] = useState(null);
    const [loading, setLoading] = useState(true);
    // opened from within the site: go back in history; opened from a link: go to the gallery
    const cameFromSite = location.key !== 'default';

    useEffect(() => {
        let live = true;
        api.get(`/albums/${id}`)
            .then(res => live && setAlbum(res.data))
            .catch(() => live && navigate('/', { replace: true }))
            .finally(() => live && setLoading(false));
        return () => { live = false; };
    }, [id, navigate]);

    // back here from a spotting: the same scroll position; the grid's photos have a fixed shape, so
    // the page is full height once the album is in
    useEffect(() => {
        if (loading) return;
        window.scrollTo({ top: readEntry(location.key, 'y') || 0 });
        const onScroll = () => writeEntry(location.key, 'y', window.scrollY);
        window.addEventListener('scroll', onScroll);
        return () => window.removeEventListener('scroll', onScroll);
    }, [loading, location.key]);

    const handleLike = async (spottingId) => {
        try {
            await api.post(`/spotting/${spottingId}/like`);
            setAlbum(a => ({
                ...a, spottings: a.spottings.map(s => s.id === spottingId ? { ...s, likes: (s.likes || 0) + 1 } : s),
            }));
        } catch (err) {
            console.error('Failed to like', err);
        }
    };

    if (loading) return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'DM Sans', sans-serif" }}>
            <p style={{ color: '#888' }}>Loading...</p>
        </div>
    );

    if (!album) return null;

    const spottings = album.spottings;
    const cover = photoSrc(album.coverUrl || spottings[0]?.photoUrl);

    return (
        <div style={{ minHeight: '100vh', fontFamily: "'DM Sans', sans-serif", background: '#fff' }}>
            {/* Top bar */}
            <div style={{
                padding: isMobile ? '14px 16px' : '20px 40px',
                borderBottom: '1px solid #eee',
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
                <button
                    onClick={() => cameFromSite ? navigate(-1) : navigate('/')}
                    style={{
                        background: 'none', border: 'none', cursor: 'pointer',
                        fontSize: isMobile ? '14px' : '15px', color: '#333', fontWeight: 500,
                        display: 'flex', alignItems: 'center', gap: '8px', fontFamily: "'DM Sans', sans-serif",
                    }}
                >
                    ← Back
                </button>
                <span style={{ fontSize: isMobile ? '12px' : '13px', color: '#888' }}>Album</span>
            </div>

            <div style={{ maxWidth: '1200px', margin: '0 auto', padding: isMobile ? '0 16px' : '0 24px' }}>
                {/* Cover, name, description */}
                <div style={{
                    display: 'flex', gap: isMobile ? '16px' : '28px', alignItems: 'center', flexWrap: 'wrap',
                    padding: isMobile ? '20px 0 4px' : '36px 0 8px',
                }}>
                    <div style={{
                        width: isMobile ? '100%' : '320px', aspectRatio: '16 / 9', borderRadius: '10px',
                        overflow: 'hidden', background: '#f0f0f0', flexShrink: 0,
                    }}>
                        {cover && <img src={cover} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
                    </div>
                    <div style={{ flex: '1 1 280px', minWidth: 0 }}>
                        <h1 style={{ margin: '0 0 6px', fontSize: isMobile ? '22px' : '28px', letterSpacing: '-0.4px', color: '#1a1a2e' }}>
                            {album.name}
                        </h1>
                        <div style={{ fontSize: '14px', color: '#888', marginBottom: album.description ? '12px' : 0 }}>
                            🎞️ {spottings.length} photo{spottings.length !== 1 ? 's' : ''}
                            {spottings.length > 0 && ` · ${dateRange(spottings)}`}
                        </div>
                        {album.description && (
                            <p style={{ margin: 0, color: '#444', fontSize: '15px', lineHeight: 1.6, maxWidth: '640px', whiteSpace: 'pre-wrap' }}>
                                {album.description}
                            </p>
                        )}
                    </div>
                </div>

                {/* The album's spottings, newest first */}
                {spottings.length === 0 ? (
                    <p style={{ textAlign: 'center', color: '#888', padding: '60px 0' }}>This album is empty.</p>
                ) : (
                    <div style={{
                        display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '20px',
                        margin: '24px 0 60px',
                    }}>
                        {spottings.map(s => <SpottingCard key={s.id} spotting={s} onLike={handleLike} />)}
                    </div>
                )}
            </div>
        </div>
    );
}
