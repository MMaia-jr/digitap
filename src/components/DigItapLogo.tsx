import Image from 'next/image';

/** Lossless crop of the founder-approved horizontal variant. Provenance in approved-brand-01. */
export function DigItapLogo(){
 return <span className="digitap-logo">
  <Image className="digitap-approved-logo" src="/branding/digitap-horizontal-approved.png"
   width={481} height={184} alt="DigItap — do território para o mundo" unoptimized />
 </span>;
}
