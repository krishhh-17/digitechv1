import { Plus, Trash2 } from 'lucide-react';

export interface SpecPair {
  key: string;
  value: string;
}

interface SpecsEditorProps {
  pairs: SpecPair[];
  onChange: (next: SpecPair[]) => void;
}

export function SpecsEditor({ pairs, onChange }: SpecsEditorProps) {
  const handleAdd = () => {
    onChange([...pairs, { key: '', value: '' }]);
  };

  const handleUpdate = (
    index: number,
    field: 'key' | 'value',
    value: string
  ) => {
    onChange(
      pairs.map((pair, i) => (i === index ? { ...pair, [field]: value } : pair))
    );
  };

  const handleRemove = (index: number) => {
    onChange(pairs.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-sm font-semibold text-[#0F172A]">
            Technical specifications
          </h3>
          <p className="text-xs text-[#64748B]">
            Optional key-value rows shown on the product detail page.
          </p>
        </div>
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-[#CBD5E1] bg-white px-3 text-xs font-medium text-[#0F172A] hover:border-[#0070B8] hover:text-[#0070B8] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Add specification</span>
        </button>
      </div>

      {pairs.length === 0 ? (
        <p className="rounded-md border border-dashed border-[#CBD5E1] px-4 py-3 text-xs text-[#64748B]">
          No specifications added yet.
        </p>
      ) : (
        <div className="space-y-2">
          {pairs.map((pair, index) => (
            <div key={index} className="grid grid-cols-12 items-center gap-2">
              <input
                type="text"
                placeholder="Attribute (e.g. Interface)"
                aria-label={`Specification key ${index + 1}`}
                value={pair.key}
                onChange={(e) => handleUpdate(index, 'key', e.target.value)}
                className="col-span-5 h-9 rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
              />
              <input
                type="text"
                placeholder="Value (e.g. USB 3.0)"
                aria-label={`Specification value ${index + 1}`}
                value={pair.value}
                onChange={(e) => handleUpdate(index, 'value', e.target.value)}
                className="col-span-6 h-9 rounded-md border border-[#CBD5E1] bg-white px-3 text-sm text-[#0F172A] focus:border-[#0070B8] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => handleRemove(index)}
                aria-label={`Remove specification ${index + 1}`}
                className="col-span-1 inline-flex h-9 items-center justify-center rounded-md text-[#64748B] hover:bg-red-50 hover:text-red-600 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
