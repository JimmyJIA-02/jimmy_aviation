import { useState, useEffect, useRef, useCallback } from 'react';

// The About page: a 787-9 tail fin with the avatar in the middle and icons in rings round it, smaller
// further out, all kept inside the fin. Hovering grows the icons near the pointer (like a macOS dock) and
// shows the hovered one's text under the fin. The items come from assets/aboutItems.js.

const NAVY = '#1a1a2e';
const W = 600, H = 445; // drawing units

// the fin, traced from a side-on photo of a 787-9 (nose to the right)
const START = [19, 13];
const SEGMENTS = [
    ['C', [52, 13], [100, 19], [128, 29]],
    ['Q', [142, 34], [151, 43]],
    ['L', [440, 338]],
    ['C', [458, 358], [490, 381], [530, 390]],
    ['C', [560, 395], [585, 396], [600, 396]],
    ['L', [182, 431]],
    ['L', START],
];
const FIN_PATH = `M${START.join(' ')} ${SEGMENTS.map(([t, ...pts]) => t + pts.map(p => p.join(' ')).join(' ')).join(' ')} Z`;

// the outline as points, for keeping icons inside it
const POLY = (() => {
    const points = [];
    let from = START;
    for (const [type, ...pts] of SEGMENTS) {
        const steps = type === 'L' ? 1 : 24;
        for (let i = 1; i <= steps; i++) {
            const t = i / steps, u = 1 - t;
            const at = (k) => type === 'L' ? from[k] + (pts[0][k] - from[k]) * t
                : type === 'Q' ? u * u * from[k] + 2 * u * t * pts[0][k] + t * t * pts[1][k]
                : u * u * u * from[k] + 3 * u * u * t * pts[0][k] + 3 * u * t * t * pts[1][k] + t * t * t * pts[2][k];
            points.push([at(0), at(1)]);
        }
        from = pts[pts.length - 1];
    }
    return points;
})();

function inside(x, y) {
    let c = false;
    for (let i = 0, j = POLY.length - 1; i < POLY.length; j = i++) {
        const [xi, yi] = POLY[i], [xj, yj] = POLY[j];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
    }
    return c;
}

function edgeDistance(x, y) {
    let best = Infinity;
    for (let i = 0, j = POLY.length - 1; i < POLY.length; j = i++) {
        const [ax, ay] = POLY[j], [bx, by] = POLY[i], dx = bx - ax, dy = by - ay;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)));
        best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
    }
    return best;
}

const fits = (x, y, size) => inside(x, y) && edgeDistance(x, y) >= size / 2 + 4;

// the avatar at the fin's centre: the point inside it furthest from every edge
const CENTRE = (() => {
    let best = { x: 0, y: 0, d: -1 };
    for (let x = 0; x <= W; x += 4) {
        for (let y = 0; y <= H; y += 4) {
            if (!inside(x, y)) continue;
            const d = edgeDistance(x, y);
            if (d > best.d) best = { x, y, d };
        }
    }
    return best;
})();
const AVATAR = 88;

// every free spot, ring by ring round the avatar, each ring's icons smaller; the inner rings fill first,
// each from the top round
const RINGS = [
    { r: 74, size: 40 }, { r: 114, size: 32 }, { r: 149, size: 26 }, { r: 181, size: 22 },
    { r: 210, size: 18 }, { r: 237, size: 15 }, { r: 262, size: 13 }, { r: 286, size: 11 },
];
const SPOTS = RINGS.flatMap((ring, k) => {
    const n = Math.floor((2 * Math.PI * ring.r) / (ring.size + 14));
    return Array.from({ length: n }, (_, i) => {
        const a = -Math.PI / 2 + (i + (k % 2) * 0.5) * (2 * Math.PI / n);
        return { x: CENTRE.x + ring.r * Math.cos(a), y: CENTRE.y + ring.r * Math.sin(a), size: ring.size, ring: k, a };
    }).filter(p => fits(p.x, p.y, p.size));
}).sort((p, q) => p.ring - q.ring
    || ((p.a + 2.5 * Math.PI) % (2 * Math.PI)) - ((q.a + 2.5 * Math.PI) % (2 * Math.PI)));

// the dock: icons within DISTANCE of the pointer grow, the closest the most (well past the fin if need be)
const DISTANCE = 90;
const peakOf = (spot, isAvatar) => (isAvatar ? spot.size * 1.12 : Math.max(spot.size * 1.8, 48));
const pct = (v, of) => `${(v / of) * 100}%`;

