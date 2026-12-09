import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { TrainIllustration } from './TrainIllustration';

interface LeftSidebarProps {
  locationLabel?: string;
  coordinates?: string;
}

export function LeftSidebar({
  locationLabel = 'Tasmania, Australia',
  coordinates = '42.1489° S · 148.2731° E',
}: LeftSidebarProps) {
  return (
    <aside
      aria-label="The Roam Report editorial masthead"
      className="bg-[#C6DDF5] text-[#3B72CB] flex flex-col justify-between px-6 py-10 lg:px-10 lg:py-12 lg:sticky lg:top-0 lg:h-screen select-none"
    >
      {/* Top spacer on desktop to balance composition */}
      <div className="hidden lg:flex items-center justify-between text-xs font-medium tracking-wider uppercase text-[#3B72CB]/75">
        <span>Field Journal</span>
        <span>Est. 2025</span>
      </div>

      {/* Center Masthead matching the template */}
      <div className="flex flex-col items-center text-center my-6 lg:my-0">
        <Link to="/" className="group focus:outline-none">
          <h1 className="font-display text-[44px] sm:text-[54px] lg:text-[56px] xl:text-[62px] leading-[0.94] tracking-tight text-[#3B72CB] group-hover:text-[#2B59A6] transition-colors">
            The Roam
            <br />
            Report
          </h1>
        </Link>

        <div className="my-5 sm:my-6">
          <TrainIllustration className="w-32 h-28 sm:w-36 sm:h-32" />
        </div>

        <p className="max-w-[270px] text-[15px] sm:text-[16px] leading-snug font-medium text-[#3B72CB]">
          Stories and photos of long walks, wrong turns, and everyday discoveries
        </p>
      </div>

      {/* Bottom Coordinates Ticker */}
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[12px] sm:text-[13px] font-medium text-[#3B72CB]/90 pt-4 border-t border-[#3B72CB]/15">
        <span>{locationLabel}</span>
        <Compass className="w-3.5 h-3.5 shrink-0 opacity-80" aria-hidden="true" />
        <span className="tabular-nums">{coordinates}</span>
      </div>
    </aside>
  );
}
