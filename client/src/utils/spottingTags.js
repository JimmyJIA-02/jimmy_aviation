// Categories a spotting can be tagged with on the form. Keep the keys in step with the server's SpottingTags.java
export const SPOTTING_TAGS = [
    { key: 'special-scheme', label: 'Special scheme', icon: '🎨' },
    { key: 'cargo', label: 'Cargo', icon: '📦' },
    { key: 'helicopter', label: 'Helicopter', icon: '🚁' },
    { key: 'business-jet', label: 'Business jet', icon: '💼' },
];

// Not ticked on the form: a spotting has it when it's in an album. Picking it in the gallery's filter
// shows albums as whole cards
export const ALBUM_TAG = { key: 'album', label: 'Album', icon: '🎞️' };

export const tagInfo = (key) => (key === ALBUM_TAG.key ? ALBUM_TAG : SPOTTING_TAGS.find(t => t.key === key));
