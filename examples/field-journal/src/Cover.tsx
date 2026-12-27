// Small, self-contained prints for the local travel journal.
const inks = [
  ['#ffd596', '#ff7746', '#297c84', '#0f4353'],
  ['#f6dcd9', '#d54948', '#ab8497', '#3c395e'],
  ['#ffe1a0', '#fff9dc', '#df8c4a', '#a9412b'],
  ['#b4dedc', '#fcf8d1', '#508daf', '#244261'],
  ['#cbc5f7', '#faf0ff', '#7276ba', '#39376c'],
  ['#c9dbb4', '#fdffde', '#4a8c64', '#1b5051'],
  ['#aecef1', '#edecf2', '#436099', '#222053'],
  ['#ffd8cc', '#ee5e4a', '#da8c8a', '#582d36'],
];
export function Cover({ index }: { index: number }) {
  const [sky, sun, hill, ink] = inks[index];
  return (
    <svg viewBox="0 0 90 64" aria-hidden="true" className="h-auto! w-16! shrink-0 rounded-md sm:w-[72px]!">
      <rect width="90" height="64" fill={sky} />
      <circle cx={index % 2 ? 26 : 64} cy={index % 3 === 1 ? 24 : 18} r="11" fill={sun} />
      <path
        fill={hill}
        d={
          index % 3 === 0
            ? 'M0 28H90V64H0Z'
            : index % 3 === 1
              ? 'M0 39L18 30L30 36L55 13L90 43V64H0Z'
              : 'M0 36Q16 18 46 32T90 29V64H0Z'
        }
      />
      <path fill={ink} d={index % 2 ? 'M0 26L22 41L53 50L90 31V64H0Z' : 'M0 18L22 26L39 47L90 54V64H0Z'} />
      {index % 3 === 0 ? (
        <path fill="none" stroke={sky} strokeWidth="1.5" d="M38 36H67M46 41H81M50 32H72" />
      ) : (
        <path fill={sky} opacity=".7" d="M10 64Q63 55 35 45Q31 40 59 38Q23 42 46 48Q69 56 32 64Z" />
      )}
    </svg>
  );
}
