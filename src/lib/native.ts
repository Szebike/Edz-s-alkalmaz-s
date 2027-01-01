import { App } from '@capacitor/app';
import { Capacitor, registerPlugin, SystemBars, SystemBarsStyle } from '@capacitor/core';

/** Igaz, ha az APK-ból telepített Android-alkalmazás fut, nem a böngészős változat. */
export const isNative = Capacitor.isNativePlatform();

const KeepAwake = registerPlugin<{ set(o: { on: boolean }): Promise<void> }>('KeepAwake');
export const keepAwake = (on: boolean) => void KeepAwake.set({ on }).catch(() => {});

export const setBars = (dark: boolean) => { if (isNative) void SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light }).catch(() => {}); };

/** Vissza gomb: előbb a nyitott ablakot zárja, aztán visszalép, a főoldalról pedig háttérbe teszi az alkalmazást. */
export function initBackButton() {
  if (!isNative) return;
  void App.addListener('backButton', ({ canGoBack }) => {
    const open = [...document.querySelectorAll('dialog[open]')].pop();
    if (open) open.dispatchEvent(new Event('cancel', { cancelable: true }));
    else if (canGoBack && !['', '#/'].includes(location.hash)) history.back();
    else void App.minimizeApp();
  });
}

/** A WebView nem tud fájlt letölteni, ezért a mentés a rendszer megosztó ablakába kerül. */
export async function shareFile(name: string, text: string) {
  const [{ Directory, Encoding, Filesystem }, { Share }] = await Promise.all([import('@capacitor/filesystem'), import('@capacitor/share')]);
  const { uri } = await Filesystem.writeFile({ path: name, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
  await Share.share({ title: name, files: [uri], dialogTitle: 'Mentés helye' });
}
