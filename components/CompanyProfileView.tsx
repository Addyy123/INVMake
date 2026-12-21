'use client';

import { useState } from 'react';
import { Upload, X, Check } from 'lucide-react';
import type { CompanyProfile } from '@/lib/types';
import { isValidGSTIN } from '@/lib/invoice-math';

interface CompanyProfileViewProps {
  profile: CompanyProfile;
  onSave: (profile: CompanyProfile, applyToCurrent: boolean) => void;
}

const labelClass = 'block text-[12.5px] font-medium text-[#374151] mb-1.5';
const inputClass =
  'w-full bg-white border border-[#D1D5DB] rounded-md px-3 py-2 text-[13.5px] text-[#111827] placeholder:text-[#9CA3AF] focus:border-[#0F4C5C] transition-colors';
const monoInputClass = `${inputClass} font-mono tabular-nums`;

const MAX_IMAGE_BYTES = 500 * 1024; // 500 KB for localStorage safety

export default function CompanyProfileView({
  profile,
  onSave,
}: CompanyProfileViewProps) {
  const [draft, setDraft] = useState<CompanyProfile>(profile);
  const [applyToCurrent, setApplyToCurrent] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleImageUpload = (
    file: File | undefined,
    field: 'logoDataUrl' | 'signatureDataUrl'
  ) => {
    setUploadError(null);
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Please select a PNG, JPG, or SVG image file.');
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setUploadError('Image must be under 500 KB so it saves cleanly in browser storage.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraft((prev) => ({ ...prev, [field]: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(draft, applyToCurrent);
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2600);
  };

  const gstinInvalid =
    draft.gstin.trim().length > 0 && !isValidGSTIN(draft.gstin);

  return (
    <div className="max-w-[780px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="pb-6 border-b border-[#E2E5EA]">
        <h1 className="text-[24px] font-semibold tracking-tight text-[#111827]">
          Company Profile
        </h1>
        <p className="mt-1 text-[13.5px] text-[#4B5563]">
          Save your business defaults once so every new Tax Invoice fills your details automatically.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-6 bg-white border border-[#E2E5EA] rounded-lg divide-y divide-[#E5E7EB]"
      >
        <div className="p-6 space-y-4">
          <h2 className="text-[14px] font-semibold text-[#111827]">
            Business Identity
          </h2>
          <div>
            <label htmlFor="profile-company-name" className={labelClass}>
              Company Name
            </label>
            <input
              id="profile-company-name"
              type="text"
              required
              value={draft.name}
              onChange={(e) => {
                const nextName = e.target.value;
                setDraft((prev) => ({
                  ...prev,
                  name: nextName,
                  chequePayee:
                    prev.chequePayee === '' || prev.chequePayee === prev.name
                      ? nextName
                      : prev.chequePayee,
                }));
              }}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="profile-address" className={labelClass}>
              Office Address
            </label>
            <textarea
              id="profile-address"
              rows={3}
              value={draft.address}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, address: e.target.value }))
              }
              className={`${inputClass} resize-y`}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-gstin" className={labelClass}>
                GSTIN Number
              </label>
              <input
                id="profile-gstin"
                type="text"
                maxLength={15}
                value={draft.gstin}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    gstin: e.target.value.toUpperCase(),
                  }))
                }
                placeholder="27AABCS1429B1Z5"
                className={`${monoInputClass} uppercase`}
              />
              {gstinInvalid ? (
                <p className="mt-1 text-[11.5px] text-[#B45309]">
                  Expected 15-character Indian GSTIN format.
                </p>
              ) : null}
            </div>
            <div>
              <label htmlFor="profile-mobile" className={labelClass}>
                Mobile Number
              </label>
              <input
                id="profile-mobile"
                type="tel"
                value={draft.mobile}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, mobile: e.target.value }))
                }
                placeholder="+91 98201 44510"
                className={monoInputClass}
              />
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-email" className={labelClass}>
                Email (optional)
              </label>
              <input
                id="profile-email"
                type="email"
                value={draft.email ?? ''}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, email: e.target.value }))
                }
                placeholder="billing@company.in"
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="profile-prefix" className={labelClass}>
                Invoice Number Prefix
              </label>
              <input
                id="profile-prefix"
                type="text"
                value={draft.invoicePrefix}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    invoicePrefix: e.target.value,
                  }))
                }
                placeholder="INV/2026-27/"
                className={monoInputClass}
              />
            </div>
          </div>
        </div>

        {/* Logo & Signature Upload */}
        <div className="p-6 space-y-4">
          <h2 className="text-[14px] font-semibold text-[#111827]">
            Logo & Authorized Signature (optional)
          </h2>
          {uploadError ? (
            <p className="text-[12.5px] text-[#B91C1C]" role="alert">
              {uploadError}
            </p>
          ) : null}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div>
              <span className={labelClass}>Company Logo</span>
              <div className="flex items-center gap-3">
                {draft.logoDataUrl ? (
                  <div className="relative h-14 w-14 border border-[#E2E8F0] rounded bg-white p-1 shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={draft.logoDataUrl}
                      alt="Company logo preview"
                      className="h-full w-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, logoDataUrl: undefined }))
                      }
                      aria-label="Remove company logo"
                      className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-[#111827] text-white flex items-center justify-center"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                ) : null}
                <label className="inline-flex items-center gap-2 px-3 py-2 text-[12.5px] font-medium text-[#374151] bg-white border border-[#D1D5DB] hover:bg-[#F9FAFB] rounded-md cursor-pointer transition-colors">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  {draft.logoDataUrl ? 'Replace Logo' : 'Upload Logo'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/svg+xml,image/webp"
                    className="sr-only"
                    onChange={(e) =>
                      handleImageUpload(e.target.files?.[0], 'logoDataUrl')
                    }
                  />
                </label>
              </div>
            </div>

            <div>
              <span className={labelClass}>Signature Image</span>
              <div className="flex items-center gap-3">
                {draft.signatureDataUrl ? (
                  <div className="relative h-14 w-28 border border-[#E2E8F0] rounded bg-white p-1 shrink-0">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={draft.signatureDataUrl}
                      alt="Authorized signature preview"
                      className="h-full w-full object-contain"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({
                          ...prev,
                          signatureDataUrl: undefined,
                        }))
                      }
                      aria-label="Remove signature image"
                      className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-[#111827] text-white flex items-center justify-center"
                    >
                      <X className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                ) : null}
                <label className="inline-flex items-center gap-2 px-3 py-2 text-[12.5px] font-medium text-[#374151] bg-white border border-[#D1D5DB] hover:bg-[#F9FAFB] rounded-md cursor-pointer transition-colors">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  {draft.signatureDataUrl ? 'Replace Signature' : 'Upload Signature'}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/svg+xml,image/webp"
                    className="sr-only"
                    onChange={(e) =>
                      handleImageUpload(e.target.files?.[0], 'signatureDataUrl')
                    }
                  />
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* Default Payment & Notes */}
        <div className="p-6 space-y-4">
          <h2 className="text-[14px] font-semibold text-[#111827]">
            Default Payment & Note
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="profile-cheque" className={labelClass}>
                Cheque / DD should be drawn in favour of
              </label>
              <input
                id="profile-cheque"
                type="text"
                value={draft.chequePayee}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, chequePayee: e.target.value }))
                }
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="profile-signatory" className={labelClass}>
                Authorized Signatory Name
              </label>
              <input
                id="profile-signatory"
                type="text"
                value={draft.authorizedSignatory}
                onChange={(e) =>
                  setDraft((prev) => ({
                    ...prev,
                    authorizedSignatory: e.target.value,
                  }))
                }
                className={inputClass}
              />
            </div>
          </div>
          <div>
            <label htmlFor="profile-note" className={labelClass}>
              Default Note / Terms
            </label>
            <textarea
              id="profile-note"
              rows={3}
              value={draft.defaultNote}
              onChange={(e) =>
                setDraft((prev) => ({ ...prev, defaultNote: e.target.value }))
              }
              className={`${inputClass} resize-y`}
            />
          </div>
        </div>

        {/* Footer actions */}
        <div className="px-6 py-4 bg-[#F9FAFB] flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-b-lg">
          <label className="flex items-center gap-2 text-[13px] text-[#374151] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={applyToCurrent}
              onChange={(e) => setApplyToCurrent(e.target.checked)}
              className="h-4 w-4 accent-[#0F4C5C] rounded border-[#D1D5DB]"
            />
            Also update the currently open invoice
          </label>
          <div className="flex items-center gap-3">
            {savedNotice ? (
              <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[#0F4C5C]">
                <Check className="h-4 w-4" aria-hidden="true" />
                Saved
              </span>
            ) : null}
            <button
              type="submit"
              className="px-4 py-2 text-[13px] font-semibold text-white bg-[#0F4C5C] hover:bg-[#0B3A47] rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Save Profile
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
