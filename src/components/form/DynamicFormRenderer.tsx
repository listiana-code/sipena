// ====================================================================
// DYNAMIC FORM RENDERER
// Menampilkan field dinamis (teks, area, angka, tanggal, select, multiselect, upload)
// ====================================================================

import React from 'react';
import { FieldDefinition, UserRole } from '../../lib/types';
import { Upload } from 'lucide-react';

interface DynamicFormRendererProps {
  fields: FieldDefinition[];
  values: Record<string, any>;
  onChange: (fieldName: string, value: any) => void;
  currentUserRole?: UserRole;
  isEditing?: boolean;
}

export const DynamicFormRenderer: React.FC<DynamicFormRendererProps> = ({
  fields,
  values,
  onChange,
  currentUserRole = 'pegawai',
  isEditing = true,
}) => {
  // Urutkan field berdasarkan urutan
  const sortedFields = [...fields].sort((a, b) => a.urutan - b.urutan);

  // Filter berdasarkan role visibility
  const visibleFields = sortedFields.filter((f) => {
    if (!f.aktif) return false;
    if (f.role_visibility && !f.role_visibility.includes(currentUserRole)) {
      return false;
    }
    return true;
  });

  if (visibleFields.length === 0) return null;

  return (
    <div className="space-y-4 pt-2">
      <div className="border-t border-[#E4ECE8] pt-3">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-emerald-800 mb-3">
          Informasi Tambahan Khusus
        </h4>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleFields.map((field) => {
          const val = values[field.nama_field] ?? '';
          const disabled = !isEditing || (!field.editable_by_user && currentUserRole === 'pegawai');

          return (
            <div
              key={field.id}
              className={`flex flex-col gap-1.5 ${
                field.tipe_input === 'textarea' ? 'md:col-span-2' : ''
              }`}
            >
              <label className="text-xs font-medium text-slate-700">
                {field.label} {field.wajib && <span className="text-rose-500">*</span>}
              </label>

              {/* Input Tipe Text / Number / Date */}
              {(field.tipe_input === 'text' || field.tipe_input === 'number' || field.tipe_input === 'date') && (
                <input
                  type={field.tipe_input}
                  value={val}
                  disabled={disabled}
                  placeholder={field.placeholder || ''}
                  onChange={(e) => onChange(field.nama_field, e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-slate-900 placeholder-slate-400 outline-none focus:border-emerald-700 focus:bg-white disabled:opacity-60 transition-colors"
                />
              )}

              {/* Textarea */}
              {field.tipe_input === 'textarea' && (
                <textarea
                  rows={3}
                  value={val}
                  disabled={disabled}
                  placeholder={field.placeholder || ''}
                  onChange={(e) => onChange(field.nama_field, e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-slate-900 placeholder-slate-400 outline-none focus:border-emerald-700 focus:bg-white disabled:opacity-60 transition-colors resize-y"
                />
              )}

              {/* Select Tunggal */}
              {field.tipe_input === 'select' && (
                <select
                  value={val}
                  disabled={disabled}
                  onChange={(e) => onChange(field.nama_field, e.target.value)}
                  className="w-full px-3 py-2 text-xs sm:text-sm bg-[#F7FBF9] border border-[#E4ECE8] rounded-xl text-slate-900 outline-none focus:border-emerald-700 focus:bg-white disabled:opacity-60 transition-colors cursor-pointer"
                >
                  <option value="">Pilih {field.label}...</option>
                  {(field.opsi || []).map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              )}

              {/* Multiselect / Checkbox Group */}
              {field.tipe_input === 'multiselect' && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {(field.opsi || []).map((opt) => {
                    const currentArray: string[] = Array.isArray(val) ? val : [];
                    const isChecked = currentArray.includes(opt);
                    return (
                      <button
                        key={opt}
                        type="button"
                        disabled={disabled}
                        onClick={() => {
                          const updated = isChecked
                            ? currentArray.filter((x) => x !== opt)
                            : [...currentArray, opt];
                          onChange(field.nama_field, updated);
                        }}
                        className={`text-xs px-2.5 py-1.5 rounded-xl border transition-colors cursor-pointer ${
                          isChecked
                            ? 'bg-[#EAF7F2] border-[#1D9B7E] text-emerald-800 font-medium'
                            : 'border-[#E4ECE8] text-slate-600 hover:bg-[#F7FBF9]'
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Checkbox Tunggal */}
              {field.tipe_input === 'checkbox' && (
                <label className="inline-flex items-center gap-2 pt-1 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(val)}
                    disabled={disabled}
                    onChange={(e) => onChange(field.nama_field, e.target.checked)}
                    className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                  />
                  <span className="text-xs text-slate-600">{field.placeholder || field.label}</span>
                </label>
              )}

              {/* Upload File */}
              {field.tipe_input === 'file' && (
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-2 px-3 py-1.5 rounded-xl border border-dashed border-[#CFDCD6] bg-[#F7FBF9] text-xs text-slate-600 hover:border-[#1D9B7E] hover:bg-[#EAF7F2]/40 cursor-pointer transition-colors">
                    <Upload className="h-4 w-4 text-emerald-700" />
                    <span>Pilih Dokumen / File</span>
                    <input
                      type="file"
                      disabled={disabled}
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          onChange(field.nama_field, file.name);
                        }
                      }}
                    />
                  </label>
                  {val && <span className="text-xs text-slate-500 truncate max-w-xs">{val}</span>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
