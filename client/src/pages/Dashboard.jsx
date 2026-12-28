import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import AlbumDialog from '../components/AlbumDialog';

export default function Dashboard() {
  const [spottings, setSpottings] = useState([]);
  const [albums, setAlbums] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortField, setSortField] = useState('spotDate');
  const [sortDir, setSortDir] = useState('desc');
  // album mode, started by a button: 'new' (tick photos, then name the album) or 'add' (tick photos, pick an album)
  const [albumMode, setAlbumMode] = useState(null);
  const [ticked, setTicked] = useState(() => new Set()); // spotting ids
  const [targetAlbum, setTargetAlbum] = useState('');
  const [makingAlbum, setMakingAlbum] = useState(false);
  const [message, setMessage] = useState('');

  const startAlbumMode = (mode) => { setAlbumMode(mode); setTicked(new Set()); setTargetAlbum(''); setMessage(''); };
  const endAlbumMode = (done) => { setAlbumMode(null); setTicked(new Set()); setMessage(done || ''); };

  // bumped to load everything again after a change
  const [version, setVersion] = useState(0);
  const fetchAll = () => setVersion(v => v + 1);

  useEffect(() => {
    let live = true;
    Promise.all([api.get('/spotting/all'), api.get('/albums')])
      .then(([spottingsRes, albumsRes]) => {
        if (!live) return;
        setSpottings(spottingsRes.data);
        setAlbums(albumsRes.data);
      })
      .catch(err => console.error('Failed to fetch spottings', err))
      .finally(() => live && setLoading(false));
    return () => { live = false; };
  }, [version]);

  const albumName = (id) => albums.find(a => a.id === id)?.name;
  const tickedSpottings = spottings.filter(s => ticked.has(s.id));

  const toggle = (id) => setTicked(prev => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  const addToAlbum = async () => {
    try {
      await api.post(`/admin/albums/${targetAlbum}/spottings`, { spottingIds: [...ticked] });
      endAlbumMode(`Added ${ticked.size} to "${albumName(targetAlbum)}"`);
      fetchAll();
    } catch (err) {
      setMessage(err.response?.data?.message || 'Failed to add to the album');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this spotting?')) return;
    try {
      await api.delete(`/admin/spotting/${id}`);
      setSpottings(spottings.filter(s => s.id !== id));
    } catch (err) {
      console.error('Failed to delete', err);
    }
  };

  const handleSort = (field) => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const getValue = (spotting, field) => {
    switch (field) {
      case 'spotDate': return spotting.spotDate || '';
      case 'registration': return spotting.registration || '';
      case 'airline': return spotting.airline?.airlineName || '';
      default: return '';
    }
  };

  const sorted = [...spottings].sort((a, b) => {
    const valA = getValue(a, sortField);
    const valB = getValue(b, sortField);
    const cmp = valA.localeCompare(valB);
    return sortDir === 'asc' ? cmp : -cmp;
  });

  const sortProps = { sortField, sortDir, onSort: handleSort };

  if (loading) return <p style={{ color: '#888', fontSize: '15px' }}>Loading...</p>;

  return (
    <div style={{ width: '100%' }}>
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '24px',
      }}>
        <h2 style={{ fontSize: '20px', fontWeight: 700, margin: 0, letterSpacing: '-0.3px' }}>
          Spotting Dashboard
        </h2>
        {!albumMode && spottings.length > 0 && (
          <div style={{ display: 'flex', gap: '10px' }}>
            <button onClick={() => startAlbumMode('new')} style={headerButton(true)}>Make album</button>
            {albums.length > 0 && <button onClick={() => startAlbumMode('add')} style={headerButton(false)}>Add to album</button>}
          </div>
        )}
      </div>

      {/* album mode: the tick boxes show, and this bar says what to do next */}
      {(albumMode || message) && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap', marginBottom: '16px',
          padding: '10px 16px', background: '#1a1a2e', color: '#fff', borderRadius: '8px', fontSize: '14px',
        }}>
          {albumMode ? (
            <>
              <span>
                {albumMode === 'new' ? 'Tick the photos for the new album' : 'Tick the photos to add'}
                {' · '}<b>{ticked.size} ticked</b>
              </span>
              {albumMode === 'add' && (
                <select value={targetAlbum} onChange={(e) => setTargetAlbum(e.target.value)} style={{ ...barButton, paddingRight: '8px' }}>
                  <option value="">Choose an album...</option>
                  {albums.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
                </select>
              )}
              <span style={{ flex: 1 }} />
              <button onClick={() => endAlbumMode()} style={{ ...barButton, background: 'transparent', color: '#ccc' }}>Cancel</button>
              {albumMode === 'new' ? (
                <button onClick={() => setMakingAlbum(true)} disabled={!ticked.size}
                  style={{ ...barButton, opacity: ticked.size ? 1 : 0.4, cursor: ticked.size ? 'pointer' : 'default' }}>Next →</button>
              ) : (
                <button onClick={addToAlbum} disabled={!ticked.size || !targetAlbum}
                  style={{ ...barButton, opacity: ticked.size && targetAlbum ? 1 : 0.4, cursor: ticked.size && targetAlbum ? 'pointer' : 'default' }}>Add</button>
              )}
            </>
          ) : (
            <>
              <span>{message}</span>
              <span style={{ flex: 1 }} />
              <button onClick={() => setMessage('')} style={{ ...barButton, background: 'transparent', color: '#ccc' }}>OK</button>
            </>
          )}
        </div>
      )}

      {makingAlbum && (
        <AlbumDialog photos={tickedSpottings} spottingIds={[...ticked]}
          onClose={() => setMakingAlbum(false)}
          onSaved={(album) => {
            setMakingAlbum(false);
            endAlbumMode(`Album "${album.name}" made with ${album.spottings.length} spottings`);
            fetchAll();
          }} />
      )}

      {spottings.length === 0 ? (
        <div style={{
          textAlign: 'center',
          padding: '60px 20px',
          color: '#888',
          background: '#fff',
          borderRadius: '8px',
          border: '1px solid #eee',
        }}>
          <p style={{ fontSize: '16px', marginBottom: '8px' }}>No spottings yet</p>
          <p style={{ fontSize: '14px' }}>Upload your first plane photo to get started.</p>
        </div>
      ) : (
        <div style={{
          background: '#fff',
          borderRadius: '8px',
          border: '1px solid #eee',
          overflow: 'hidden',
        }}>
          {/* Date header */}
          <div style={{
            padding: '12px 20px',
            background: '#fafafa',
            borderBottom: '1px solid #eee',
            fontSize: '14px',
            fontWeight: 600,
            color: '#333',
          }}>
            {new Date().toLocaleDateString('en-AU', { weekday: 'long', month: 'short', day: 'numeric' })}
            <span style={{ color: '#888', fontWeight: 400, marginLeft: '12px' }}>
              {spottings.length} spotting{spottings.length !== 1 ? 's' : ''}
            </span>
          </div>

          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #eee' }}>
                {albumMode && (
                  <th style={{ ...thStyle, width: '1%', paddingRight: 0 }}>
                    <input type="checkbox" aria-label="Tick all"
                      checked={ticked.size > 0 && ticked.size === spottings.length}
                      ref={(el) => { if (el) el.indeterminate = ticked.size > 0 && ticked.size < spottings.length; }}
                      onChange={() => setTicked(ticked.size === spottings.length ? new Set() : new Set(spottings.map(s => s.id)))} />
                  </th>
                )}
                <SortHeader field="spotDate" label="Date" {...sortProps} />
                <SortHeader field="registration" label="Registration" {...sortProps} />
                <th style={thStyle}>Flight</th>
                <th style={thStyle}>From</th>
                <th style={thStyle}>To</th>
                <SortHeader field="airline" label="Airline" {...sortProps} />
                <th style={thStyle}>Aircraft</th>
                <th style={thStyle}>Location</th>
                <th style={thStyle}>Album</th>
                <th style={thStyle}>Status</th>
                <th style={thStyle}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map(s => (
                <tr
                  key={s.id}
                  // in album mode a click anywhere on the row ticks it
                  onClick={albumMode ? () => toggle(s.id) : undefined}
                  style={{
                    borderBottom: '1px solid #f0f0f0',
                    transition: 'background 0.1s',
                    cursor: albumMode ? 'pointer' : undefined,
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = '#fafafa'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'transparent'}
                >
                  {albumMode && (
                    <td style={{ ...tdStyle, paddingRight: 0 }}>
                      <input type="checkbox" aria-label={`Tick ${s.registration}`} checked={ticked.has(s.id)}
                        onChange={() => toggle(s.id)} onClick={(e) => e.stopPropagation()} />
                    </td>
                  )}
                  <td style={{ ...tdStyle, fontVariantNumeric: 'tabular-nums', color: '#666' }}>
                    {s.spotDate || '—'}
                  </td>
                  <td style={{ ...tdStyle, fontWeight: 600, color: '#2a6cb6' }}>
                    {s.registration || '—'}
                  </td>
                  <td style={{ ...tdStyle, fontWeight: 600, color: '#2a6cb6' }}>
                    {s.flight?.flightNumber || '—'}
                  </td>
                  <td style={tdStyle}>
                    {s.flight?.departureAirport || '—'}
                  </td>
                  <td style={tdStyle}>
                    {s.flight?.arrivalAirport || '—'}
                  </td>
                  <td style={{ ...tdStyle, fontWeight: 500 }}>
                    {s.airline?.airlineName || '—'}
                  </td>
                  <td style={tdStyle}>
                    {s.aircraft?.typeName || '—'}
                    {s.registration && (
                      <span style={{ color: '#2a6cb6', fontSize: '12px', marginLeft: '4px' }}>
                        ({s.registration})
                      </span>
                    )}
                  </td>
                  <td style={tdStyle}>
                    {s.spotLocation?.airportName || '—'}
                    {s.spotLocation?.iataCode && (
                      <span style={{ color: '#2a6cb6', fontSize: '12px', marginLeft: '4px' }}>
                        ({s.spotLocation.iataCode})
                      </span>
                    )}
                  </td>
                  <td style={{ ...tdStyle, color: s.albumId ? '#333' : '#ccc' }}>
                    {albumName(s.albumId) || '—'}
                  </td>
                  <td style={tdStyle}>
                    <span style={{
                      display: 'inline-block',
                      padding: '2px 8px',
                      borderRadius: '4px',
                      fontSize: '12px',
                      fontWeight: 500,
                      background: '#e8f5e9',
                      color: '#2e7d32',
                    }}>
                      {s.likes ?? 0} ♥
                    </span>
                  </td>
                  <td style={tdStyle}>
                    <div style={{ display: 'flex', gap: '10px' }}>
                      <Link
                        to={`/admin/edit/${s.id}`}
                        style={{ color: '#2a6cb6', fontSize: '13px', textDecoration: 'none', fontWeight: 500 }}
                      >Edit</Link>
                      <button
                        onClick={() => handleDelete(s.id)}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#cc3333',
                          fontSize: '13px',
                          cursor: 'pointer',
                          padding: 0,
                          fontWeight: 500,
                        }}
                      >Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const thStyle = {
  textAlign: 'left',
  padding: '12px 20px',
  fontWeight: 600,
  fontSize: '12px',
  color: '#888',
  textTransform: 'uppercase',
  letterSpacing: '0.5px',
  background: '#fafafa',
};

function SortHeader({ field, label, sortField, sortDir, onSort }) {
  const isActive = sortField === field;
  return (
    <th
      onClick={() => onSort(field)}
      style={{
        ...thStyle,
        cursor: 'pointer',
        userSelect: 'none',
        color: isActive ? '#1a1a2e' : '#888',
      }}
    >
      {label}
      <span style={{ marginLeft: '4px', fontSize: '10px' }}>
        {isActive ? (sortDir === 'asc' ? '▲' : '▼') : '⇅'}
      </span>
    </th>
  );
}

const headerButton = (primary) => ({
  padding: '8px 16px', borderRadius: '6px', fontSize: '14px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
  border: primary ? 'none' : '1px solid #ddd', background: primary ? '#1a1a2e' : '#fff', color: primary ? '#fff' : '#333',
});

const barButton = {
  padding: '6px 12px', borderRadius: '6px', border: 'none', background: '#fff', color: '#1a1a2e',
  fontSize: '13px', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
};

const tdStyle = {
  padding: '12px 20px',
  color: '#333',
};