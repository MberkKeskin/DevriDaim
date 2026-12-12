import { spawn } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';

const ignoredInterface = /vEthernet|virtual|vmware|hyper-v|wsl|docker|loopback|bluetooth|zerotier|tailscale/i;

const isPrivateIpv4 = (address) => {
  if (address.startsWith('10.') || address.startsWith('192.168.')) return true;
  const match = /^172\.(\d+)\./.exec(address);
  return match ? Number(match[1]) >= 16 && Number(match[1]) <= 31 : false;
};

const scoreCandidate = ({ name, address }) => {
  let score = 0;
  if (/wi-?fi|wireless|wlan/i.test(name)) score += 120;
  if (/ethernet/i.test(name)) score += 100;
  if (address.startsWith('192.168.')) score += 50;
  else if (address.startsWith('10.')) score += 40;
  else score += 30;
  return score;
};

const candidates = Object.entries(os.networkInterfaces())
  .flatMap(([name, addresses]) =>
    (addresses ?? []).map((entry) => ({ name, ...entry })),
  )
  .filter(
    (entry) =>
      entry.family === 'IPv4' &&
      !entry.internal &&
      !ignoredInterface.test(entry.name) &&
      isPrivateIpv4(entry.address),
  )
  .sort((left, right) => scoreCandidate(right) - scoreCandidate(left));

const hostname = process.env.DEVRI_HOST?.trim() || candidates[0]?.address;

if (!hostname) {
  console.error('Uygun LAN adresi bulunamadı. Wi-Fi/Ethernet bağlantısını kontrol et veya DEVRI_HOST değişkenini ayarla.');
  process.exit(1);
}

console.log(`Devridaim LAN adresi: ${hostname}`);
console.log('QR kodundaki adres 127.0.0.1 değil, bu LAN adresi olmalıdır.');

const expoCli = path.resolve(process.cwd(), 'node_modules', 'expo', 'bin', 'cli');
const child = spawn(process.execPath, [expoCli, 'start', '--lan', ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: {
    ...process.env,
    REACT_NATIVE_PACKAGER_HOSTNAME: hostname,
  },
});

child.on('error', (error) => {
  console.error('Expo başlatılamadı:', error.message);
  process.exit(1);
});

child.on('exit', (code) => process.exit(code ?? 1));
