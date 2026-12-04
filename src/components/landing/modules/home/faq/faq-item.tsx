import {
  AccordionItem,
  AccordionContent,
  AccordionTrigger,
} from '@/components/ui/accordion';

import { cn } from '@/utils/utils';

import { FAQ as FAQItemType } from './constants';
// import { Accordion as AccordionPrimitive } from '@base-ui/react/accordion';

// type Props = AccordionPrimitive.Item.Props & {
type Props = {
  key: number;
  data: FAQItemType;
  className?: string;
};

// ------------------------------

export function FaqItem(props: Props) {
  const { data, className, key } = props;

  return (
    <AccordionItem value={key?.toString()} className={cn('', className)}>
      <AccordionTrigger className={'gap-2 py-5'}>
        <p>{data.question}</p>
      </AccordionTrigger>

      <AccordionContent>{data.answer}</AccordionContent>
    </AccordionItem>
  );
}
