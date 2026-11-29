import Image from "next/image"

const photographs = {
  cloudArtwork: { path: "/images/defence/phase31-cloud-formation.webp", alt: "Generated illustration of two Rafale-inspired aircraft above clouds" },
  afcat22: { path: "/images/defence/afcat-phase22.webp", alt: "Indian Air Force Tejas leading a formation including a Rafale and Su-30MKI over Jodhpur" },
  cds22: { path: "/images/defence/cds-phase22.webp", alt: "Passing-out parade in front of the Chetwode Building at the Indian Military Academy, Dehradun, June 2011" },
  flight: { path: "/images/defence/flight.jpg", alt: "Indian Air Force Su-30 above the Indian landscape" },
  formation: { path: "/images/defence/formation.jpg", alt: "Su-30MKIs and a Rafale flying together during Exercise Garuda" },
  academy: { path: "/images/defence/academy.webp", alt: "Sudan Block at the National Defence Academy, Khadakwasla" },
  rafale: { path: "/images/defence/rafale-editorial.webp", alt: "French Air and Space Force Dassault Rafale in flight over France" },
  garuda: { path: "/images/defence/garuda-editorial.webp", alt: "Indian Air Force and French aircraft in formation at Exercise Garuda VII" },
  ima: { path: "/images/defence/chetwode-editorial.webp", alt: "The illuminated Chetwode Building at the Indian Military Academy, Dehradun" },
}

export type DefencePhotograph = keyof typeof photographs

export function DefenceImage({ photo, sizes, priority = false }: { photo: DefencePhotograph; sizes: string; priority?: boolean }) {
  const asset = photographs[photo]
  return <Image src={asset.path} alt={asset.alt} fill sizes={sizes} unoptimized={photo === "cloudArtwork"} fetchPriority={priority ? "high" : undefined} loading={priority ? "eager" : undefined} quality={photo === "rafale" ? 90 : 75} className="defence-image" />
}
