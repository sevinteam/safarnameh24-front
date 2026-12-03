import { FEATURES } from './constants';

// ------------------------------

export function Features() {
  return (
    <div className="">
      <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
        {FEATURES.map((feature) => (
          <li key={feature.id} className="flex items-center gap-4">
            <div
              aria-hidden="true"
              className="flex-center size-12 shrink-0 rounded-xl bg-cs-red/10 text-cs-red"
            >
              <feature.icon className="size-6" />
            </div>

            <div className="space-y-1">
              <span className="text-foreground text-cs09 font-bold leading-snug">
                {feature.title}
              </span>

              <p className="text-sm font-semibold leading-relaxed text-zinc-500">
                {feature.description}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
