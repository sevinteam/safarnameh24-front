// Forcing next.js to render this component as client side component
'use client';

// Importing part
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogPortal,
  DialogTitle,
} from '@/components/ui/dialog';
import { ICX } from '@/components/icons/ICX';
import { TicketsSelectDepartmentPropsType } from '@/types/dashboard/component';
import { zodResolver } from '@hookform/resolvers/zod';
import { ReactNode, useState } from 'react';
import { SubmitHandler, useForm } from 'react-hook-form';
import { z } from 'zod';
import RadioItem from '../radioItem';
import Loading from '../../ui/loading';
import toast from '../../ui/customSonner/toast';
import IconsaxIcons from '@/components/icons/iconsaxIcons';
import { useMediaQuery } from '@/hooks';
import CanclationErrorDrawer from '../../reservation/canclationErrorDrawer';

import { cn } from '@/utils/utils';

// Defining data of radio items to render with department questions
export type departmentTypes =
  | 'reservation'
  | 'financial'
  | 'managment'
  | 'counseling'
  | 'technical';

const radioGroupData: {
  label: string;
  value: departmentTypes;
  questions: string[];
}[] = [
  {
    label: 'دپارتمان رزرواسیون',
    value: 'reservation',
    questions: [
      'هتل انتخابی شما :',
      'تاریخ ورود و خروج شما :',
      'شماره پیگیری رزرو شما :',
    ],
  },
  {
    label: 'دپارتمان مالی',
    value: 'financial',
    questions: [
      'مبلغ تراکنش یا واریزی :',
      'شماره شبا یا شماره کارت :',
      'شماره پیگیری تراکنش بانکی :',
    ],
  },
  {
    label: 'دپارتمان مدیریت',
    value: 'managment',
    questions: [
      'موضوع یا شکایت اصلی :',
      'کد پیگیری یا شماره رزرو قبلی :',
    ],
  },
  {
    label: 'دپارتمان مشاوره',
    value: 'counseling',
    questions: [
      'شهر یا مقصد مورد نظر :',
      'تاریخ تقریبی سفر :',
    ],
  },
  {
    label: 'دپارتمان بخش فنی',
    value: 'technical',
    questions: [
      'نوع دستگاه یا مرورگر شما :',
      'شرح دقیق خطای دریافتی :',
    ],
  },
];

// Defining form schema
const formSchema = z.object({
  department: z.enum(
    ['reservation', 'financial', 'managment', 'counseling', 'technical'],
    {
      message: 'لطفا دپارتمان مد نظر را انتخواب کنید .',
    },
  ),
  answers: z.record(z.string(), z.string()).optional(),
});

// Defining form type
type formType = z.infer<typeof formSchema>;

