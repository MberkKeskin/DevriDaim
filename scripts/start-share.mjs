import { spawn } from 'node:child_process';
import path from 'node:path';

const expoCli = path.resolve(process.cwd(), 'node_modules', 'expo', 'bin', 'cli');
const maximumAttempts = 3;

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

const runTunnel = (attempt) =>
  new Promise((resolve) => {
    console.log(`Expo tüneli başlatılıyor (${attempt}/${maximumAttempts})...`);
    const child = spawn(process.execPath, [expoCli, 'start', '--tunnel'], {
      stdio: 'inherit',
      env: process.env,
    });

    child.on('error', (error) => resolve({ code: 1, signal: null, error }));
    child.on('exit', (code, signal) => resolve({ code, signal, error: null }));
  });

for (let attempt = 1; attempt <= maximumAttempts; attempt += 1) {
  const result = await runTunnel(attempt);

  if (result.signal || result.code === 0) process.exit(0);

  if (result.error) console.error('Tünel işlemi başlatılamadı:', result.error.message);

  if (attempt < maximumAttempts) {
    console.log('Ngrok bağlantısı zaman aşımına uğradı. 3 saniye sonra yeniden deneniyor...');
    await wait(3000);
  } else {
    console.error('Ngrok üç denemede de bağlantı kuramadı. VPN/antivirüsü kontrol et veya daha sonra yeniden dene.');
    process.exit(result.code ?? 1);
  }
}
