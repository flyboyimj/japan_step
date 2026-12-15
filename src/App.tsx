import PopularStations from './pages/PopularStations';
import { HashRouter, MemoryRouter, Route, Routes } from 'react-router-dom';
import { SettingsProvider } from './lib/settings';
import Layout from './components/Layout';
import Home from './pages/Home';
import Navigate from './pages/Navigate';
import Journey from './pages/Journey';
import Assist from './pages/Assist';
import Translate from './pages/Translate';
import Nearby from './pages/Nearby';
import Airport from './pages/Airport';
import Hotels, { TakeMeHome } from './pages/Hotels';
import Money from './pages/Money';
import Concierge from './pages/Concierge';
import Trip from './pages/Trip';
import Etiquette from './pages/Etiquette';
import Emergency from './pages/Emergency';
import Settings from './pages/Settings';
import Trains from './pages/Trains';
import Offline from './pages/Offline';

// HashRouter keeps deep links working on any static host and in installed PWAs.
// The static preview build runs inside a sandboxed frame, so it keeps routes in memory.
const Router = import.meta.env.MODE === 'static' ? MemoryRouter : HashRouter;

export default function App() {
  return (
    <SettingsProvider>
      <Router>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="go" element={<Navigate />} />
            <Route path="journey" element={<Journey />} />
            <Route path="help" element={<Assist />} />
            <Route path="translate" element={<Translate />} />
            <Route path="nearby/:cat" element={<Nearby />} />
            <Route path="airport" element={<Airport />} />
            <Route path="airport/:code" element={<Airport />} />
            <Route path="hotels" element={<Hotels />} />
            <Route path="take-me-home" element={<TakeMeHome />} />
            <Route path="money" element={<Money />} />
            <Route path="concierge" element={<Concierge />} />
            <Route path="trip" element={<Trip />} />
            <Route path="etiquette" element={<Etiquette />} />
            <Route path="emergency" element={<Emergency />} />
            <Route path="settings" element={<Settings />} />
            <Route path="trains" element={<Trains />} />
            <Route path="stations" element={<PopularStations />} />
            <Route path="offline" element={<Offline />} />
            <Route path="*" element={<Home />} />
          </Route>
        </Routes>
      </Router>
    </SettingsProvider>
  );
}
