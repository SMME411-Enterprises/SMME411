import React, { useState } from 'react';

export interface FormFieldProps {
  id: string;
  label: string;
  description?: string;
  required?: boolean;
  type?: string;
  placeholder?: string;
  value: string;
  onChange: (val: string) => void;
  error?: string;
}

export function FormField({
  id,
  label,
  description,
  required = false,
  type = 'text',
  placeholder,
  value,
  onChange,
  error
}: FormFieldProps) {
  return (
    <div className="space-y-1.5 text-left font-mono text-xs">
      <div className="flex justify-between items-baseline">
        <label htmlFor={id} className="text-slate-300 font-bold">
          {label} {required && <span className="text-rose-500">*</span>}
        </label>
        {error && <span className="text-[10px] text-rose-500 font-bold">{error}</span>}
      </div>
      
      {description && (
        <p className="text-xxs text-slate-500 leading-normal">{description}</p>
      )}

      <input
        id={id}
        type={type}
        required={required}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full bg-slate-900 border ${
          error ? 'border-rose-500 focus:ring-rose-500' : 'border-slate-800 focus:border-indigo-500 focus:ring-indigo-500'
        } rounded-xl px-3 py-2 text-slate-200 text-xs focus:outline-none focus:ring-1`}
      />
    </div>
  );
}

export interface UnifiedFormProps {
  fields: Array<Omit<FormFieldProps, 'onChange'> & { onChange: (id: string, val: string) => void }>;
  onSubmit: (e: React.FormEvent) => void;
  submitLabel?: string;
  loading?: boolean;
}

export function UnifiedForm({ fields, onSubmit, submitLabel = 'Submit', loading = false }: UnifiedFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div className="space-y-4">
        {fields.map((field) => (
          <FormField
            key={field.id}
            id={field.id}
            label={field.label}
            description={field.description}
            required={field.required}
            type={field.type}
            placeholder={field.placeholder}
            value={field.value}
            onChange={(val) => field.onChange(field.id, val)}
            error={field.error}
          />
        ))}
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 disabled:from-slate-800 disabled:to-slate-800 text-white font-extrabold uppercase font-mono tracking-wider text-xxs py-2.5 px-4 rounded-xl shadow-lg active:scale-95 transition-all flex items-center justify-center gap-1.5 cursor-pointer"
      >
        {loading ? (
          <span className="flex items-center gap-1.5">
            <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            Processing...
          </span>
        ) : (
          submitLabel
        )}
      </button>
    </form>
  );
}

// Form field groups for better UX
export const FORM_GROUPS = {
  business: {
    name: 'Business Details',
    fields: ['businessName', 'businessType', 'industry', 'province'],
  },
  verification: {
    name: 'Verification',
    fields: ['idNumber', 'phoneNumber', 'email'],
  },
  banking: {
    name: 'Banking',
    fields: ['bankName', 'accountNumber', 'accountHolder'],
  },
};
