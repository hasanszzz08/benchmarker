"use client";

import dynamic from "next/dynamic";

const PlanetCanvas = dynamic(() => import("./PlanetCanvas"), {
  ssr: false,
});

export function PlanetBackground() {
  return <PlanetCanvas />;
}
