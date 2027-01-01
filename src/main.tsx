import '@fontsource-variable/archivo/standard.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import { App } from './App';
import { initBackButton, isNative } from './lib/native';
import './styles.css';

// Az APK-ban minden fájl helyben van, ott nincs szükség service workerre.
if (isNative) initBackButton(); else registerSW({ immediate: true });
createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
