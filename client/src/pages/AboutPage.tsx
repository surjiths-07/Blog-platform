import { Link } from 'react-router-dom';
import { EditorialLayout } from '../components/EditorialLayout';
import { TrainIllustration } from '../components/TrainIllustration';

const contributors = [
  {
    username: 'clara',
    name: 'Clara Lindqvist',
    role: 'Coastal & Film Dispatches',
    avatar: '/images/avatar-clara.jpg',
    bio: 'Field essayist and medium-format photographer drawn to wind-scoured headlands, timber ferries, and quiet off-season campfires.',
  },
  {
    username: 'mateo',
    name: 'Mateo Alvarez',
    role: 'Highlands & Overland Routes',
    avatar: '/images/avatar-mateo.jpg',
    bio: 'Documentary walker and notebook keeper charting highland markets, two-lane desert highways, and regional rail journeys.',
  },
  {
    username: 'sora',
    name: 'Sora Takahashi',
    role: 'Architecture & Alpine Trails',
    avatar: '/images/avatar-sora.jpg',
    bio: 'Writer and walker exploring backstreet geometry, stone footpaths, and mountain rifugios across Europe and East Asia.',
  },
];

export function AboutPage() {
  return (
    <EditorialLayout sidebarLocation="Everywhere & Nowhere" sidebarCoordinates="Field Manifesto">
      <section className="mx-auto max-w-2xl px-6 py-10">
        <div className="text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9C8A7A]">
            About the Journal
          </p>
          <h1 className="mt-2 font-serif-editorial text-3xl sm:text-[42px] font-semibold text-[#6E5744] leading-tight">
            Slow dispatches from the far side of the map
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#7D6A5A]">
            The Roam Report began as a pocket notebook carried on coastal trains and unpaved tracks—a place for stories about places that unfold slowly when you put down the checklist.
          </p>
        </div>

        <div className="my-10 flex justify-center">
          <TrainIllustration className="w-28 h-24" />
        </div>

        <div className="space-y-6 text-[16px] leading-[1.82] text-[#4F3D2F]">
          <p>
            Most travel writing rushes toward superlatives: the tallest overlook, the fastest route, the most crowded sunset. We prefer the hours in between—waiting out an afternoon squall under a tiled porch in Chiapas, boiling coffee on a bluff in Tasmania, or tracing limestone walls through early-morning Rome.
          </p>
          <p>
            Every story published here is written by an independent traveler who lingered long enough to notice how the light changes at five in the afternoon. Registered members can publish their own illustrated field reports, save drafts while still on the road, and trade route notes in the comments.
          </p>
        </div>

        <div className="mt-12 border-t border-dotted border-[#D6CEC2] pt-10">
          <h2 className="text-center font-serif-editorial text-2xl font-semibold text-[#5C4636]">
            Contributing Writers
          </h2>
          <div className="mt-7 space-y-5">
            {contributors.map((person) => (
              <Link
                key={person.username}
                to={`/authors/${person.username}`}
                className="group flex flex-col sm:flex-row items-center sm:items-start gap-4 rounded-3xl bg-white border border-[#E6DFD3] p-5 hover:border-[#3B72CB] transition-colors"
              >
                <img
                  src={person.avatar}
                  alt={person.name}
                  className="w-16 h-16 rounded-full object-cover border border-[#E6DFD3] shrink-0"
                />
                <div className="text-center sm:text-left">
                  <h3 className="font-serif-editorial text-xl font-semibold text-[#4F3D2F] group-hover:text-[#3B72CB]">
                    {person.name}
                  </h3>
                  <p className="text-xs font-medium text-[#3B72CB]">{person.role}</p>
                  <p className="mt-2 text-sm leading-relaxed text-[#7D6A5A]">{person.bio}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <div className="mt-12 rounded-3xl bg-[#C6DDF5]/45 border border-[#C6DDF5] p-7 text-center">
          <h2 className="font-serif-editorial text-2xl font-semibold text-[#2B59A6]">
            Have a route worth sharing?
          </h2>
          <p className="mt-2 text-sm text-[#3B72CB]">
            Join our community of writers to publish your own illustrated travel journal or reach out with a pitch.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/register"
              className="rounded-full bg-[#3B72CB] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2B59A6]"
            >
              Join as a Writer
            </Link>
            <Link
              to="/contact"
              className="rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#3B72CB] border border-[#3B72CB]/30 hover:bg-[#FAF8F4]"
            >
              Contact the Editors
            </Link>
          </div>
        </div>
      </section>
    </EditorialLayout>
  );
}
