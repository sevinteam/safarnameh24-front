import { Button } from '@/components/ui/button';
import { ClipboardCheck, Headphones } from 'lucide-react';

// ------------------------------

export default function CombineActions() {
  return (
    <div className="hidden sm:block">
      <Button variant={'ghost'} className={'font-semibold'}>
        <ClipboardCheck className="!size-5" />
        <span>پیگیری رزرو</span>
      </Button>

      <Button variant={'ghost'} className={'font-semibold'}>
        <Headphones className="!size-5" />
        <span>پشتیبانی</span>
      </Button>
    </div>
  );
}
