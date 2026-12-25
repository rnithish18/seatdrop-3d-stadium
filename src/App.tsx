import { IntroOverlay } from './components/IntroOverlay';
import { LoadingScreen } from './components/LoadingScreen';
import { MiniMap } from './components/MiniMap';
import { PovControls } from './components/PovControls';
import { SelectionHud } from './components/SelectionHud';
import { TopBar } from './components/TopBar';
import { useKeyboardNav } from './hooks/useKeyboardNav';
import { StadiumScene } from './three/StadiumScene';

export default function App() {
  useKeyboardNav();

  return (
    <main className="relative w-full h-full overflow-hidden bg-void">
      <StadiumScene />
      <TopBar />
      <SelectionHud />
      <PovControls />
      <MiniMap />
      <IntroOverlay />
      <LoadingScreen />
    </main>
  );
}
