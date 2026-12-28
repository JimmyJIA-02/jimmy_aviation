import { useEffect, useState } from 'react';
import api from '../api/axios';

const photoSrc = (url) => (!url ? null : url.startsWith('/api') ? url : `/api/photo/${url}`);

// Name, description and cover of a new or existing album. The cover is one of `photos` (the album's
// spottings), a separately uploaded image, or left on Automatic (the album's newest photo).
// `spottingIds` (new album only) are the ticked spottings that go into it.
export default function AlbumDialog({ album, photos, spottingIds, onClose, onSaved }) {
  const [name, setName] = useState(album?.name || '');
  const [description, setDescription] = useState(album?.description || '');
  const [cover, setCover] = useState(album?.coverUrl || ''); // a photo key, '' = automatic
  const [upload, setUpload] = useState(null); // { file, preview }, sent on save
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => () => { if (upload) URL.revokeObjectURL(upload.preview); }, [upload]);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape' && !saving) onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, saving]);

  const pickFile = (file) => {
    if (!file?.type.startsWith('image/')) return;
    setUpload({ file, preview: URL.createObjectURL(file) });
  };

  // the cover isn't one of the album's photos: it was uploaded for it earlier
  const uploadedBefore = cover && !photos.some(p => p.photoUrl === cover);

  const save = async () => {
    if (!name.trim()) { setError('Please give the album a name'); return; }
    setSaving(true);
    setError('');
    try {
      let coverUrl = cover;
      if (upload) {
        const formData = new FormData();
        formData.append('file', upload.file);
        coverUrl = (await api.post('/admin/photo/upload', formData)).data.url;
      }
      const body = { name, description, coverUrl };
      const saved = album
        ? (await api.patch(`/admin/albums/${album.id}`, body)).data
        : (await api.post('/admin/albums', { ...body, spottingIds })).data;
      onSaved(saved);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save the album');
      setSaving(false);
    }
  };

  const choice = (selected) => ({
    position: 'relative', aspectRatio: '16 / 10', borderRadius: '6px', overflow: 'hidden', cursor: 'pointer',
    padding: 0, background: '#f0f0f0', border: 'none',
    outline: selected ? '3px solid #1a1a2e' : '1px solid #e5e5e5', outlineOffset: selected ? '1px' : '-1px',
  });
  const img = { width: '100%', height: '100%', objectFit: 'cover', display: 'block' };
  const caption = {
    position: 'absolute', left: 0, right: 0, bottom: 0, padding: '3px 6px', fontSize: '11px',
    background: 'rgba(0,0,0,0.55)', color: '#fff', textAlign: 'left',
  };

  return (
    <div onClick={() => !saving && onClose()} style={{
      position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.35)', zIndex: 100,
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px',
    }}>
      <div role="dialog" aria-modal="true" aria-label={album ? 'Edit album' : 'New album'}
        onClick={(e) => e.stopPropagation()} style={{
          background: '#fff', borderRadius: '10px', width: '100%', maxWidth: '560px', maxHeight: '90vh',
          overflowY: 'auto', padding: '24px', fontFamily: "'DM Sans', sans-serif", boxSizing: 'border-box',
        }}>
        <h3 style={{ margin: '0 0 4px', fontSize: '18px' }}>{album ? 'Edit album' : 'New album'}</h3>
        {!album && (
          <p style={{ margin: '0 0 16px', color: '#888', fontSize: '13px' }}>
            {spottingIds.length} spotting{spottingIds.length !== 1 ? 's' : ''} go into it
            {photos.some(p => p.albumId) && ' (ones already in another album move over)'}
          </p>
        )}

        <label style={labelStyle}>Name</label>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={120} autoFocus
          placeholder="e.g. Avalon Airshow 2027" style={inputStyle} />

        <label style={labelStyle}>Description <span style={{ color: '#aaa', fontWeight: 400 }}>(optional)</span></label>
        <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3}
          style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }} />

        <label style={labelStyle}>Cover</label>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(110px, 1fr))', gap: '8px' }}>
          <button type="button" onClick={() => { setCover(''); setUpload(null); }}
            style={{ ...choice(!cover && !upload), display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '12px', color: '#666', textAlign: 'center', fontFamily: 'inherit' }}>
            Automatic<br />(newest photo)
          </button>
          {photos.map(p => (
            <button type="button" key={p.id} onClick={() => { setCover(p.photoUrl); setUpload(null); }}
              style={choice(!upload && cover === p.photoUrl)} title={p.registration}>
              {photoSrc(p.photoUrl) && <img src={photoSrc(p.photoUrl)} alt="" style={img} />}
              <span style={caption}>{p.registration}</span>
            </button>
          ))}
          {uploadedBefore && !upload && (
            <button type="button" onClick={() => setCover(cover)} style={choice(true)}>
              <img src={photoSrc(cover)} alt="" style={img} />
              <span style={caption}>Uploaded cover</span>
            </button>
          )}
          {upload && (
            <button type="button" style={choice(true)}>
              <img src={upload.preview} alt="" style={img} />
              <span style={caption}>New upload</span>
            </button>
          )}
          <label style={{ ...choice(false), display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '12px', color: '#666', border: '1px dashed #ccc', outline: 'none' }}>
            + Upload a cover
            <input type="file" accept="image/*" style={{ display: 'none' }}
              onChange={(e) => { pickFile(e.target.files[0]); e.target.value = ''; }} />
          </label>
        </div>

        {error && <p style={{ color: '#cc3333', fontSize: '13px', margin: '14px 0 0' }}>{error}</p>}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
          <button type="button" onClick={onClose} disabled={saving} style={secondaryButton}>Cancel</button>
          <button type="button" onClick={save} disabled={saving} style={primaryButton}>
            {saving ? 'Saving...' : album ? 'Save' : 'Create album'}
          </button>
        </div>
      </div>
    </div>
  );
}

const labelStyle = { display: 'block', fontSize: '13px', fontWeight: 600, color: '#333', margin: '14px 0 6px' };
const inputStyle = {
  width: '100%', boxSizing: 'border-box', padding: '9px 12px', fontSize: '14px',
  border: '1px solid #ddd', borderRadius: '6px', outline: 'none',
};
const primaryButton = {
  padding: '9px 18px', borderRadius: '6px', border: 'none', background: '#1a1a2e', color: '#fff',
  fontSize: '14px', fontWeight: 600, cursor: 'pointer',
};
const secondaryButton = {
  padding: '9px 18px', borderRadius: '6px', border: '1px solid #ddd', background: '#fff', color: '#333',
  fontSize: '14px', fontWeight: 500, cursor: 'pointer',
};
