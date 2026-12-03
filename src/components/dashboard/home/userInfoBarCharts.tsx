// Forcing next.js to render this component as client side component
'use client';

// Importing part
import { Bar, BarChart } from 'recharts';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import moment from 'jalali-moment';
import { numberSeparation } from '@/utils';
import { ReactNode, useState } from 'react';

// Defining dummy data to render
const chartData = [
  { date: moment().locale('fa').format('YYYY/MM/DD'), value: 12 },
  { date: moment().locale('fa').format('YYYY/MM/DD'), value: 3 },
  { date: moment().locale('fa').format('YYYY/MM/DD'), value: 6 },
  { date: moment().locale('fa').format('YYYY/MM/DD'), value: 5 },
  { date: moment().locale('fa').format('YYYY/MM/DD'), value: 13 },
  { date: moment().locale('fa').format('YYYY/MM/DD'), value: 6 },
  { date: moment().locale('fa').format('YYYY/MM/DD'), value: 5 },
  { date: moment().locale('fa').format('YYYY/MM/DD'), value: 2 },
];

// Defining configs of charts
const chartConfig = {
  value: {
    label: 'lrnh : ',
  },
} satisfies ChartConfig;

// Creating and exporting UserInfoButtonChart component as default
export function UserInfoBarChart({
  data,
  unit = 'امتیاز',
}: {
  data?: { date: string; value: number }[];
  unit?: string;
}): ReactNode {
  // Defining state of component
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [cursorPosX, setCursorPosX] = useState<number>(0);

  const todayJalali = moment().locale('fa').format('YYYY/MM/DD');
  const yesterdayJalali = moment()
    .subtract(1, 'days')
    .locale('fa')
    .format('YYYY/MM/DD');

  const formatJalaliDate = (rawDate: string): string => {
    const trimmed = String(rawDate || '').trim();
    if (/^1[34]\d{2}[/-]\d{1,2}[/-]\d{1,2}$/.test(trimmed)) {
      const m = moment(trimmed.replace(/-/g, '/'), 'jYYYY/jM/jD');
      return m.isValid() ? m.locale('fa').format('YYYY/MM/DD') : trimmed;
    }
    const parsed = moment(trimmed);
    return parsed.isValid()
      ? parsed.locale('fa').format('YYYY/MM/DD')
      : trimmed;
  };

  const resolvedData =
    data && data.length > 0
      ? data.map((item) => {
          const jalaliDate = formatJalaliDate(item.date);
          const relativeLabel =
            jalaliDate === todayJalali
              ? 'امروز'
              : jalaliDate === yesterdayJalali
                ? 'دیروز'
                : null;
          return {
            date: jalaliDate,
            relativeLabel,
            value: Number(item.value) || 0,
          };
        })
      : chartData.map((item) => ({
          ...item,
          relativeLabel: null as string | null,
        }));

  // Returning JSX
  return (
    <ChartContainer
      style={{ position: 'relative', height: '40px' }}
      onMouseLeave={() => setCursorPosX(0)}
      onMouseMove={(e) => {
        const boundingRect = e.currentTarget.getBoundingClientRect();
        const posXToSet = Math.max(
          -60,
          Math.min(
            boundingRect.width - 40,
            e.clientX - boundingRect.left - 65,
          ),
        );

        setCursorPosX(posXToSet);
      }}
      config={chartConfig}
    >
      <BarChart accessibilityLayer data={resolvedData} barGap={10}>
        <ChartTooltip
          cursor={false}
          content={
            <ChartTooltipContent
              posX={cursorPosX}
              hideLabel
              formatter={(value, _name, _item, _index, itemPayload) => {
                const numericVal = Number(value) || 0;
                const row = itemPayload as
                  | { date?: string; relativeLabel?: string | null }
                  | undefined;
                const dateLabel = row?.date || '';
                const dayPrefix = row?.relativeLabel
                  ? `${row.relativeLabel} • `
                  : '';

                return (
                  <div className="flex flex-col items-end gap-1 w-full text-right">
                    <span className="text-[11px] font-bold text-black whitespace-nowrap">
                      {`${numberSeparation(numericVal)} ${unit}`}
                    </span>
                    <span className="text-[10px] font-medium text-zinc-500 whitespace-nowrap">
                      {`${dayPrefix}تاریخ: ${dateLabel}`}
                    </span>
                  </div>
                );
              }}
            />
          }
        />
        <Bar
          dataKey="value"
          onMouseEnter={(_item, index) => setHoveredIndex(index)}
          onMouseLeave={() => setHoveredIndex(null)}
          shape={({ x, y, height, index, payload }: any) => {
            const numericVal = Number(payload?.value) || 0;
            const isZero = numericVal <= 0;
            const rawHeight = Number(height) || 0;
            const barHeight = isZero ? 4 : Math.max(rawHeight, 4);
            const barY = isZero
              ? Math.max(0, (Number(y) || 36) - 4)
              : rawHeight < 4
                ? (Number(y) || 0) + (rawHeight - 4)
                : Number(y) || 0;

            return (
              <g>
                <rect
                  x={(Number(x) || 0) - 6}
                  y={0}
                  width={15}
                  height={40}
                  fill="transparent"
                  onMouseEnter={() => setHoveredIndex(index)}
                  onMouseLeave={() => setHoveredIndex(null)}
                />
                <rect
                  x={x}
                  y={barY}
                  ry={2}
                  width={3}
                  height={barHeight}
                  fill={isZero ? '#D4D4D8' : '#35A346'}
                  style={{
                    transition: 'all 300ms ease-out',
                    opacity: index === hoveredIndex ? '45%' : '100%',
                  }}
                />
              </g>
            );
          }}
        />
      </BarChart>
    </ChartContainer>
  );
}
