import { FEATURES } from './constants';

// ------------------------------

export function Features() {
  return (
    <section>
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map((feature) => (
          <li
            key={feature.id}
            className="flex min-h-24 items-center gap-4 rounded-2xl bg-white px-4 shadow-2xl shadow-black/[0.03] lg:px-6"
          >
            <div
              aria-hidden="true"
              className="flex-center size-12 shrink-0 rounded-xl bg-cs-red/10 text-cs-red"
            >
              <feature.icon className="size-6" />
            </div>

            <div
              className={
                feature.id === 'variety' ? 'min-w-0 space-y-1' : 'space-y-1'
              }
            >
              <span className="text-foreground text-cs09 font-bold leading-snug">
                {feature.title}
              </span>

              <p
                className={
                  feature.id === 'variety'
                    ? 'truncate text-sm font-semibold leading-relaxed text-zinc-500'
                    : 'text-sm font-semibold leading-relaxed text-zinc-500'
                }
              >
                {feature.description}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
