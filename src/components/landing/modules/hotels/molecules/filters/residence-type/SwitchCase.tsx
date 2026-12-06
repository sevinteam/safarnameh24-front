import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';

import { useQueryState, parseAsArrayOf, parseAsInteger } from 'nuqs';

type Props = { id: number; title: string };

// ----------------------------

export default function SwitchCase(props: Props) {
  const { id, title } = props;

  const [residenceType, setResidenceType] = useQueryState(
    'residence-type',
    parseAsArrayOf(parseAsInteger),
  );

  const checked = Array.isArray(residenceType) ? residenceType.includes(id) : false;

  const toggle = (value: boolean) => {
    const current = Array.isArray(residenceType) ? residenceType : [];
    if (value) {
      setResidenceType([...current, id]);
    } else {
      setResidenceType(current.filter((item) => item !== id));
    }
  };

  const inputId = `residence-type-${id}`;

  return (
    <div className="flex-between select-none cursor-pointer">
      <Label
        htmlFor={inputId}
        className="h-6 text-zinc-700 text-[0.8rem] font-bold flex-1 flex items-center cursor-pointer"
      >
        {title}
      </Label>

      <Switch
        dir="ltr"
        id={inputId}
        checked={checked}
        onCheckedChange={toggle}
      />
    </div>
  );
}

