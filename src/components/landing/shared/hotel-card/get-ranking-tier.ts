export type RatingTier = {
  label: string;
  badgeClass: string;
};

// export function getRatingTier(rating: number): RatingTier {
//   if (rating >= 4.5) {
//     return {
//       label: 'فوق‌العاده',
//       badgeClass: 'text-emerald-500',
//     };
//   }
//   if (rating >= 4.0) {
//     return {
//       label: 'عالی',
//       badgeClass: 'text-green-500',
//     };
//   }
//   if (rating >= 3.5) {
//     return {
//       label: 'خیلی خوب',
//       badgeClass: 'text-teal-500',
//     };
//   }
//   if (rating >= 3) {
//     return {
//       label: 'خوب',
//       badgeClass: 'text-amber-500',
//     };
//   }
//   return {
//     label: 'معمولی',
//     badgeClass: 'text-zinc-500',
//   };
// }

export function getRatingTier(rating: number): RatingTier {
  if (rating >= 4.5) {
    return {
      label: 'فوق‌العاده',
      badgeClass: 'bg-emerald-500/10 text-emerald-500',
    };
  }
  if (rating >= 4.0) {
    return {
      label: 'عالی',
      badgeClass: 'bg-green-500/10 text-green-500',
    };
  }
  if (rating >= 3.5) {
    return {
      label: 'خیلی خوب',
      badgeClass: 'bg-teal-500/10 text-teal-500',
    };
  }
  if (rating >= 3) {
    return {
      label: 'خوب',
      badgeClass: 'bg-amber-500/10 text-amber-500',
    };
  }
  return {
    label: 'معمولی',
    badgeClass: 'bg-zinc-500/10 text-zinc-500',
  };
}
