import { useEffect, useState } from 'react';
import { Home } from './schermate/Home';
import { avviaPwa, inModalitaApp } from './pwa';

export function App() {
  const [prontaOffline, setProntaOffline] = useState(false);
  useEffect(() => avviaPwa(() => setProntaOffline(true)), []);
  return <Home installata={inModalitaApp()} prontaOffline={prontaOffline} />;
}
