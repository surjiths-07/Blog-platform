import { Link } from 'react-router-dom';
import { Compass, Camera, BookOpen, Mail } from 'lucide-react';

export function Footer({ showScenicRidge = true }: { showScenicRidge?: boolean }) {
  return (
    <footer className="mt-16 bg-[#FAF8F4]">
      {showScenicRidge && (
        <div className="relative h-56 sm:h-72 lg:h-80 w-full overflow-hidden">
          <img
            src="/images/footer-ridge.jpg"
            alt="Twilight mountain ridge cabin overlooking misty highlands"
            className="h-full w-full object-cover object-center"
            loading="lazy"
          />
          <div
            className="absolute inset-0 bg-gradient-to-b from-[#3B72CB]/10 via-transparent to-[#2D241C]/25"
            aria-hidden="true"
          />
          {/* Jagged mountain-ridge silhouette transition matching the template */}
          <svg
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            className="absolute bottom-0 left-0 w-full h-14 sm:h-20 text-[#FAF8F4]"
            aria-hidden="true"
          >
            <path
              fill="currentColor"
              d="M0,120 L0,76 L110,48 L225,84 L360,34 L495,78 L640,24 L780,72 L910,40 L1065,86 L1200,32 L1335,68 L1440,42 L1440,120 Z"
            />
          </svg>
        </div>
      )}

      <div className="mx-auto max-w-3xl px-6 pt-10 pb-14 text-center">
        <p className="text-xs font-medium tracking-[0.16em] uppercase text-[#9C8A7A]">
          End of the trail
        </p>
        <h2 className="mt-2 font-display text-4xl sm:text-5xl text-[#7D6A5A] leading-[0.98]">
          Less rush.
          <br />
          More wonder.
        </h2>

        <nav
          aria-label="Footer navigation"
          className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-[#7D6A5A]"
        >
          <Link to="/" className="underline decoration-[#D6CEC2] underline-offset-4 hover:text-[#4F3D2F]">
            Home
          </Link>
          <Link to="/articles" className="underline decoration-[#D6CEC2] underline-offset-4 hover:text-[#4F3D2F]">
            Articles
          </Link>
          <Link to="/about" className="underline decoration-[#D6CEC2] underline-offset-4 hover:text-[#4F3D2F]">
            About
          </Link>
          <Link to="/contact" className="underline decoration-[#D6CEC2] underline-offset-4 hover:text-[#4F3D2F]">
            Contact
          </Link>
          <Link to="/posts/new" className="underline decoration-[#D6CEC2] underline-offset-4 hover:text-[#4F3D2F]">
            Write a Story
          </Link>
        </nav>

        <div className="mt-6 flex items-center justify-center gap-4 text-[#8D7A6A]">
          <Link
            to="/articles"
            aria-label="Explore stories"
            className="p-2 rounded-full hover:bg-[#EFEAE0] transition-colors"
          >
            <Compass className="w-4 h-4" />
          </Link>
          <Link
            to="/articles?category=coastal-wild"
            aria-label="Photography dispatches"
            className="p-2 rounded-full hover:bg-[#EFEAE0] transition-colors"
          >
            <Camera className="w-4 h-4" />
          </Link>
          <Link
            to="/about"
            aria-label="About the journal"
            className="p-2 rounded-full hover:bg-[#EFEAE0] transition-colors"
          >
            <BookOpen className="w-4 h-4" />
          </Link>
          <Link
            to="/contact"
            aria-label="Contact editors"
            className="p-2 rounded-full hover:bg-[#EFEAE0] transition-colors"
          >
            <Mail className="w-4 h-4" />
          </Link>
        </div>

        <p className="mt-6 text-[11px] text-[#9C8A7A]">
          Copyright © {new Date().getFullYear()} · The Roam Report
        </p>
      </div>
    </footer>
  );
}
