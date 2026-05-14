import { BarChart3, CalendarRange, Download, LayoutDashboard, PiggyBank, Settings, TableProperties } from "lucide-react";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { NavLink, Route, Routes } from "react-router-dom";
import { api } from "./lib/api";
import type { MonthOption, SettingsPayload } from "./types";
import { DashboardPage } from "./pages/Dashboard";
import { PlannerPage } from "./pages/Planner";
import { ReportsPage } from "./pages/Reports";
import { SettingsPage } from "./pages/Settings";
import { InstallBanner, ShareAppButton } from "./components/InstallBanner";

type WorkspaceContextValue = {
  months: MonthOption[];
  currentMonthId: number | null;
  currentMonth: MonthOption | null;
  settings: SettingsPayload | null;
  loading: boolean;
  setCurrentMonthId: (id: number | null) => void;
  refreshWorkspace: () => Promise<void>;
};

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

export function useWorkspace() {
  const value = useContext(WorkspaceContext);
  if (!value) throw new Error("Workspace no disponible");
  return value;
}

export function App() {
  const [months, setMonths] = useState<MonthOption[]>([]);
  const [settings, setSettings] = useState<SettingsPayload | null>(null);
  const [currentMonthId, setCurrentMonthIdState] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function refreshWorkspace() {
    setLoading(true);
    setError(null);
    try {
      const [monthsData, settingsData] = await Promise.all([api.months(), api.settings()]);
      setMonths(monthsData);
      setSettings(settingsData);
      setCurrentMonthIdState((current) => {
        if (current && monthsData.some((month) => month.id === current)) return current;
        return monthsData.at(-1)?.id ?? null;
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "No se pudo cargar la app");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refreshWorkspace();
  }, []);

  const currentMonth = months.find((item) => item.id === currentMonthId) ?? null;
  const value = useMemo<WorkspaceContextValue>(() => ({
    months,
    currentMonthId,
    currentMonth,
    settings,
    loading,
    setCurrentMonthId: setCurrentMonthIdState,
    refreshWorkspace
  }), [months, currentMonthId, currentMonth, settings, loading]);

  return (
    <WorkspaceContext.Provider value={value}>
      <div className="app-shell">
        <aside className="sidebar">
          <div className="brand"><PiggyBank size={24} /><span>Planeador Financiero</span></div>
          <nav>
            <NavLink to="/" end><LayoutDashboard size={18} /><span>Dashboard</span></NavLink>
            <NavLink to="/planner"><TableProperties size={18} /><span>Planeador</span></NavLink>
            <NavLink to="/reports"><BarChart3 size={18} /><span>Reportes</span></NavLink>
            <NavLink to="/settings"><Settings size={18} /><span>Configuración</span></NavLink>
          </nav>
        </aside>
        <main className="main">
          <header className="topbar">
            <div>
              <p className="eyebrow">Finanzas personales en COP</p>
              <h1>Mis finanzas</h1>
            </div>
            <div className="toolbar">
              <label className="month-picker">
                <CalendarRange size={16} />
                <select value={currentMonthId ?? ""} onChange={(event) => setCurrentMonthIdState(Number(event.target.value))}>
                  {months.map((month) => (
                    <option key={month.id} value={month.id}>
                      {month.year} - {month.name} ({month.periodStartDate} a {month.periodEndDate})
                    </option>
                  ))}
                </select>
              </label>
              <ShareAppButton compact />
              {currentMonthId && (
                <>
                  <a className="icon-text" href={api.exportMonthXlsxUrl(currentMonthId)}><Download size={16} /> Excel</a>
                  <a className="icon-text" href={api.exportMonthCsvUrl(currentMonthId)}><Download size={16} /> CSV</a>
                </>
              )}
            </div>
          </header>

          {loading ? (
            <div className="panel muted">Cargando estructura financiera...</div>
          ) : error ? (
            <div className="panel muted">
              <strong>No pude cargar la aplicacion.</strong>
              <p>{error}</p>
              <button className="primary" onClick={() => void refreshWorkspace()}>Reintentar</button>
            </div>
          ) : (
            <>
              <InstallBanner />
              <Routes>
                <Route path="/" element={<DashboardPage />} />
                <Route path="/planner" element={<PlannerPage />} />
                <Route path="/reports" element={<ReportsPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Routes>
            </>
          )}
        </main>
      </div>
    </WorkspaceContext.Provider>
  );
}
