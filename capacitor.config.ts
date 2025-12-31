import type { CapacitorConfig } from '@capacitor/cli';
import { networkInterfaces } from 'os';

// Get local IP for dev server
function getLocalIP(): string {
  const nets = networkInterfaces();
  for (const name of Object.keys(nets)) {
    for (const net of nets[name] || []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return 'localhost';
}

const isDevMode = process.env.CAPACITOR_DEV === 'true';
const devPort = process.env.DEV_PORT || '5173';

const config: CapacitorConfig = {
  appId: 'com.junctionstation.rollo',
  appName: 'Rollo',
  webDir: 'build',
  ...(isDevMode && {
    server: {
      url: `http://${getLocalIP()}:${devPort}`,
      cleartext: true
    }
  })
};

export default config;
