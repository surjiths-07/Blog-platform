import { Link } from 'react-router-dom';
import { EditorialLayout } from '../components/EditorialLayout';
import { TrainIllustration } from '../components/TrainIllustration';

export function NotFoundPage() {
  return (
    <EditorialLayout showScenicRidge={false}>
      <div className="mx-auto max-w-lg px-6 py-20 text-center">
        <TrainIllustration className="w-28 h-24 mx-auto" />
        <p className="mt-4 text-xs font-semibold uppercase tracking-[0.16em] text-[#9C8A7A]">
          404 · Wrong Turn
        </p>
        <h1 className="mt-2 font-serif-editorial text-3xl font-semibold text-[#4F3D2F]">
          This trail doesn&apos;t appear on the map
        </h1>
        <p className="mt-2 text-sm text-[#7D6A5A]">
          The page you&apos;re looking for may have moved or never existed.
        </p>
        <div className="mt-6 flex items-center justify-center gap-3">
          <Link
            to="/"
            className="rounded-full bg-[#3B72CB] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2B59A6]"
          >
            Back to Home
          </Link>
          <Link
            to="/articles"
            className="rounded-full border border-[#E6DFD3] bg-white px-5 py-2.5 text-xs font-semibold text-[#4F3D2F] hover:bg-[#FAF8F4]"
          >
            Browse Stories
          </Link>
        </div>
      </div>
    </EditorialLayout>
  );
}
