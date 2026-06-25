import { useState } from 'react';
import './App.css';
import { Brand } from './components/Brand';
import { Tabs, type ViewKey } from './components/Tabs';
import { useActiveTab } from './hooks/useActiveTab';
import { useAllNotes } from './hooks/useAllNotes';
import { useCurrentNote } from './hooks/useCurrentNote';
import { AllNotesView } from './views/AllNotesView';
import { CurrentPageView } from './views/CurrentPageView';

export default function App() {
  const [view, setView] = useState<ViewKey>('current');
  const activeTab = useActiveTab();
  const note = useCurrentNote(activeTab.canonical?.url ?? null);
  const allNotes = useAllNotes(view === 'all');

  return (
    <div className="app">
      <header className="header">
        <Brand />
        <Tabs value={view} onChange={setView} />
      </header>

      {view === 'current' ? (
        <CurrentPageView
          canonical={activeTab.canonical}
          rawUrl={activeTab.rawUrl}
          tabId={activeTab.tabId}
          note={note}
        />
      ) : (
        <AllNotesView notes={allNotes} />
      )}
    </div>
  );
}
