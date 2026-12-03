import React from 'react';
import { Feature } from './types';

type Props = Feature;

// ------------------------------

export default function FeatureCard({ title, description, icon }: Props) {
  const IconComponent = icon; // Assign the icon component to a variable

  return (
    <div className="group relative flex flex-col rounded-xl bg-white p-5 shadow-[0_1rem_1rem_rgba(0,0,0,0.02)] transition-all duration-300 ease-in-out xl:bg-[#F8F8F8] xl:shadow-none xl:hover:shadow-[0_0.5rem_1.5rem_rgba(0,0,0,0.08)]">
      {/* Animated Red Stroke Border on Hover */}
      <svg className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible rounded-xl">
        <rect
          x="1"
          y="1"
          width="calc(100% - 2px)"
          height="calc(100% - 2px)"
          rx="12"
          fill="none"
          stroke="#F30F26"
          strokeWidth="1.5"
          pathLength="100"
          strokeDasharray="25 75"
          className="animate-stroke-draw opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
      </svg>

      <div className="flex-center size-12 rounded-xl bg-cs-red/10 p-3">
        <IconComponent className="size-full text-cs-red" />
      </div>

      <span className="mb-2 mt-4 inline-block text-sm font-bold text-zinc-800">
        {title}
      </span>

      <p className="line-clamp-4 text-cs85 font-semibold leading-6 text-zinc-500">
        {description}
      </p>
    </div>
  );
}
