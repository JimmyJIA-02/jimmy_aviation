import { useState, useEffect } from 'react';
import api from '../api/axios';
import AlbumDialog from '../components/AlbumDialog';

const photoSrc = (url) => (!url ? null : url.startsWith('/api') ? url : `/api/photo/${url}`);

// Albums: rename, change the cover, take spottings out, or delete. Spottings are put into albums by
// ticking them on All Spottings.
export default function Albums() {
  const [albums, setAlbums] = useState([]);
  const [spottings, setSpottings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // album
  const [expanded, setExpanded] = useState(() => new Set()); // album ids whose photos are shown

  const toggleExpanded = (id) => setExpanded(prev => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const [error, setError] = useState('');

  // bumped to load everything again after a change
  const [version, setVersion] = useState(0);
  const fetchAll = () => setVersion(v => v + 1);

  useEffect(() => {
    let live = true;
    Promise.all([api.get('/albums'), api.get('/spotting/all')])
      .then(([albumsRes, spottingsRes]) => {
        if (!live) return;
        setAlbums(albumsRes.data);
        setSpottings(spottingsRes.data);
      })
      .catch(err => console.error('Failed to fetch albums', err))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [version]);

  // newest first, like the album page
  const inAlbum = (id) => spottings
    .filter(s => s.albumId === id)
    .sort((a, b) => (b.spotDate || '').localeCompare(a.spotDate || ''));

  const removeSpotting = async (album, spotting) => {
    try {
      await api.delete(`/admin/albums/${album.id}/spottings/${spotting.id}`);
      fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to take it out');
    }
  };

  const deleteAlbum = async (album) => {
    if (!window.confirm(`Delete the album "${album.name}"? Its spottings stay, just no longer grouped.`)) return;
    try {
      await api.delete(`/admin/albums/${album.id}`);
      fetchAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete the album');
    }
  };

  if (loading) return <p style={{ color: '#888', fontSize: '15px' }}>Loading...</p>;

  return (
    <div style={{ width: '100%' }}>
      <h2 style={{ fontSize: '20px', fontWeight: 700, margin: '0 0 6px', letterSpacing: '-0.3px' }}>Albums</h2>
      <p style={{ color: '#888', fontSize: '14px', margin: '0 0 24px' }}>
        To make an album or add to one, tick spottings on All Spottings.
      </p>
      {error && <p style={{ color: '#cc3333', fontSize: '14px' }}>{error}</p>}

      {albums.length === 0 ? (
        <div style={{
          textAlign: 'center', padding: '60px 20px', color: '#888', background: '#fff',
          borderRadius: '8px', border: '1px solid #eee', fontSize: '15px',
        }}>No albums yet</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {albums.map(album => {
            const members = inAlbum(album.id);
            const cover = photoSrc(album.coverUrl || members[0]?.photoUrl);
            return (
              <div key={album.id} style={{ background: '#fff', border: '1px solid #eee', borderRadius: '8px', padding: '16px' }}>
                <div style={{ display: 'flex', gap: '16px', alignItems: 'flex-start' }}>
                  <div style={{ width: '160px', aspectRatio: '16 / 10', borderRadius: '6px', overflow: 'hidden', background: '#f0f0f0', flexShrink: 0 }}>
                    {cover && <img src={cover} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
                  </div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: '16px', fontWeight: 700 }}>{album.name}</div>
                    <div style={{ fontSize: '13px', color: '#888', margin: '2px 0 6px' }}>
                      {members.length} spotting{members.length !== 1 ? 's' : ''}
                      {!album.coverUrl && ' · cover: newest photo'}
                    </div>
                    {album.description && <div style={{ fontSize: '14px', color: '#555', whiteSpace: 'pre-wrap' }}>{album.description}</div>}
                  </div>
                  <div style={{ display: 'flex', gap: '12px', flexShrink: 0 }}>
                    <button onClick={() => setEditing(album)} style={linkButton('#2a6cb6')}>Edit</button>
                    <button onClick={() => deleteAlbum(album)} style={linkButton('#cc3333')}>Delete</button>
                  </div>
                </div>

                {members.length > 0 && (
                  <button onClick={() => toggleExpanded(album.id)} aria-expanded={expanded.has(album.id)} style={{
                    ...linkButton('#555'), marginTop: '12px', display: 'flex', alignItems: 'center', gap: '6px',
                  }}>
                    <span style={{ display: 'inline-block', transition: 'transform 0.15s', transform: expanded.has(album.id) ? 'rotate(90deg)' : 'none' }}>▸</span>
                    {expanded.has(album.id) ? 'Hide photos' : `Show ${members.length} photo${members.length !== 1 ? 's' : ''}`}
                  </button>
                )}

                {members.length > 0 && expanded.has(album.id) && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '8px', marginTop: '14px' }}>
                    {members.map(s => (
                      <div key={s.id} style={{ position: 'relative', aspectRatio: '16 / 10', borderRadius: '6px', overflow: 'hidden', background: '#f0f0f0' }}>
                        {photoSrc(s.photoUrl) && <img src={photoSrc(s.photoUrl)} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
                        <span style={{
                          position: 'absolute', left: 0, right: 0, bottom: 0, padding: '3px 6px', fontSize: '11px',
                          background: 'rgba(0,0,0,0.55)', color: '#fff',
                        }}>{s.registration} · {s.spotDate}</span>
                        <button onClick={() => removeSpotting(album, s)} aria-label={`Take ${s.registration} out of the album`}
                          title="Take out of the album" style={{
                            position: 'absolute', top: '4px', right: '4px', width: '22px', height: '22px', borderRadius: '50%',
                            border: 'none', background: 'rgba(0,0,0,0.6)', color: '#fff', cursor: 'pointer', fontSize: '13px', lineHeight: 1,
                          }}>×</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {editing && (
        <AlbumDialog album={editing} photos={inAlbum(editing.id)}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); fetchAll(); }} />
      )}
    </div>
  );
}

const linkButton = (color) => ({
  background: 'none', border: 'none', color, fontSize: '13px', cursor: 'pointer', padding: 0, fontWeight: 500,
});
