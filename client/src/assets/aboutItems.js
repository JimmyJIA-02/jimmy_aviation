// Everything on the About page's tail fin. To add something, add an entry here:
//
// - The order is the position: earlier entries sit nearer the avatar and are bigger, later ones further
//   out and smaller. Each takes the next free spot (the grey dots on the fin).
// - The icon is either `icon`, an image in client/public (e.g. '/about/react.png'), or `mark` (a few
//   letters or an emoji) on a `bg` colour circle; `dark: true` when `bg` is dark, for white lettering.
// - `kicker`, `title` and `text` show under the fin while the icon is hovered; `text` is a paragraph,
//   or a list of them.
// - `href` (optional): clicking the icon opens it in a new tab.
// - `links` (optional): small icons under the text, e.g. the socials under the avatar's text.
//
// The first entry is the avatar in the middle of the fin.

export const ABOUT_ITEMS = [
    {
        key: 'me', icon: '/aboutme.PNG', photo: true, label: 'Jimmy',
        kicker: 'Created By', title: 'Jimmy, Jianing, Jia',
        text: [
            'Software Engineer, Photographer',
            '"I love doing useless things", says Jimmy.',
        ],
        // shown as icons under the text
        links: [
            { label: 'Instagram', icon: '/instagram.png', href: 'https://www.instagram.com/jimmyjia02/' },
            { label: 'LinkedIn', icon: '/linkedin.png', href: 'https://www.linkedin.com/in/jianing-jia' },
            { label: 'JetPhotos', icon: '/jp.png', href: 'https://www.jetphotos.com/photographer/537489' },
        ],
    },
    {
        key: 'adb', icon: '/adb.png', photo: true, label: 'ADB',
        kicker: 'Data Source', title: 'AeroDataBox',
        text: 'ADB is an aviation platform that provided flight data.',
    },
    {
        key: 'fr24', icon: '/fr24.png', photo: true, label: 'Flightradar24',
        kicker: 'Inspiration', title: 'Flightradar24',
        text: 'FR24 is a real-time flight-tracking service that has inspired my designs',
    },
    {
        key: 'jp', icon: '/jp.png',photo: true, label: 'JetPhotos',
        kicker: 'Inspiration', title: 'JetPhotos',
        text: 'JetPhotos is known as a professional aviation photographer platform, and its strict screnning rules have greately encouraged me cause otherwise I would have solely enjoyed uploading photos there.',
    },
    {
        key: 'aws', icon: '/aws.png', label: 'AWS',
        kicker: 'Cloud Service', title: 'AWS',
        text: '',
    },
    {
        key: 'react', icon: '/react.png', label: 'React',
        kicker: 'Frontend', title: 'React',
        text: '',
    },
    {
        key: 'vite', icon: '/vite.png', label: 'Vite',
        kicker: 'Built With', title: 'Vite',
        text: '',
    },
    {
        key: 'java', icon: '/java.png', photo: true, label: 'Java',
        kicker: 'Backend', title: 'Java 21',
        text: '',
    },
    {
        key: 'spring', icon: '/spring.png', photo: true, label: 'Spring',
        kicker: 'Backend', title: 'SpringBoot',
        text: '',
    },
    {
        key: 'postgres', icon: '/postgre.png', photo: true, label: 'Postgres',
        kicker: 'Data Storage', title: 'PostgreSQL',
        text: '',
    },
    {
        key: 'leaflet', icon: '/leaflet.png', label: 'Leaflet',
        kicker: 'Designed With', title: 'Leaflet',
        text: '',
    },
    {
        key: 'shadcn', icon: '/shadcn.png', photo: true, label: 'React',
        kicker: 'Desiged With', title: 'shadcn.io',
        text: '',
    },
    {
        key: 'wikidata', icon: '/wikidata.png', photo: true, label: 'Wikidata',
        kicker: 'Desiged With', title: 'Wikidata',
        text: '',
    },
    {
        key: 'openstreetmap', icon: '/openstreetmap.png', photo: true, label: 'Openstreetmap',
        kicker: 'Desiged With', title: 'Open Street Map',
        text: '',
    },
    {
        key: 'airline-logos', icon: '/github.png', photo: true, label: 'AirlineLogo',
        kicker: 'Desiged With', title: 'Jxck-S/airline-logos',
        text: '',
    },
    {
        key: 'claude', icon: '/claude.png', photo: true, label: 'Claude',
        kicker: 'Delivered With', title: 'Claude Code',
        text: '',
    },
    {
        key: 'canon', icon: '/canon.png', photo: true, label: 'Canon',
        kicker: 'Geared By', title: 'Canon Australia',
        text: '',
    },
];
