// Aláírt APK készítése az apk mappába.
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const win = process.platform === 'win32';
const run = (cmd, cwd = '.') => { if (spawnSync(cmd, { cwd, shell: true, stdio: 'inherit', env }).status !== 0) process.exit(1); };
const sdk = process.env.ANDROID_HOME ?? (win ? join(process.env.LOCALAPPDATA, 'Android', 'Sdk') : join(homedir(), 'Android', 'Sdk'));
const env = { ...process.env, ANDROID_HOME: sdk };
if (!existsSync(sdk)) { console.error('Nem található az Android SDK, add meg az ANDROID_HOME változóban.'); process.exit(1); }
if (!existsSync('kulcs/alairas.properties')) { console.error('Hiányzik az aláírókulcs (kulcs/alairas.properties).'); process.exit(1); }

run('npm run build');
run('npx cap sync android');
run(`${win ? '.\\gradlew.bat' : './gradlew'} assembleRelease`, 'android');
const { version } = JSON.parse(readFileSync('package.json', 'utf8'));
mkdirSync('apk', { recursive: true });
copyFileSync('android/app/build/outputs/apk/release/app-release.apk', `apk/Edzo-${version}.apk`);
// Ez a példány kerül fel a weboldalra.
mkdirSync('letoltes', { recursive: true });
copyFileSync(`apk/Edzo-${version}.apk`, 'letoltes/Edzo.apk');
console.log(`Kész: ${resolve(`apk/Edzo-${version}.apk`)}`);
