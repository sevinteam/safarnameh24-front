type Props = {
  tags: {
    id: number;
    title: string;
  }[];
  slicedCount?: number;
  variant?: 'overlay' | 'inline';
};

// ----------------------------

export default function Tags(props: Props) {
  const { tags, slicedCount = 3, variant = 'overlay' } = props;

  if (!tags || tags.length === 0) return null;

  if (variant === 'inline') {
    return (
      <div className="mt-1 flex flex-wrap items-center gap-1.5">
        {tags.slice(0, slicedCount).map((tag) => (
          <span
            key={tag.id}
            className="w-fit rounded-md border border-cs-blue/20 bg-cs-blue/10 px-2 py-0.5 text-cs07/4 font-bold text-cs-blue"
          >
            {tag.title}
          </span>
        ))}
      </div>
    );
  }

  return (
    <div className="absolute top-1 left-4 flex flex-col items-end gap-2 xl:top-5 xl:left-auto xl:right-5 xl:items-start">
      {tags.slice(0, slicedCount).map((tag) => (
        <span
          key={tag.id}
          className="w-fit rounded-md border border-cs-blue/20 bg-cs-blue/10 px-2 py-1 text-cs07/4 font-bold text-cs-blue"
        >
          {tag.title}
        </span>
      ))}
    </div>
  );
}
