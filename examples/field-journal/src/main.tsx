import { createRoot } from 'react-dom/client';
import { Journal } from './Journal';
import { copy } from './copy';
import './app.css';

const params = new URLSearchParams(location.search);
const lang = params.get('locale');
const locale = lang === 'tr' || lang === 'ar' ? lang : 'en';
const html = document.documentElement;
html.lang = locale;
html.dir = locale === 'ar' ? 'rtl' : 'ltr';
html.classList.toggle('dark', params.get('theme') === 'dark');
document.title = copy[locale].name;
const root = document.getElementById('root');
if (!root) throw new Error('Missing journal root');
createRoot(root).render(<main><Journal locale={locale} /></main>);
