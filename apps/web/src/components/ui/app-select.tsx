'use client';

/**
 * Site-wide select input, wrapping react-select with the `.inp` design
 * tokens (see `.app-select__*` in globals.css; the admin skin overrides
 * them under `.admin-root`). Use this instead of a native `<select>`.
 *
 * Patterns supported:
 * - Controlled: pass `value` + `onChange(value)` (filters, RHF Controller).
 * - Native forms: pass `name` (+ optional `defaultValue`); react-select
 *   renders a hidden input, so `FormData.get(name)` works unchanged.
 *   Without `defaultValue` the first option is selected, mirroring a
 *   native <select>. An option with value "" is treated as the
 *   placeholder ("Select…") and is not shown in the menu.
 */
import { useId, useState, useSyncExternalStore } from 'react';
import RSelect from 'react-select';
import { cn } from '@/lib/utils';

export interface AppSelectOption {
  value: string;
  label: string;
}

export function AppSelect({
  id,
  name,
  options,
  value: controlledValue,
  defaultValue,
  onChange,
  placeholder,
  isDisabled = false,
  isClearable = false,
  isSearchable = true,
  size = 'md',
  invalid = false,
  className,
  ariaLabel,
}: {
  id?: string;
  name?: string;
  options: AppSelectOption[];
  /** Controlled value (omit for uncontrolled/native-form usage). */
  value?: string;
  /** Uncontrolled initial value; defaults to the first option. */
  defaultValue?: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  isDisabled?: boolean;
  isClearable?: boolean;
  isSearchable?: boolean;
  size?: 'sm' | 'md';
  invalid?: boolean;
  className?: string;
  ariaLabel?: string;
}) {
  const autoId = useId().replace(/:/g, '');
  const inputId = id ?? autoId;

  // An empty-value option is the native "please choose" row — surface
  // its label as the placeholder instead of a selectable menu item.
  const emptyOption = options.find((o) => o.value === '');
  const menuOptions = options.filter((o) => o.value !== '');

  const [uncontrolled, setUncontrolled] = useState<string>(
    defaultValue ?? controlledValue ?? menuOptions[0]?.value ?? '',
  );
  const isControlled = controlledValue !== undefined;
  const selectedValue = isControlled ? controlledValue : uncontrolled;
  const selected = menuOptions.find((o) => o.value === selectedValue) ?? null;

  // Menu portals to <body> so overflow-hidden cards/modals don't clip it.
  const portalTarget = useSyncExternalStore(
    () => () => {},
    () => document.body,
    () => null,
  );

  return (
    <div
      className={cn(
        'app-select w-full',
        size === 'sm' && 'app-select--sm',
        invalid && 'app-select--invalid',
        className,
      )}
    >
      <RSelect<AppSelectOption, false>
        inputId={inputId}
        instanceId={inputId}
        name={name}
        options={menuOptions}
        value={selected}
        placeholder={placeholder ?? emptyOption?.label}
        isDisabled={isDisabled}
        isClearable={isClearable}
        isSearchable={isSearchable}
        classNamePrefix="app-select"
        menuPortalTarget={portalTarget ?? undefined}
        aria-label={ariaLabel}
        onChange={(opt) => {
          const next = opt?.value ?? '';
          if (!isControlled) setUncontrolled(next);
          onChange?.(next);
        }}
        styles={{
          menuPortal: (base) => ({ ...base, zIndex: 9999 }),
        }}
      />
    </div>
  );
}
