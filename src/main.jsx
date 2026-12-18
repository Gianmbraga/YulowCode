import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/rocknroll-one/latin.css';
import '@fontsource/m-plus-rounded-1c/latin-500.css';
import '@fontsource/m-plus-rounded-1c/latin-700.css';
import './globals/styles/theme.css';
import './globals/styles/sintaxe.css';
import Chat from './screens/Chat';

createRoot(document.getElementById('root')).render(<StrictMode><Chat /></StrictMode>);
