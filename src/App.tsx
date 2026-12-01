import { useEffect, useState } from 'react';
import { StoreProvider, useStore, type Route } from './state/store';
import { Intake } from './screens/Intake';
import { PlanView } from './screens/PlanView';
import { CarePage, Home, Resources, Settings } from './screens/Hub';
import { ScanFlow } from './screens/Scan';
import { Scenarios, Tests } from './screens/Scenarios';
import { TabIcon } from './components/Icons';
import logo from './assets/agewhale-logo.png';

const TABS: { name: 'home' | 'care' | 'resources'; label: string }[] = [
  { name: 'home', label: 'Home' },
  { name: 'care', label: 'Care Page' },
  { name: 'resources', label: 'Resources' },
];

/** Desktop: a 390×844 phone on a pastel stage, scaled down to fit short screens. */
function useDeviceScale() {
  useEffect(() => {
    const fit = () => {
      const s = Math.min(1, (window.innerHeight - 48) / 844);
      document.documentElement.style.setProperty('--device-scale', String(Math.max(0.6, s)));
    };
    fit();
    window.addEventListener('resize', fit);
    return () => window.removeEventListener('resize', fit);
  }, []);
}

function StatusBar() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(t);
  }, []);
  return (
    <div className="status-bar" aria-hidden="true">
      <span className="time">{now.getHours()}:{String(now.getMinutes()).padStart(2, '0')}</span>
      <span className="island" />
      <span className="sys">
        <svg width="18" height="12" viewBox="0 0 18 12"><rect x="0" y="8" width="3" height="4" rx="1" /><rect x="5" y="5.5" width="3" height="6.5" rx="1" /><rect x="10" y="3" width="3" height="9" rx="1" /><rect x="15" y="0" width="3" height="12" rx="1" /></svg>
        <svg width="16" height="12" viewBox="0 0 16 12"><path d="M8 11.5 5.6 9a3.4 3.4 0 0 1 4.8 0zM3.5 7a6.4 6.4 0 0 1 9 0l1.4-1.4a8.4 8.4 0 0 0-11.8 0zM.7 4.2a10.4 10.4 0 0 1 14.6 0L16.7 2.8a12.4 12.4 0 0 0-17.4 0z" /></svg>
        <svg width="26" height="12" viewBox="0 0 26 12"><rect x=".5" y=".5" width="22" height="11" rx="3.5" fill="none" stroke="currentColor" opacity=".4" /><rect x="2" y="2" width="16" height="8" rx="2" /><rect x="24" y="4" width="1.6" height="4" rx=".8" opacity=".4" /></svg>
      </span>
    </div>
  );
}

function SidePanel() {
  const { dispatch } = useStore();
  const nav = (r: Route) => dispatch({ type: 'navigate', route: r });
  return (
    <aside className="side" aria-label="About this prototype">
      <img src={logo} alt="Agewhale" className="side-logo" />
      <h1 className="side-title">Care Compass</h1>
      <p className="side-sub">Interactive prototype of the intake and care plan journey for the March 2027 dementia-focused pilot.</p>
      <p className="side-badge"><strong>Demonstration content</strong> · fictional, not clinically approved</p>
      <div className="side-actions">
        <button type="button" onClick={() => dispatch({ type: 'startIntake' })}>Start a care plan</button>
        <button type="button" onClick={() => nav({ name: 'scenarios' })}>Fictional cases &amp; three pathways</button>
        <button type="button" onClick={() => nav({ name: 'tests' })}>Run automated checks</button>
        <button type="button" onClick={() => nav({ name: 'settings' })}>Settings · text size · developer view</button>
      </div>
      <p className="side-note">No live AI, no network calls and no real data. Please don’t enter real personal or health information. Your answers stay in this browser tab.</p>
    </aside>
  );
}

function Shell() {
  const { state, dispatch } = useStore();
  useDeviceScale();
  const route = state.route;
  const nav = (r: Route) => dispatch({ type: 'navigate', route: r });
  const inIntake = route.name === 'intake' && state.draft;
  const isTab = ['home', 'care', 'resources'].includes(route.name);
  return (
    <div className="stage">
      <SidePanel />
      <div className="device-wrap">
        <div className="device">
          <StatusBar />
          <div className="app">
            <a href="#main-content" className="sr-only">Skip to content</a>
            <div className="demo-strip no-print">
              <span>Demonstration · fictional data</span>
              <span className="row" style={{ flex: 'none' }}>
                <button type="button" className="link" onClick={() => nav({ name: 'scenarios' })}>Cases</button>
                <button type="button" className="link" onClick={() => nav({ name: 'settings' })}>Settings</button>
              </span>
            </div>
            {!inIntake && !isTab && route.name !== 'plan' && (
              <header className="topbar plain">
                <button type="button" className="icon-btn glass" onClick={() => nav({ name: 'home' })} aria-label="Back to Home">‹</button>
              </header>
            )}
            {route.name === 'plan' && (
              <header className="topbar intake-bar">
                <button type="button" className="icon-btn glass" onClick={() => nav({ name: 'care' })} aria-label="Back to Care Page">‹</button>
                <div className="bar-title"><span className="eyebrow warn-text">Demonstration content</span><span>Care plan</span></div>
                <span style={{ width: 44 }} />
              </header>
            )}
            <div id="main-content">
              {inIntake ? <Intake /> :
                route.name === 'care' ? <CarePage /> :
                route.name === 'resources' ? <Resources /> :
                route.name === 'scan' ? <ScanFlow /> :
                route.name === 'plan' ? <PlanView recipientId={route.recipientId} seq={route.seq} /> :
                route.name === 'scenarios' ? <Scenarios /> :
                route.name === 'tests' ? <Tests /> :
                route.name === 'settings' ? <Settings /> :
                <Home />}
            </div>
            {!inIntake && (isTab || route.name === 'plan') && (
              <nav className="tabbar no-print" aria-label="Main">
                {TABS.map((t) => (
                  <button key={t.name} type="button" aria-current={route.name === t.name ? 'page' : undefined} onClick={() => nav({ name: t.name })}>
                    <TabIcon name={t.name} />
                    <span>{t.label}</span>
                  </button>
                ))}
              </nav>
            )}
            <div id="live-region" className="sr-only" aria-live="polite" />
          </div>
          <div className="home-indicator" aria-hidden="true" />
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return <StoreProvider><Shell /></StoreProvider>;
}