export default function AboutTail({ items }) {
    const [active, setActive] = useState(null); // the hovered (tapped, focused) item's key
    const [shown, setShown] = useState(null); // the last one shown, kept while its text fades out
    // nothing hovered: the first item (the avatar) is shown
    const current = active || items[0]?.key;

    if (SPOTS.length < items.length - 1) console.warn(`The fin has room for ${SPOTS.length + 1} items; the rest aren't shown`);
    const placed = items.slice(0, SPOTS.length + 1).map((item, i) => ({
        item, ...(i === 0 ? { x: CENTRE.x, y: CENTRE.y, size: AVATAR } : SPOTS[i - 1]),
    }));
    const dots = SPOTS.slice(Math.max(0, items.length - 1));

    const select = useCallback((key) => {
        setActive(key);
        if (key) setShown(key);
    }, []);

    // sizes are animated outside React: each frame eases every icon towards its size for the pointer
    const wrapRef = useRef(null);
    const iconRefs = useRef([]);
    const sizes = useRef([]);
    const pointer = useRef(null);
    const frame = useRef(0);

    const animate = useCallback(() => {
        cancelAnimationFrame(frame.current);
        const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const step = () => {
            let moving = false;
            placed.forEach((p, i) => {
                const el = iconRefs.current[i];
                if (!el) return;
                const d = pointer.current ? Math.hypot(p.x - pointer.current.x, p.y - pointer.current.y) : Infinity;
                const target = p.size + (peakOf(p, i === 0) - p.size) * Math.max(0, 1 - d / DISTANCE) ** 1.4;
                const cur = sizes.current[i] ?? p.size;
                const next = reduced ? target : cur + (target - cur) * 0.2;
                sizes.current[i] = next;
                if (Math.abs(target - next) > 0.1) moving = true;
                // width only: the height follows from aspect-ratio 1 (a % height would be of the fin's height, squashing it)
                el.style.width = pct(next, W);
                el.style.zIndex = Math.round(next);
                el.style.fontSize = `${(next / W) * 100 * (String(p.item.mark || '').length > 2 ? 0.3 : 0.42)}cqw`;
            });
            if (moving || pointer.current) frame.current = requestAnimationFrame(step);
        };
        frame.current = requestAnimationFrame(step);
    }, [placed]);

    useEffect(() => () => cancelAnimationFrame(frame.current), []);

    // on a phone, a tap on an icon shows its text and a tap anywhere else (bar the text) goes back to the avatar's
    useEffect(() => {
        const onDown = (e) => {
            if (e.pointerType === 'mouse' || e.target.closest?.('[data-about-icon], [data-about-text]')) return;
            setActive(null);
        };
        document.addEventListener('pointerdown', onDown);
        return () => document.removeEventListener('pointerdown', onDown);
    }, []);

    const onPointerMove = (e) => {
        const r = wrapRef.current.getBoundingClientRect();
        pointer.current = { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H };
        animate();
        if (e.pointerType !== 'mouse') return;
        // the icon under the pointer: the biggest one whose circle it's in
        const hit = placed
            .map((p, i) => ({ p, size: sizes.current[i] ?? p.size }))
            .filter(({ p, size }) => Math.hypot(p.x - pointer.current.x, p.y - pointer.current.y) < size / 2)
            .sort((a, b) => b.size - a.size)[0];
        const key = hit ? hit.p.item.key : null;
        if (key !== active) select(key);
    };

    const onPointerLeave = (e) => {
        pointer.current = null;
        animate();
        if (e.pointerType === 'mouse') setActive(null);
    };

    const shownItem = items.find(item => item.key === (current || shown));
    const paragraphs = shownItem ? [].concat(shownItem.text || []) : [];

    return (
        <div style={{
            maxWidth: '1200px', margin: '0 auto', padding: '32px 24px 0',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '24px',
            fontFamily: "'DM Sans', sans-serif", color: NAVY,
        }}>
            <div ref={wrapRef} onPointerMove={onPointerMove} onPointerLeave={onPointerLeave} style={{
                position: 'relative', width: '100%', maxWidth: '760px', aspectRatio: `${W} / ${H}`,
                containerType: 'inline-size', touchAction: 'manipulation',
            }}>
                <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', overflow: 'visible' }}>
                    <defs>
                        <linearGradient id="about-fin-skin" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0" stopColor="#f7f8fb" />
                            <stop offset="1" stopColor="#e6e9f0" />
                        </linearGradient>
                    </defs>
                    {/* the fuselage under the fin, the fin, and its rudder line */}
                    <path d="M118 437 Q 360 410 600 394 L600 445 L118 445 Z" fill="#e3e6ee" />
                    <path d={FIN_PATH} fill="url(#about-fin-skin)" stroke="#d3d8e2" strokeWidth="1.5" strokeLinejoin="round" />
                    <path d="M58 30 L214 428" stroke="rgba(26,26,46,.09)" strokeWidth="1.5" fill="none" />
                    {/* free spots, for things added later */}
                    {dots.map((p, i) => (
                        <circle key={i} cx={p.x} cy={p.y} r={Math.max(1.6, p.size * 0.16)} fill="rgba(26,26,46,.13)" />
                    ))}
                </svg>

                {placed.map((p, i) => {
                    const { item } = p;
                    return (
                        <button key={item.key} data-about-icon
                            ref={(el) => { iconRefs.current[i] = el; }}
                            aria-label={item.label}
                            onFocus={() => select(item.key)}
                            onBlur={() => setActive(null)}
                            onClick={() => {
                                select(item.key);
                                if (item.href) window.open(item.href, '_blank', 'noopener,noreferrer');
                            }}
                            style={{
                                position: 'absolute', left: pct(p.x, W), top: pct(p.y, H), width: pct(p.size, W), aspectRatio: '1',
                                transform: 'translate(-50%, -50%)', borderRadius: '50%', border: 0, padding: 0, cursor: 'pointer',
                                background: item.bg || '#fff', overflow: 'hidden', fontFamily: 'inherit',
                                fontSize: `${(p.size / W) * 100 * (String(item.mark || '').length > 2 ? 0.3 : 0.42)}cqw`,
                                boxShadow: i === 0 ? '0 6px 20px rgba(26,26,46,.22), 0 0 0 4px #fff' : '0 3px 10px rgba(26,26,46,.16), 0 0 0 2px #fff',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                            }}>
                            {item.icon ? (
                                <img src={item.icon} alt="" draggable={false} style={item.photo
                                    ? { width: '100%', height: '100%', objectFit: 'cover' }
                                    : { width: '70%', height: '70%', objectFit: 'contain' }} />
                            ) : (
                                <span style={{ fontWeight: 700, lineHeight: 1, letterSpacing: '-0.3px', color: item.dark ? '#fff' : NAVY }}>
                                    {item.mark}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            {/* the hovered item's text; fades out once the pointer leaves the icon */}
            <div data-about-text aria-live="polite" style={{
                textAlign: 'center', maxWidth: '560px', minHeight: '190px',
                opacity: current ? 1 : 0, transform: current ? 'none' : 'translateY(6px)', transition: 'opacity .18s, transform .18s',
                pointerEvents: current ? 'auto' : 'none',
            }}>
                {shownItem && (
                    <>
                        <div style={{ fontSize: '12px', letterSpacing: '.3em', textTransform: 'uppercase', color: '#888', marginBottom: '10px' }}>
                            {shownItem.kicker}
                        </div>
                        <h2 style={{ fontSize: '36px', letterSpacing: '-0.8px', margin: '0 0 12px', lineHeight: 1.1 }}>{shownItem.title}</h2>
                        {paragraphs.map((text, i) => (
                            <p key={i} style={{ fontSize: '16px', lineHeight: 1.65, color: '#444', margin: '0 0 10px' }}>{text}</p>
                        ))}
                        {shownItem.links?.length > 0 && (
                            <div style={{ display: 'flex', justifyContent: 'center', gap: '22px', marginTop: '14px' }}>
                                {shownItem.links.map(link => (
                                    <a key={link.href} href={link.href} target="_blank" rel="noopener noreferrer"
                                        aria-label={link.label} title={link.label}
                                        style={{ opacity: 0.65, transition: 'opacity .15s, transform .15s', display: 'block' }}
                                        onMouseEnter={(e) => { e.currentTarget.style.opacity = 1; e.currentTarget.style.transform = 'translateY(-2px)'; }}
                                        onMouseLeave={(e) => { e.currentTarget.style.opacity = 0.65; e.currentTarget.style.transform = 'none'; }}>
                                        <img src={link.icon} alt="" style={{ width: '28px', height: '28px', display: 'block' }} />
                                    </a>
                                ))}
                            </div>
                        )}
                        {shownItem.href && (
                            <a href={shownItem.href} target="_blank" rel="noopener noreferrer"
                                style={{ color: '#2a6cb6', fontWeight: 600, fontSize: '14px', textDecoration: 'none' }}>
                                Open {shownItem.label} →
                            </a>
                        )}
                    </>
                )}
            </div>        </div>
    );
}
