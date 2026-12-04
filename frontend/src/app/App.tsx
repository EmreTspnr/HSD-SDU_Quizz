import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { LandingPage } from './LandingPage';
import { QuizBuilderPage } from '@/features/quiz-builder/pages/QuizBuilderPage';
import { HostGamePage } from '@/features/host-game/pages/HostGamePage';
import { PlayerGamePage } from '@/features/player-game/pages/PlayerGamePage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/builder" element={<QuizBuilderPage />} />
        <Route path="/host" element={<HostGamePage />} />
        <Route path="/play" element={<PlayerGamePage />} />
      </Routes>
    </BrowserRouter>
  );
}
