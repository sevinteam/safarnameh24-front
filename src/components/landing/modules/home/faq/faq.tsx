import { TopBarConfig } from '@/components/landing/shared';
import { HOTEL_FAQS } from './constants';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';

import { FAQGeneral } from './faq-general';
import { BiQuestionMark } from 'react-icons/bi';
import { MessageCircleQuestion } from 'lucide-react';
import { FaCircleQuestion } from 'react-icons/fa6';
import { MdOutlineQuestionAnswer } from 'react-icons/md';
import { GrCircleQuestion } from 'react-icons/gr';

// ------------------------------

export function FAQ() {
  const data = HOTEL_FAQS;
  if (!data || !Array.isArray(data)) return null;
  const half_length = Math.ceil(data.length / 2);

  return (
    <section>
      <TopBarConfig
        // className="lg:mb-6"
        title={{
          type: 'single',
          text: 'پرسش‌های متداول',
        }}
      />

      <div
        className={
          '-mx-4 bg-white px-4 sm:px-6 xl:mx-0 xl:rounded-3xl xl:px-10 xl:py-4'
        }
      >
        {/* Small-screen */}
        <Accordion collapsible type="single" className={'lg:hidden'}>
          {data.map((item, i) => (
            <AccordionItem key={i} value={'item' + i.toString()}>
              <AccordionTrigger className="text-right text-sm font-bold leading-6">
                {item.question}
              </AccordionTrigger>

              <AccordionContent className="text-sm font-semibold leading-6 text-neutral-500">
                {item.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        {/* Large-screen */}
        <div className="hidden grid-cols-2 gap-16 lg:grid xl:gap-24">
          <Accordion type="multiple">
            {data.slice(0, half_length).map((item, i) => (
              <AccordionItem key={i} value={item.answer + i.toString()}>
                <AccordionTrigger className="text-right text-sm font-bold leading-6">
                  <GrCircleQuestion className="size-5 shrink-0" />
                  {item.question}
                </AccordionTrigger>

                <AccordionContent className="text-sm font-semibold leading-6 text-neutral-500">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>

          <Accordion type="multiple">
            {data.slice(half_length).map((item, i) => (
              <AccordionItem key={i} value={item.question + i.toString()}>
                <AccordionTrigger className="text-right text-sm font-bold leading-6">
                  <GrCircleQuestion className="size-5 shrink-0" />
                  {item.question}
                </AccordionTrigger>

                <AccordionContent className="text-sm font-semibold leading-6 text-neutral-500">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
}
