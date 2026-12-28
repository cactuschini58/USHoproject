import React, { useEffect, useMemo, useState } from 'react';
import {
  filterFreshActiveSessions,
  formatRelativeActivity,
  type ActiveSessionRecord,
} from '../../../../utils/i18n/locale/formats/collation/presence_rules';
import {
  logoutControlRoom,
  subscribeControlRoomMetrics,
  type SiteMetricSnapshot,
} from '../../../../utils/i18n/locale/formats/collation/telemetry_store';

interface GridCanvasProps {
  authToken: string;
  currentSessionId: string;
  onExit: () => void;
}

const SECTION_LABELS: Record<string, string> = {
  home: 'Inici',
  'new-arrivals': 'Roba nova',
  'tops-hoodies': 'Tops i dessuadores',
  'bottoms-denim': 'Pantalons i denim',
  outerwear: 'Jaquetes',
  footwear: 'Calçat',
  accessories: 'Accessoris',
  furniture: 'Mobles',
  dictionary: 'Índex A-Z',
  search: 'Cerca',
};

export default function GridCanvas({ authToken, currentSessionId, onExit }: GridCanvasProps) {
  const [metric, setMetric] = useState<SiteMetricSnapshot | null>(null);
  const [rawSessions, setRawSessions] = useState<ActiveSessionRecord[]>([]);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeControlRoomMetrics(authToken, {
      onMetric: (nextMetric) => {
        setMetric(nextMetric);
        setSyncError(null);
      },
      onSessions: (nextSessions) => {
        setRawSessions(nextSessions);
        setSyncError(null);
      },
      onError: (msg) => {
        setSyncError(msg);
      },
      onUnauthorized: () => {
        onExit();
      },
    });

    const clockId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 10_000);

    return () => {
      unsubscribe();
      window.clearInterval(clockId);
    };
  }, [authToken, onExit]);

  const handleExit = () => {
    void logoutControlRoom(authToken);
    onExit();
  };

  const activeSessions = useMemo(
    () => filterFreshActiveSessions(rawSessions, nowMs),
    [rawSessions, nowMs]
  );

  const desktopCount = activeSessions.filter((s) => s.deviceType === 'desktop').length;
  const mobileCount = activeSessions.filter((s) => s.deviceType === 'mobile').length;
  const isLoading = metric === null && syncError === null;

  return (
    <div className="min-h-screen w-full bg-white text-black font-[Arial,Helvetica,sans-serif]">
      <div className="max-w-[960px] mx-auto px-5 sm:px-8 py-8 sm:py-12">
        {/* Top bar */}
        <header className="flex items-center justify-between gap-4 pb-6 border-b border-neutral-200">
          <div>
            <h1 className="font-[Arial,Helvetica,sans-serif] text-2xl sm:text-[28px] font-bold tracking-tight text-black leading-tight">
              Sala de control
            </h1>
            <p className="mt-1 text-sm text-neutral-600">
              Activitat en temps real de la web
            </p>
          </div>

          <button
            type="button"
            onClick={handleExit}
            className="min-h-[42px] px-4 py-2 text-sm font-normal text-black bg-white hover:bg-neutral-100 border border-neutral-300 rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black"
          >
            Tancar i sortir
          </button>
        </header>

        {syncError && (
          <div
            role="alert"
            className="mt-6 p-4 border border-neutral-300 bg-white text-sm text-black rounded-md"
          >
            Error de connexió amb les dades en directe. Torna-ho a provar en uns segons.
          </div>
        )}

        {/* Primary counters */}
        <section
          aria-label="Resum de visites"
          className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4"
        >
          <div className="bg-white border border-neutral-200 rounded-md p-6">
            <p className="text-xs uppercase tracking-wider text-neutral-500">
              Actives ara
            </p>
            <p
              data-testid="control-active-count"
              className="mt-2 text-4xl font-bold tabular-nums text-black"
            >
              {isLoading ? '—' : activeSessions.length.toLocaleString('ca-ES')}
            </p>
            <p className="mt-2 text-xs text-neutral-500 tabular-nums">
              Ordinador: {desktopCount} · Mòbil: {mobileCount}
            </p>
          </div>

          <div className="bg-white border border-neutral-200 rounded-md p-6">
            <p className="text-xs uppercase tracking-wider text-neutral-500">
              Total persones que han entrat
            </p>
            <p
              data-testid="control-total-visits"
              className="mt-2 text-4xl font-bold tabular-nums text-black"
            >
              {isLoading ? '—' : (metric?.totalVisits ?? 0).toLocaleString('ca-ES')}
            </p>
            <p className="mt-2 text-xs text-neutral-500">
              Total d&apos;entrades registrades
            </p>
          </div>

          <div className="bg-white border border-neutral-200 rounded-md p-6">
            <p className="text-xs uppercase tracking-wider text-neutral-500">
              Visitants únics
            </p>
            <p
              data-testid="control-unique-visitors"
              className="mt-2 text-4xl font-bold tabular-nums text-black"
            >
              {isLoading ? '—' : (metric?.uniqueVisitors ?? 0).toLocaleString('ca-ES')}
            </p>
            <p className="mt-2 text-xs text-neutral-500">
              Dispositius diferents
            </p>
          </div>
        </section>

        {/* Active sessions table */}
        <section aria-label="Sessions actives" className="mt-10">
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-neutral-200">
            <h2 className="font-[Arial,Helvetica,sans-serif] text-base font-bold text-black">
              Persones actives ({activeSessions.length})
            </h2>
            <span className="text-xs text-neutral-500 tabular-nums whitespace-nowrap">
              Actualització automàtica
            </span>
          </div>

          {activeSessions.length === 0 ? (
            <p className="py-8 text-sm text-neutral-500">
              {isLoading ? 'Carregant dades...' : 'No hi ha sessions actives en aquest moment.'}
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-neutral-200 text-xs text-neutral-500">
                    <th className="py-3 pr-4 font-normal whitespace-nowrap">Sessió</th>
                    <th className="py-3 px-4 font-normal whitespace-nowrap">Secció</th>
                    <th className="py-3 px-4 font-normal whitespace-nowrap">Dispositiu</th>
                    <th className="py-3 pl-4 font-normal text-right whitespace-nowrap">Activitat</th>
                  </tr>
                </thead>
                <tbody>
                  {activeSessions.map((session) => {
                    const isSelf = session.sessionId === currentSessionId;
                    const sectionLabel =
                      SECTION_LABELS[session.currentSection] ?? session.currentSection;
                    return (
                      <tr
                        key={session.sessionId}
                        className="border-b border-neutral-100 text-black"
                      >
                        <td className="py-3 pr-4 tabular-nums whitespace-nowrap">
                          {session.sessionId.slice(0, 14)}
                          {isSelf ? ' (Tu)' : ''}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">{sectionLabel}</td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          {session.deviceType === 'mobile' ? 'Mòbil' : 'Ordinador'}
                        </td>
                        <td className="py-3 pl-4 text-right tabular-nums text-neutral-600 whitespace-nowrap">
                          {formatRelativeActivity(session.lastSeenAtMs, nowMs)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
