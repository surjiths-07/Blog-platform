import React from 'react';
import { LeftSidebar } from './LeftSidebar';
import { Navbar } from './Navbar';
import { Footer } from './Footer';

interface EditorialLayoutProps {
  children: React.ReactNode;
  sidebarLocation?: string;
  sidebarCoordinates?: string;
  showSidebar?: boolean;
  showScenicRidge?: boolean;
  hideFloatingNavbar?: boolean;
}

export function EditorialLayout({
  children,
  sidebarLocation,
  sidebarCoordinates,
  showSidebar = true,
  showScenicRidge = true,
  hideFloatingNavbar = false,
}: EditorialLayoutProps) {
  if (!showSidebar) {
    return (
      <div className="min-h-screen flex flex-col bg-[#FAF8F4]">
        {!hideFloatingNavbar && <Navbar />}
        <main className="flex-1">{children}</main>
        <Footer showScenicRidge={showScenicRidge} />
      </div>
    );
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[360px_1fr] xl:grid-cols-[430px_1fr] bg-[#FAF8F4]">
      <LeftSidebar
        locationLabel={sidebarLocation}
        coordinates={sidebarCoordinates}
      />
      <div className="min-w-0 flex flex-col bg-[#FAF8F4]">
        {!hideFloatingNavbar && <Navbar />}
        <main className="flex-1">{children}</main>
        <Footer showScenicRidge={showScenicRidge} />
      </div>
    </div>
  );
}
