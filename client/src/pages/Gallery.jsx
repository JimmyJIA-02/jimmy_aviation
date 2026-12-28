import { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import useBackState, { readEntry, writeEntry } from '../utils/useBackState';
import ReactMarkdown from 'react-markdown';
import rehypeRaw from 'rehype-raw';
import aboutContent from '../assets/about.md?raw';


import api from '../api/axios';
import RouteMap from '../components/RouteMap';
import SkyBackground from '../components/SkyBackground';
import SpottingLocations from '../components/SpottingLocations';
import { FilterSheet, ActiveFilters } from '../components/GalleryFilters';
import { EMPTY_FILTERS, facetRows, passes, hasFilters } from '../utils/galleryFilters';
import { searchFields, queryWords, matchesQuery, albumMatches } from '../utils/search';
import SpottingCard from '../components/SpottingCard';
import AlbumCard from '../components/AlbumCard';

const TABS = [
    { key: 'gallery', label: 'GALLERY' },
    { key: 'logbook', label: 'LOGBOOK' },
    { key: 'about', label: 'ABOUT ME' },
];

export default function Gallery() {
    const location = useLocation();
    const navigate = useNavigate();
    const [spottings, setSpottings] = useState([]);
    const [albums, setAlbums] = useState([]);
    const [loading, setLoading] = useState(true);
    // tab, search and filters belong to this step in the history, so going back brings them back
    const [activeTab, setActiveTab] = useBackState('tab', 'gallery');
    // also kept in the address (?q=qantas), so it can be shared
    const [search, setSearch] = useBackState('search', new URLSearchParams(location.search).get('q') || '');
    const [showFilter, setShowFilter] = useState(false);
    const [filters, setFilters] = useBackState('filters', EMPTY_FILTERS);
    const [showBackToTop, setShowBackToTop] = useState(false);

    // where this step was scrolled to; read as soon as the step changes, before anything scrolls
    const restoreY = useMemo(() => readEntry(location.key, 'y') || 0, [location.key]);

    useEffect(() => {
        if (loading) return;
        const handleScroll = () => {
            setShowBackToTop(window.scrollY > 200);
            writeEntry(location.key, 'y', window.scrollY);
        };
        window.addEventListener('scroll', handleScroll);
        return () => window.removeEventListener('scroll', handleScroll);
    }, [loading, location.key]);

    // once the spottings are in, and on every step back or forward. The logbook's boards and map fill in
    // after that, so keep trying while the page grows, until it gets there, 3 s pass or the visitor scrolls
    useEffect(() => {
        if (loading) return;
        window.scrollTo({ top: restoreY });
        if (!restoreY) return;
        // checked every frame: body is height 100% in index.css, so its size doesn't show the page growing
        let frame;
        const until = performance.now() + 3000;
        const retry = () => {
            if (Math.abs(window.scrollY - restoreY) <= 1 || performance.now() > until) return;
            window.scrollTo({ top: restoreY });
            frame = requestAnimationFrame(retry);
        };
        frame = requestAnimationFrame(retry);
        const stop = () => cancelAnimationFrame(frame);
        const userEvents = ['wheel', 'touchstart', 'keydown'];
        userEvents.forEach(e => window.addEventListener(e, stop, { once: true }));
        return () => {
            stop();
            userEvents.forEach(e => window.removeEventListener(e, stop));
        };
    }, [loading, restoreY]);

    useEffect(() => {
        const url = new URL(window.location.href);
        if (search.trim()) url.searchParams.set('q', search.trim());
        else url.searchParams.delete('q');
        window.history.replaceState(window.history.state, '', url);
    }, [search]);

    useEffect(() => {
        // albums are extra: without them the gallery still works, just with every photo on its own
        Promise.all([api.get('/spotting/all'), api.get('/albums').catch(() => ({ data: [] }))])
            .then(([spottingsRes, albumsRes]) => {
                setSpottings(spottingsRes.data);
                setAlbums(albumsRes.data);
            })
            .catch(err => console.error('Failed to fetch', err))
            .finally(() => setLoading(false));
    }, []);

    const handleLike = async (id) => {
        try {
            await api.post(`/spotting/${id}/like`);
            setSpottings(spottings.map(s =>
                s.id === id ? { ...s, likes: (s.likes || 0) + 1 } : s
            ));
        } catch (err) {
            console.error('Failed to like', err);
        }
    };

    const searchable = useMemo(() => spottings.map(s => ({ spotting: s, fields: searchFields(s) })), [spottings]);

    // the filter counts follow the search, so they always match what the grid can show
    const rows = useMemo(() => {
        const words = queryWords(search);
        return facetRows(searchable
            .filter(({ fields }) => matchesQuery(fields, words))
            .map(({ spotting }) => spotting));
    }, [searchable, search]);

    // each album's spottings, newest first; albums with none aren't shown
    const albumSpottings = useMemo(() => {
        const byAlbum = new Map(albums.map(a => [a.id, []]));
        for (const s of spottings) byAlbum.get(s.albumId)?.push(s);
        for (const list of byAlbum.values()) list.sort((a, b) => (b.spotDate || '').localeCompare(a.spotDate || ''));
        return byAlbum;
    }, [albums, spottings]);
    const albumName = (id) => albums.find(a => a.id === id)?.name;

    // What the grid shows, as { spotting } or { album }, newest first:
    // - nothing searched or filtered: albums as one card each, their photos not on their own
    // - Album picked in the filter: only albums, found by name; the other filters keep albums with a matching photo
    // - otherwise: matching photos one by one (album ones too), plus albums whose name matches the search
    const items = useMemo(() => {
        const words = queryWords(search);
        const matched = rows.filter(row => passes(row, filters)).map(row => row.spotting);
        const albumPicked = filters.tag.includes('album');
        const otherFilters = { ...filters, tag: filters.tag.filter(t => t !== 'album') };
        // an album with a photo passing the filters other than Album (the search is about its name)
        const albumPasses = (album) => facetRows(albumSpottings.get(album.id)).some(row => passes(row, otherFilters));
        const shownAlbums = albums.filter(a => albumSpottings.get(a.id)?.length);

        let list;
        if (!words.length && !hasFilters(filters)) {
            list = [
                ...spottings.filter(s => !albumSpottings.has(s.albumId)).map(spotting => ({ spotting })),
                ...shownAlbums.map(album => ({ album })),
            ];
        } else if (albumPicked) {
            list = [
                // photos outside albums that another picked category brought in (Album or Cargo)
                ...matched.filter(s => !albumSpottings.has(s.albumId)).map(spotting => ({ spotting })),
                ...shownAlbums.filter(a => albumMatches(a, words) && albumPasses(a)).map(album => ({ album })),
            ];
        } else {
            list = [
                ...matched.map(spotting => ({ spotting })),
                ...(words.length ? shownAlbums.filter(a => albumMatches(a, words) && albumPasses(a)).map(album => ({ album })) : []),
            ];
        }
        const dateOf = (item) => (item.album ? albumSpottings.get(item.album.id)[0].spotDate : item.spotting.spotDate) || '';
        return list.sort((a, b) => dateOf(b).localeCompare(dateOf(a)));
    }, [rows, filters, search, spottings, albums, albumSpottings]);
    const browsing = !search.trim() && !hasFilters(filters);

    // a step of its own in the history, so back returns to Spotted At
    const openAirport = (iata) => {
        navigate({ search: location.search }, { state: { tab: 'gallery', filters: { ...EMPTY_FILTERS, at: [iata] } } });
    };

    const closeFilter = useCallback(() => setShowFilter(false), []);

    // every tab sits on the same sky, so it keeps flying when switching tabs
    const page = (content) => <><SkyBackground spottings={spottings} />{content}</>;

    const pickCount = Object.values(filters).reduce((n, picked) => n + picked.length, 0);
    const hasActiveFilters = pickCount > 0;

    if (activeTab === 'about') {
        return page(
            <div style={{ minHeight: '100vh', fontFamily: "'DM Sans', sans-serif" }}>
                <NavBar activeTab={activeTab} setActiveTab={setActiveTab} />
                <div style={{
                    maxWidth: '720px', margin: '60px auto', padding: '0 24px',
                    lineHeight: '1.8', color: '#333', fontSize: '16px',
                }}>
                    <div style={{
                        float: 'right',
                        marginLeft: '32px',
                        marginBottom: '16px',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: '12px',
                    }}>
                        <img
                            src="/aboutme.PNG"
                            alt="Jimmy"
                            style={{
                                width: '160px',
                                height: '160px',
                                borderRadius: '50%',
                                objectFit: 'cover',
                                border: '3px solid #eee',
                            }}
                        />
                        <div style={{ display: 'flex', gap: '50px' }}>
                            <a href="https://www.instagram.com/jimmyjia02/" target="_blank" rel="noopener noreferrer">
                                <img src="/instagram.png" alt="Instagram" style={{ width: '28px', height: '28px', transition: 'opacity 0.2s', opacity: 0.6 }} onMouseEnter={(e) => e.currentTarget.style.opacity = 1} onMouseLeave={(e) => e.currentTarget.style.opacity = 0.6} />
                            </a>
                            <a href="https://www.linkedin.com/in/jianing-jia" target="_blank" rel="noopener noreferrer">
                                <img src="/linkedin.png" alt="LinkedIn" style={{ width: '28px', height: '28px', transition: 'opacity 0.2s', opacity: 0.6 }} onMouseEnter={(e) => e.currentTarget.style.opacity = 1} onMouseLeave={(e) => e.currentTarget.style.opacity = 0.6} />
                            </a>
                            <a href="https://www.jetphotos.com/photographer/537489" target="_blank" rel="noopener noreferrer">
                                <img src="/jp.png" alt="JetPhotos" style={{ width: '28px', height: '28px', transition: 'opacity 0.2s', opacity: 0.6 }} onMouseEnter={(e) => e.currentTarget.style.opacity = 1} onMouseLeave={(e) => e.currentTarget.style.opacity = 0.6} />
                            </a>
                        </div>
                    </div>
                    <ReactMarkdown rehypePlugins={[rehypeRaw]}
                        components={{
                            h1: ({ children }) => <h1 style={{ fontSize: '32px', fontWeight: 700, marginBottom: '16px', letterSpacing: '-0.5px', color: '#1a1a1a' }}>{children}</h1>,
                            h2: ({ children }) => <h2 style={{ fontSize: '24px', fontWeight: 700, marginBottom: '12px', marginTop: '32px', letterSpacing: '-0.3px', color: '#1a1a1a' }}>{children}</h2>,
                            h3: ({ children }) => <h3 style={{ fontSize: '18px', fontWeight: 600, marginBottom: '8px', marginTop: '24px', color: '#333' }}>{children}</h3>,
                            p: ({ children }) => <p style={{ marginBottom: '16px', lineHeight: '1.8' }}>{children}</p>,
                            a: ({ href, children }) => <a href={href} style={{ color: '#2a6cb6', textDecoration: 'none' }} target="_blank" rel="noopener noreferrer">{children}</a>,
                            ul: ({ children }) => <ul style={{ marginBottom: '16px', paddingLeft: '24px' }}>{children}</ul>,
                            li: ({ children }) => <li style={{ marginBottom: '6px' }}>{children}</li>,
                            img: ({ src, alt }) => <img src={src} alt={alt} style={{ maxWidth: '100%', borderRadius: '8px', margin: '16px 0' }} />,
                            blockquote: ({ children }) => <blockquote style={{ borderLeft: '3px solid #ddd', paddingLeft: '16px', color: '#666', margin: '16px 0', fontStyle: 'italic' }}>{children}</blockquote>,
                        }}
                    >
                        {aboutContent}
                    </ReactMarkdown>
                    <div style={{
                        display: 'flex',
                        gap: '16px',
                        marginTop: '32px',
                        justifyContent: 'center',
                    }}>
                        <img src="/adb.png" alt="" style={{
                            borderRadius: '8px',
                            objectFit: 'cover',
                            height: '100px',
                        }} />
                        <img src="/fr24.png" alt="" style={{
                            borderRadius: '8px',
                            objectFit: 'cover',
                            height: '100px',
                        }} />
                    </div>
                </div>
                <footer style={{
                    textAlign: 'center',
                    padding: '48px 24px 32px',
                    color: '#bbb',
                    fontSize: '13px',
                    fontFamily: "'DM Sans', sans-serif",
                    borderTop: '1px solid #f0f0f0',
                    marginTop: '48px',
                }}>
                    <p style={{ marginBottom: '4px' }}>© {new Date().getFullYear()} Jimmy's Aviation · Melbourne, Australia</p>
                    <p>COYG!</p>
                </footer>
            </div>
        );
    }

    if (activeTab === 'logbook') {
        return page(
            <div style={{ minHeight: '100vh', fontFamily: "'DM Sans', sans-serif" }}>
                <NavBar activeTab={activeTab} setActiveTab={setActiveTab} />

                <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '40px 24px' }}>
                    <h2 style={{
                        fontSize: '18px',
                        fontWeight: 700,
                        color: '#1a1a2e',
                        marginBottom: '16px',
                        letterSpacing: '-0.3px',
                    }}>Spotting Locations</h2>

                    <SpottingLocations onOpenAirport={openAirport} />

                    <h2 style={{
                        fontSize: '18px',
                        fontWeight: 700,
                        color: '#1a1a2e',
                        marginBottom: '16px',
                        letterSpacing: '-0.3px',
                    }}>Spotting Routes</h2>
                    <RouteMap spottings={spottings} />
                </div>
                <footer style={{
                    textAlign: 'center',
                    padding: '48px 24px 32px',
                    color: '#bbb',
                    fontSize: '13px',
                    fontFamily: "'DM Sans', sans-serif",
                    borderTop: '1px solid #f0f0f0',
                    marginTop: '48px',
                }}>
                    <p style={{ marginBottom: '4px' }}>© {new Date().getFullYear()} Jimmy's Aviation · Melbourne, Australia</p>
                    <p>COYG!</p>
                </footer>
            </div>
        );
    }

    return page(
        <div style={{ minHeight: '100vh', fontFamily: "'DM Sans', sans-serif" }}>
            <NavBar activeTab={activeTab} setActiveTab={setActiveTab} />

            {/* Controls row */}
            <div style={{
                maxWidth: '1200px', margin: '0 auto', padding: '24px 16px 0',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                flexWrap: 'wrap', gap: '12px',
            }}>
                {/* Filter button: opens the filter panel */}
                <button
                    onClick={() => setShowFilter(true)}
                    style={{
                        display: 'flex', alignItems: 'center', gap: '8px',
                        padding: '10px 20px',
                        background: '#fff',
                        border: hasActiveFilters ? '2px solid #1a1a2e' : '1.5px solid #ddd',
                        borderRadius: '24px',
                        fontSize: '14px', fontWeight: 600,
                        cursor: 'pointer', color: '#333',
                    }}
                >
                    <span style={{ fontSize: '16px' }}>☰</span>
                    FILTER
                    {hasActiveFilters && (
                        <span style={{
                            background: '#1a1a2e', color: '#fff', borderRadius: '999px',
                            minWidth: '20px', height: '20px', padding: '0 6px', fontSize: '11px', boxSizing: 'border-box',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                        }}>{pickCount}</span>
                    )}
                </button>

                {/* Search bar */}
                <div style={{
                    display: 'flex', alignItems: 'center',
                    border: '1.5px solid #ddd', borderRadius: '24px',
                    // wide enough for the whole placeholder; on a phone it takes the row instead
                    padding: '8px 16px', width: '400px', maxWidth: '100%', boxSizing: 'border-box',
                }}>
                    <span style={{ color: '#888', marginRight: '8px', fontSize: '16px' }}>🔍</span>
                    <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search for airline, registration, flight, airport..."
                        style={{
                            border: 'none', outline: 'none', fontSize: '14px',
                            width: '100%', background: 'transparent',
                        }}
                    />
                </div>
            </div>

            <ActiveFilters filters={filters} onChange={setFilters} shown={items.length} total={spottings.length} />
            <FilterSheet open={showFilter} onClose={closeFilter} rows={rows} filters={filters}
                onChange={setFilters} resultCount={items.length} />

            {/* Card grid */}
            <div style={{
                maxWidth: '1200px', margin: '24px auto', padding: '0 24px',
            }}>
                {loading ? (
                    <p style={{ textAlign: 'center', color: '#888', padding: '60px 0' }}>Loading...</p>
                ) : items.length === 0 ? (
                    <p style={{ textAlign: 'center', color: '#888', padding: '60px 0', fontSize: '15px' }}>
                        {search || hasActiveFilters ? 'No spottings match your filters.' : 'No spottings yet.'}
                    </p>
                ) : (
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
                        gap: '20px',
                    }}>
                        {items.map(({ spotting, album }) => album ? (
                            <AlbumCard key={album.id} album={album} spottings={albumSpottings.get(album.id)} />
                        ) : (
                            // a photo from an album, brought out by a search or filter, says which album
                            <SpottingCard key={spotting.id} spotting={spotting} onLike={handleLike}
                                albumName={browsing ? null : albumName(spotting.albumId)} />
                        ))}
                    </div>
                )}
            </div>

            {showBackToTop && (
                <button
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                    style={{
                        position: 'fixed',
                        bottom: '76px', // just above the planes switch in the corner
                        right: '32px',
                        width: '44px',
                        height: '44px',
                        borderRadius: '50%',
                        background: '#ffffff',
                        color: '#000000',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '20px',
                        fontWeight: 'bold',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'opacity 0.3s',
                        zIndex: 50,
                    }}
                >
                    ↑
                </button>
            )}

            <footer style={{
                textAlign: 'center',
                padding: '48px 24px 32px',
                color: '#bbb',
                fontSize: '13px',
                fontFamily: "'DM Sans', sans-serif",
                borderTop: '1px solid #f0f0f0',
                marginTop: '48px',
            }}>
                <p style={{ marginBottom: '4px' }}>© {new Date().getFullYear()} Jimmy's Aviation · Melbourne, Australia</p>
                <p>COYG!</p>
            </footer>
        </div>
    );
}

function NavBar({ activeTab, setActiveTab }) {
    return (
        <nav style={{
            display: 'flex',
            justifyContent: 'center',
            gap: '24px',
            padding: '24px 16px',
            borderBottom: '1px solid #eee',
            flexWrap: 'wrap',
        }}>
            {TABS.map(tab => (
                <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    style={{
                        background: 'none', border: 'none',
                        fontSize: '14px', fontWeight: 700,
                        letterSpacing: '1px',
                        color: activeTab === tab.key ? '#1a1a1a' : '#bbb',
                        cursor: 'pointer',
                        padding: '4px 0',
                        borderBottom: activeTab === tab.key ? '2px solid #1a1a1a' : '2px solid transparent',
                        transition: 'all 0.2s',
                        fontFamily: "'DM Sans', sans-serif",
                    }}
                >
                    {tab.label}
                </button>
            ))}
        </nav>
    );
}
