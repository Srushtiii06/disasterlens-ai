import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import {
  deleteHistoryItem,
  fetchAnalytics,
  fetchHealth,
  fetchHistory,
  predictSynthetic,
} from './api';
import { AnalysisDetailModal } from './components/AnalysisDetailModal';
import { Sidebar } from './components/Sidebar';
import { AboutPage } from './pages/AboutPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { AnalyzePage } from './pages/AnalyzePage';
import { DashboardPage } from './pages/DashboardPage';
import { HistoryPage } from './pages/HistoryPage';
import { LandingPage } from './pages/LandingPage';
import type { AnalysisRecord, AnalyticsPayload, NavPage } from './types';

export default function App() {
  const [page, setPage] = useState<NavPage>('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);

  const [apiOnline, setApiOnline] = useState<boolean | null>(null);
  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(null);
  const [historyRecords, setHistoryRecords] = useState<AnalysisRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedRecord, setSelectedRecord] = useState<AnalysisRecord | null>(null);
  const [runningDemo, setRunningDemo] = useState(false);

  const refreshAll = useCallback(async () => {
    setLoadError(null);
    try {
      const [health, analyticsData, historyData] = await Promise.all([
        fetchHealth(),
        fetchAnalytics(),
        fetchHistory(100),
      ]);
      setApiOnline(health.status === 'ok');
      setAnalytics(analyticsData);
      setHistoryRecords(historyData.items);
    } catch (err) {
      setApiOnline(false);
      setLoadError(
        err instanceof Error
          ? err.message
          : 'Could not reach the FastAPI backend on http://127.0.0.1:8001.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const handleAnalysisCreated = () => {
    refreshAll();
  };

  const handleDelete = async (id: number) => {
    try {
      await deleteHistoryItem(id);
      if (selectedRecord?.id === id) setSelectedRecord(null);
      await refreshAll();
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Failed to delete record.');
    }
  };

  const handleRunQuickDemo = async () => {
    setRunningDemo(true);
    setLoadError(null);
    try {
      // Uses exact major_damage class center from original notebook
      const res = await predictSynthetic({
        title: 'Sample Major Damage Demo Profile',
        location: 'Synthetic Benchmark Center',
        disaster_type: 'Earthquake',
        model_key: 'logistic_regression',
        pre_brightness: 55,
        post_brightness: 40,
        texture_change: 0.6,
        edge_density: 0.65,
        area_ratio: 0.75,
        notes: 'Triggered from Dashboard quick demo using original notebook major_damage class center.',
      });
      await refreshAll();
      setSelectedRecord(res.analysis);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Demo prediction failed.');
    } finally {
      setRunningDemo(false);
    }
  };

  const bestAccuracy = analytics?.ml.models[0]?.accuracy ?? 0.975;

  return (
    <div className="min-h-screen text-slate-100">
      <Sidebar
        currentPage={page}
        onNavigate={setPage}
        apiOnline={apiOnline}
        mobileOpen={mobileOpen}
        onOpenMobile={() => setMobileOpen(true)}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <main className="lg:pl-64 min-h-screen">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {loadError && (
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-500/35 bg-red-500/10 px-4 py-3 text-sm text-red-200">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                <span>{loadError}</span>
              </div>
              <button
                type="button"
                onClick={refreshAll}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/40 bg-red-500/15 px-3 py-1 text-xs font-medium text-red-100 hover:bg-red-500/25"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Retry
              </button>
            </div>
          )}

          {page === 'landing' && (
            <LandingPage
              onNavigate={setPage}
              totalAnalyses={analytics?.history.total_analyses ?? 0}
              bestAccuracy={bestAccuracy}
            />
          )}

          {page === 'dashboard' && (
            <DashboardPage
              analytics={analytics}
              loading={loading}
              onNavigate={setPage}
              onSelectRecord={setSelectedRecord}
              onRunQuickDemo={handleRunQuickDemo}
              runningDemo={runningDemo}
            />
          )}

          {page === 'analyze' && (
            <AnalyzePage
              modelsMetadata={analytics?.ml ?? null}
              onAnalysisCreated={handleAnalysisCreated}
            />
          )}

          {page === 'analytics' && <AnalyticsPage metadata={analytics?.ml ?? null} />}

          {page === 'history' && (
            <HistoryPage
              records={historyRecords}
              onSelect={setSelectedRecord}
              onDelete={handleDelete}
              onNavigate={setPage}
            />
          )}

          {page === 'about' && <AboutPage />}
        </div>
      </main>

      {selectedRecord && (
        <AnalysisDetailModal
          record={selectedRecord}
          onClose={() => setSelectedRecord(null)}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}
