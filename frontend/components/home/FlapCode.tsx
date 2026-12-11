const LENGTH = 3;

/**
 * An airport code on a departure board: three tiles, and each tile flips when
 * its letter changes (the `key` restarts the animation). Decoration only: the
 * labelled airport field next to it is what a screen reader gets.
 */
export function FlapCode({ code }: { code: string }) {
  const letters = code.padEnd(LENGTH).slice(0, LENGTH).split('');
  return (
    <span
      aria-hidden="true"
      translate="no"
      className="flex w-2/5 gap-1 perspective-near sm:w-auto"
    >
      {letters.map((letter, index) => (
        <span
          key={`${index}${letter}`}
          className="relative flex h-14 flex-1 animate-flap items-center justify-center rounded-md bg-brand-900 font-display text-3xl font-bold text-white sm:h-20 sm:w-14 sm:flex-none sm:text-5xl lg:h-24 lg:w-16 lg:text-6xl"
          style={{ animationDelay: `${index * 70}ms` }}
        >
          {letter}
          <span className="absolute inset-x-0 top-1/2 h-px bg-brand-950" />
        </span>
      ))}
    </span>
  );
}