// Creating and exporting SelectDepartmentDialog component as default
export default function SelectDepartmentDialog({
  closeFn,
  isOpened,
  onCreateTicket,
}: TicketsSelectDepartmentPropsType): ReactNode {
  // Defining hooks
  const [succesMobileDrawerOpened, setSuccesMobileDrawerOpened] =
    useState<boolean>(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [answersState, setAnswersState] = useState<Record<string, string>>({});

  const isMobile = useMediaQuery('(max-width: 1024px)');
  const form = useForm<formType>({
    resolver: zodResolver(formSchema),
  });

  const selectedDeptValue = form.watch('department');
  const activeDeptObj = radioGroupData.find((d) => d.value === selectedDeptValue);

  // Defining submit function
  const submitHandler: SubmitHandler<formType> = async (data) => {
    if (step === 1 && activeDeptObj?.questions?.length) {
      setStep(2);
      return;
    }

    const questions = activeDeptObj?.questions || [];
    const answers = questions.map((question) => ({
      question,
      answer: (answersState[question] || '').trim(),
    }));

    const hasMissingAnswer = answers.some((item) => !item.answer);
    if (hasMissingAnswer) {
      toast({
        theme: 'theme',
        title: 'لطفا به همه سوالات پاسخ دهید',
        description: 'برای ارسال پیام و ایجاد تیکت، پاسخ به تمام سوالات دپارتمان الزامی است.',
      });
      return;
    }

    onCreateTicket?.({
      department: data.department,
      departmentLabel: activeDeptObj?.label || data.department,
      answers,
    });

    closeFn?.();
    form.reset({ department: undefined });
    setStep(1);
    setAnswersState({});

    if (isMobile) {
      setSuccesMobileDrawerOpened(true);
    } else {
      toast({
        theme: 'green',
        title: 'تیکت شما با موفقیت ایجاد شد',
        description: 'تیکت جدید در بخش تیکت‌های حال حاضر ثبت و باز شد',
      });
    }
  };

  // Returning JSX
  return (
    <Dialog
      open={isOpened}
      onOpenChange={(open) => {
        if (!open) {
          closeFn?.();
          setStep(1);
          setAnswersState({});
          form.reset({ department: undefined });
        }
      }}
    >
      <CanclationErrorDrawer
        description="تیکت جدید در بخش تیکت‌های حال حاضر ثبت و باز شد"
        title="تیکت شما با موفقیت ایجاد شد"
        closeFn={() => setSuccesMobileDrawerOpened(false)}
        isOpened={succesMobileDrawerOpened}
        theme="green"
      />
      <DialogPortal>
        <DialogContent className="p-0 w-full lg:max-w-[420px] max-w-[100vw] lg:h-auto h-dvh gap-0 block lg:!rounded-2xl !rounded-none overflow-hidden">
          <div className="px-6 py-5 border-b border-b-black/10 flex items-center justify-between gap-3 lg:bg-white bg-gray-100 w-full shrink-0 lg:h-auto h-[50px]">
            <div className="flex items-center justify-start gap-3">
              <DialogClose asChild className="lg:hidden block">
                <button
                  onClick={() => {
                    if (step === 2) {
                      setStep(1);
                    } else {
                      closeFn && closeFn();
                    }
                  }}
                  className="shrink-0"
                  type="button"
                >
                  <IconsaxIcons
                    name="ArrowRight"
                    className="w-5 h-5 text-black"
                  />
                </button>
              </DialogClose>
              <DialogTitle className="text-right text-[14px] font-bold text-[#2b2b2b] truncate w-full lg:block hidden">
                {step === 1 ? 'انتخاب دپارتمان تیکت جدید' : `سوالات ${activeDeptObj?.label}`}
              </DialogTitle>
              <span className="text-right text-[14px] font-bold text-[#2b2b2b] truncate w-full lg:hidden block">
                {step === 1 ? 'بازگشت به صفحه' : 'مرحله قبل'}
              </span>
            </div>
            <DialogClose asChild className="lg:block hidden">
              <button onClick={closeFn} className="shrink-0" type="button">
                <ICX className="w-3 h-3 text-black" fill="currentColor" />
              </button>
            </DialogClose>
          </div>
          <form
            onSubmit={form.handleSubmit(submitHandler, (errors) => {
              if (!isMobile) {
                Object.values(errors).forEach((item: any) => {
                  toast({
                    theme: 'theme',
                    description: item?.message || '',
                    title: 'خطایی رخ داد',
                  });
                });
              }
            })}
            className="p-6 w-full lg:h-auto h-[calc(100dvh-50px)] lg:block flex flex-col items-start justify-between gap-8 overflow-auto custom-scrollbar"
          >
            {step === 1 ? (
              <div className="flex flex-col gap-4 lg:mb-7 w-full">
                <DialogDescription className="text-right text-[14px] font-bold text-[#2b2b2b] w-full lg:hidden block">
                  برای ایجاد تیکت جدید دپارتمان خودرا انتخواب کنید.
                </DialogDescription>
                {radioGroupData.map((item, index) => (
                  <RadioItem
                    key={index}
                    label={item.label}
                    isActive={selectedDeptValue === item.value}
                    onClick={() =>
                      form.setValue('department', item.value, {
                        shouldValidate: true,
                      })
                    }
                  />
                ))}
                {isMobile && form.formState.errors.department?.message && (
                  <p className="text-cs08 font-semibold text-right text-cs-red mt-4">
                    {form.formState.errors.department.message}
                  </p>
                )}
              </div>
            ) : (
              <div className="flex flex-col gap-4 lg:mb-7 w-full">
                <p className="text-right text-xs font-bold text-zinc-600 mb-1">
                  لطفاً پیش از اتصال ادمین، به سوالات زیر پاسخ دهید:
                </p>
                {activeDeptObj?.questions.map((q, qIdx) => (
                  <div key={qIdx} className="flex flex-col gap-1.5 w-full">
                    <label className="text-right text-xs font-semibold text-zinc-800">
                      {q}
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="پاسخ خود را اینجا بنویسید..."
                      value={answersState[q] || ''}
                      onChange={(e) =>
                        setAnswersState({
                          ...answersState,
                          [q]: e.target.value,
                        })
                      }
                      className="w-full h-11 px-3 rounded-lg border border-zinc-200 text-xs font-medium text-zinc-900 focus:outline-none focus:border-blue-500"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center gap-3 w-full">
              {step === 2 && (
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="w-1/3 p-4 lg:h-[40px] h-[50px] rounded-lg border border-zinc-300 bg-white text-zinc-700 flex items-center justify-center font-bold text-[13px]"
                >
                  بازگشت
                </button>
              )}
              <button
                disabled={form.formState.isSubmitting}
                type="submit"
                className={cn(
                  'p-4 lg:h-[40px] h-[50px] rounded-lg bg-[#20AC53] flex items-center justify-center transition-all duration-500 hover:bg-[#1b9648] text-white disabled:opacity-50',
                  step === 2 ? 'w-2/3' : 'w-full',
                )}
              >
                {!form.formState.isSubmitting ? (
                  <span className="text-center block font-bold text-current text-[13px]">
                    {step === 1 && activeDeptObj?.questions?.length ? 'مرحله بعد' : 'ثبت نهایی تیکت'}
                  </span>
                ) : (
                  <Loading className="size-2" />
                )}
              </button>
            </div>
          </form>
        </DialogContent>
      </DialogPortal>
    </Dialog>
  );
}
