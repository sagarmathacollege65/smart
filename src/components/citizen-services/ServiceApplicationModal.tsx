import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  FileText,
  MapPin,
  Save,
  Send,
  Upload,
  X,
} from 'lucide-react';
import {
  ALL_NEPAL_MUNICIPALITY_NAMES,
  findMunicipalityByNameOnly,
} from '../../data/nepalLocations.ts';
import type {
  CitizenApplicationRecord,
  ServiceDefinition,
  UploadedDocumentMeta,
} from '../../types/citizenServices.ts';
import { getSubmissionSuccessMessage } from '../../utils/citizenServicesLogic.ts';

interface LocalAttachment extends UploadedDocumentMeta {
  previewUrl?: string;
}

interface ServiceApplicationModalProps {
  service: ServiceDefinition;
  defaultApplicantName: string;
  initialMunicipality?: string;
  initialWard?: string;
  initialLocation?: string;
  initialNotes?: string;
  prefillBanner?: string | null;
  resubmitTarget?: CitizenApplicationRecord | null;
  isCloudSynced: boolean;
  onClose: () => void;
  onSubmitApplication: (payload: {
    applicantName: string;
    municipality: string;
    wardNumber: string;
    locationDetails: string;
    notes: string;
    formFields: Record<string, string>;
    checkedDocuments: string[];
    uploadedDocuments: UploadedDocumentMeta[];
  }) => Promise<{ refId: string }>;
}

export function ServiceApplicationModal({
  service,
  defaultApplicantName,
  initialMunicipality,
  initialWard,
  initialLocation,
  initialNotes,
  prefillBanner,
  resubmitTarget = null,
  isCloudSynced,
  onClose,
  onSubmitApplication,
}: ServiceApplicationModalProps) {
  const draftKey = `smartpalika-cs-draft-${service.id}`;
  const [step, setStep] = useState<'form' | 'preview' | 'done'>('form');
  const [applicantName, setApplicantName] = useState(
    resubmitTarget?.applicantName ?? defaultApplicantName,
  );
  const [municipality, setMunicipality] = useState<string>(
    resubmitTarget?.municipality ?? initialMunicipality ?? 'Butwal Sub-Metropolitan City',
  );
  const [wardNumber, setWardNumber] = useState<string>(
    resubmitTarget?.wardNumber ?? initialWard ?? 'Ward 11',
  );
  const [locationDetails, setLocationDetails] = useState(
    resubmitTarget?.locationDetails ?? initialLocation ?? '',
  );
  const [notes, setNotes] = useState(resubmitTarget?.notes ?? initialNotes ?? '');
  const [formFields, setFormFields] = useState<Record<string, string>>(() => {
    const initial: Record<string, string> = {};
    for (const field of service.customFields) {
      initial[field.key] = resubmitTarget?.formFields?.[field.key] ?? '';
    }
    return initial;
  });
  const [checkedDocs, setCheckedDocs] = useState<string[]>(
    resubmitTarget?.checkedDocuments ?? [],
  );
  const [attachments, setAttachments] = useState<LocalAttachment[]>(
    resubmitTarget?.uploadedDocuments.map((d) => ({ ...d })) ?? [],
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [draftNotice, setDraftNotice] = useState<string | null>(null);
  const [hasSavedDraft, setHasSavedDraft] = useState<boolean>(() => {
    if (resubmitTarget) return false;
    try {
      return Boolean(window.localStorage.getItem(draftKey));
    } catch {
      return false;
    }
  });
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const selectedMuniMeta = findMunicipalityByNameOnly(municipality);
  const dynamicWards = Array.from(
    { length: selectedMuniMeta?.municipality.wards ?? 19 },
    (_, idx) => `Ward ${idx + 1}`,
  );

  function handleSaveDraft() {
    try {
      const payload = {
        applicantName,
        municipality,
        wardNumber,
        locationDetails,
        notes,
        formFields,
        checkedDocs,
      };
      window.localStorage.setItem(draftKey, JSON.stringify(payload));
      setHasSavedDraft(true);
      setDraftNotice('Draft saved locally on this device. You can resume anytime.');
    } catch {
      setDraftNotice('Could not save draft in browser storage.');
    }
  }

  function handleLoadDraft() {
    try {
      const raw = window.localStorage.getItem(draftKey);
      if (!raw) return;
      const d = JSON.parse(raw) as Partial<{
        applicantName: string;
        municipality: string;
        wardNumber: string;
        locationDetails: string;
        notes: string;
        formFields: Record<string, string>;
        checkedDocs: string[];
      }>;
      if (d.applicantName) setApplicantName(d.applicantName);
      if (d.municipality) setMunicipality(d.municipality);
      if (d.wardNumber) setWardNumber(d.wardNumber);
      if (d.locationDetails) setLocationDetails(d.locationDetails);
      if (d.notes) setNotes(d.notes);
      if (d.formFields) setFormFields((prev) => ({ ...prev, ...d.formFields }));
      if (Array.isArray(d.checkedDocs)) setCheckedDocs(d.checkedDocs);
      setDraftNotice('Saved draft restored.');
    } catch {
      // Ignore malformed draft
    }
  }

  useEffect(() => {
    return () => {
      attachments.forEach((a) => {
        if (a.previewUrl) URL.revokeObjectURL(a.previewUrl);
      });
    };
  }, [attachments]);

  function toggleDoc(docLabel: string) {
    setCheckedDocs((prev) =>
      prev.includes(docLabel) ? prev.filter((item) => item !== docLabel) : [...prev, docLabel],
    );
  }

  function handleFilePick(e: ChangeEvent<HTMLInputElement>) {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const next: LocalAttachment[] = [];
    for (let i = 0; i < files.length; i += 1) {
      if (attachments.length + next.length >= 10) break;
      const f = files[i];
      const isImage = f.type.startsWith('image/');
      next.push({
        name: f.name.slice(0, 160),
        kind: isImage ? 'photo' : 'document',
        sizeKb: Math.max(1, Math.round(f.size / 1024)),
        previewUrl: isImage ? URL.createObjectURL(f) : undefined,
      });
    }
    setAttachments((prev) => [...prev, ...next]);
    if (fileRef.current) fileRef.current.value = '';
  }

  function removeAttachment(idx: number) {
    setAttachments((prev) => {
      const target = prev[idx];
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((_, i) => i !== idx);
    });
  }

  function handleNextToPreview(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (!applicantName.trim() || applicantName.trim().length < 2) {
      setErrorMsg('Please enter the applicant full name (at least 2 characters).');
      return;
    }
    if (!locationDetails.trim() || locationDetails.trim().length < 2) {
      setErrorMsg('Please specify your tole, landmark, or street location.');
      return;
    }
    for (const field of service.customFields) {
      if (field.required && !String(formFields[field.key] ?? '').trim()) {
        setErrorMsg(`Please complete "${field.label}".`);
        return;
      }
    }
    setStep('preview');
  }

  async function handleConfirmSubmit() {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const cleanUploads: UploadedDocumentMeta[] = attachments.map(({ name, kind, sizeKb }) => ({
        name,
        kind,
        sizeKb,
      }));
      const result = await onSubmitApplication({
        applicantName: applicantName.trim(),
        municipality,
        wardNumber,
        locationDetails: locationDetails.trim(),
        notes: notes.trim(),
        formFields,
        checkedDocuments: checkedDocs,
        uploadedDocuments: cleanUploads,
      });
      try {
        window.localStorage.removeItem(draftKey);
      } catch {
        // Ignore
      }
      setHasSavedDraft(false);
      setSubmittedRef(result.refId);
      setStep('done');
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : 'Could not submit application. Please verify fields and try again.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="svc-modal-title"
      className="fixed inset-0 z-50 bg-[#0F172A]/60 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-5 overflow-y-auto"
    >
      <div className="bg-white dark:bg-[#0F172A] border border-[#CBD5E1] dark:border-[#334155] rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto shadow-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white dark:bg-[#0F172A] border-b border-[#E2E8F0] dark:border-[#1E293B] px-5 py-4 flex items-start justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#0F766E] dark:text-[#2DD4BF]">
              {resubmitTarget
                ? `Resubmit Correction · ${resubmitTarget.refId}`
                : `${service.requiresMunicipality ? 'Ward → Municipality' : 'Ward Level'} · Demo Form`}
            </p>
            <h2
              id="svc-modal-title"
              className="text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC] leading-snug"
            >
              {service.title}
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{service.nepaliTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close application form"
            className="p-2 rounded-lg text-[#475569] hover:bg-[#F1F5F9] dark:text-[#CBD5E1] dark:hover:bg-[#1E293B] cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Step indicator */}
          <div className="flex items-center gap-2 text-xs font-semibold">
            {([
              { id: 'form', label: '1. Details & Docs' },
              { id: 'preview', label: '2. Preview' },
              { id: 'done', label: '3. Tracking ID' },
            ] as const).map((item, idx) => (
              <div key={item.id} className="flex items-center gap-2 flex-1">
                <span
                  className={`flex-1 text-center py-1.5 px-2 rounded-lg border ${
                    step === item.id
                      ? 'bg-[#1E40AF] text-white border-[#1E40AF]'
                      : idx < ['form', 'preview', 'done'].indexOf(step)
                        ? 'bg-[#CCFBF1] text-[#0F766E] border-[#0F766E]'
                        : 'bg-[#F8FAFC] dark:bg-[#1E293B] text-[#64748B] border-[#CBD5E1] dark:border-[#334155]'
                  }`}
                >
                  {item.label}
                </span>
              </div>
            ))}
          </div>

          {service.eligibility && step === 'form' && (
            <p className="text-xs bg-[#EFF6FF] dark:bg-[#1E293B] border border-[#BFDBFE] dark:border-[#334155] text-[#1E40AF] dark:text-[#93C5FD] rounded-lg px-3 py-2">
              <strong>Eligibility:</strong> {service.eligibility}
            </p>
          )}

          {hasSavedDraft && step === 'form' && !resubmitTarget && (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#475569] rounded-lg px-3 py-2">
              <span className="text-[#334155] dark:text-[#CBD5E1]">
                You have a saved draft for this service.
              </span>
              <button
                type="button"
                onClick={handleLoadDraft}
                className="font-bold text-[#1E40AF] dark:text-[#60A5FA] underline cursor-pointer"
              >
                Resume Draft
              </button>
            </div>
          )}

          {draftNotice && step === 'form' && (
            <p
              role="status"
              className="text-xs font-semibold bg-[#CCFBF1] dark:bg-[#134E4A] text-[#0F172A] dark:text-[#F0FDFA] border border-[#0F766E] rounded-lg px-3 py-2"
            >
              {draftNotice}
            </p>
          )}

          {prefillBanner && step === 'form' && (
            <p
              role="note"
              className="text-xs font-medium bg-[#FEF3C7] text-[#0F172A] border border-[#F59E0B] rounded-lg px-3 py-2"
            >
              {prefillBanner}
            </p>
          )}

          {resubmitTarget?.wardRemarks && step === 'form' && (
            <p className="text-xs font-medium bg-[#FFEDD5] text-[#9A3412] border border-[#FDBA74] rounded-lg px-3 py-2">
              <strong>Officer correction request:</strong> {resubmitTarget.wardRemarks}
            </p>
          )}

          {errorMsg && (
            <p
              role="alert"
              className="text-xs font-semibold bg-[#FEE2E2] text-[#991B1B] border border-[#FCA5A5] rounded-lg px-3 py-2"
            >
              {errorMsg}
            </p>
          )}

          {step === 'form' && (
            <form onSubmit={handleNextToPreview} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="cs-app-name"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1"
                  >
                    Applicant Full Name *
                  </label>
                  <input
                    id="cs-app-name"
                    type="text"
                    required
                    disabled={Boolean(resubmitTarget)}
                    value={applicantName}
                    onChange={(e) => setApplicantName(e.target.value)}
                    placeholder="Full legal name"
                    className="w-full h-11 px-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#94A3B8] dark:border-[#475569] text-sm text-[#0F172A] dark:text-[#F8FAFC] disabled:opacity-60"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cs-muni"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1"
                  >
                    Municipality / Local Body *
                  </label>
                  <select
                    id="cs-muni"
                    disabled={Boolean(resubmitTarget)}
                    value={municipality}
                    onChange={(e) => {
                      setMunicipality(e.target.value);
                      setWardNumber('Ward 1');
                    }}
                    className="w-full h-11 px-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#94A3B8] dark:border-[#475569] text-sm text-[#0F172A] dark:text-[#F8FAFC] disabled:opacity-60"
                  >
                    {ALL_NEPAL_MUNICIPALITY_NAMES.map((m) => (
                      <option key={m} value={m}>
                        {m}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="cs-ward-sel"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1"
                  >
                    Ward Number *
                  </label>
                  <select
                    id="cs-ward-sel"
                    disabled={Boolean(resubmitTarget)}
                    value={wardNumber}
                    onChange={(e) => setWardNumber(e.target.value)}
                    className="w-full h-11 px-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#94A3B8] dark:border-[#475569] text-sm text-[#0F172A] dark:text-[#F8FAFC] disabled:opacity-60"
                  >
                    {dynamicWards.map((w) => (
                      <option key={w} value={w}>
                        {w}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="cs-location"
                    className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1"
                  >
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
                      <span>Tole / Street / Landmark *</span>
                    </span>
                  </label>
                  <input
                    id="cs-location"
                    type="text"
                    required
                    value={locationDetails}
                    onChange={(e) => setLocationDetails(e.target.value)}
                    placeholder="e.g., Milan Chowk, near bus stop"
                    className="w-full h-11 px-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#94A3B8] dark:border-[#475569] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                  />
                </div>
              </div>

              {/* Service-specific fields */}
              {service.customFields.length > 0 && (
                <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#1E293B]/50 border border-[#E2E8F0] dark:border-[#334155] p-4 space-y-3">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8]">
                    Service-Specific Details
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {service.customFields.map((field) => (
                      <div key={field.key} className="sm:col-span-1">
                        <label
                          htmlFor={`cf-${field.key}`}
                          className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1"
                        >
                          {field.label} {field.required ? '*' : ''}
                        </label>
                        {field.type === 'select' ? (
                          <select
                            id={`cf-${field.key}`}
                            required={field.required}
                            value={formFields[field.key] ?? ''}
                            onChange={(e) =>
                              setFormFields((prev) => ({ ...prev, [field.key]: e.target.value }))
                            }
                            className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0F172A] border border-[#94A3B8] dark:border-[#475569] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                          >
                            <option value="">{field.placeholder}</option>
                            {(field.options ?? []).map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <input
                            id={`cf-${field.key}`}
                            type={field.type}
                            required={field.required}
                            placeholder={field.placeholder}
                            value={formFields[field.key] ?? ''}
                            onChange={(e) =>
                              setFormFields((prev) => ({ ...prev, [field.key]: e.target.value }))
                            }
                            className="w-full h-10 px-3 rounded-lg bg-white dark:bg-[#0F172A] border border-[#94A3B8] dark:border-[#475569] text-sm text-[#0F172A] dark:text-[#F8FAFC]"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Required documents checklist */}
              <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#1E293B]/50 border border-[#E2E8F0] dark:border-[#334155] p-4 space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#475569] dark:text-[#94A3B8] flex items-center gap-1.5">
                  <ClipboardCheck className="w-4 h-4 text-[#0F766E]" aria-hidden="true" />
                  <span>
                    Required Documents Checklist ({checkedDocs.length}/{service.requiredDocuments.length})
                  </span>
                </h3>
                <ul className="space-y-2">
                  {service.requiredDocuments.map((docLabel) => {
                    const checked = checkedDocs.includes(docLabel);
                    return (
                      <li key={docLabel}>
                        <label className="flex items-start gap-2.5 text-sm text-[#0F172A] dark:text-[#E2E8F0] cursor-pointer">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleDoc(docLabel)}
                            className="mt-1 h-4 w-4 accent-[#0F766E] rounded"
                          />
                          <span className={checked ? 'line-through text-[#64748B]' : ''}>
                            {docLabel}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Photo & document upload */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0]">
                  Photo &amp; Document Upload (Images / PDF metadata stored, max 10)
                </label>
                <input
                  ref={fileRef}
                  id="cs-modal-files"
                  type="file"
                  multiple
                  accept="image/*,.pdf"
                  capture="environment"
                  onChange={handleFilePick}
                  className="sr-only"
                />
                <label
                  htmlFor="cs-modal-files"
                  className="flex flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-[#94A3B8] dark:border-[#475569] bg-[#F8FAFC] dark:bg-[#1E293B]/60 hover:border-[#1E40AF] dark:hover:border-[#60A5FA] px-4 py-4 text-center cursor-pointer transition-colors"
                >
                  <div className="flex items-center gap-2 text-[#1E40AF] dark:text-[#60A5FA]">
                    <Camera className="w-4 h-4" aria-hidden="true" />
                    <Upload className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <span className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    Attach photo evidence or scanned PDF documents
                  </span>
                  <span className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                    Files stay private in metadata only (no oversized blobs in database)
                  </span>
                </label>

                {attachments.length > 0 && (
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {attachments.map((file, idx) => (
                      <li
                        key={`${file.name}-${idx}`}
                        className="flex items-center gap-2.5 p-2 rounded-lg border border-[#CBD5E1] dark:border-[#334155] bg-white dark:bg-[#0F172A]"
                      >
                        {file.previewUrl ? (
                          <img
                            src={file.previewUrl}
                            alt={file.name}
                            className="w-10 h-10 rounded object-cover shrink-0 border border-[#CBD5E1]"
                          />
                        ) : (
                          <div className="w-10 h-10 rounded bg-[#EFF6FF] dark:bg-[#1E293B] flex items-center justify-center shrink-0">
                            <FileText className="w-5 h-5 text-[#1E40AF] dark:text-[#60A5FA]" aria-hidden="true" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-semibold text-[#0F172A] dark:text-[#F8FAFC] truncate">
                            {file.name}
                          </p>
                          <p className="text-[11px] text-[#64748B]">
                            {file.kind} · {file.sizeKb} KB
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeAttachment(idx)}
                          aria-label={`Remove ${file.name}`}
                          className="p-1.5 rounded hover:bg-[#FEE2E2] text-[#64748B] hover:text-[#991B1B] cursor-pointer"
                        >
                          <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <label
                  htmlFor="cs-modal-notes"
                  className="block text-xs font-semibold text-[#0F172A] dark:text-[#E2E8F0] mb-1"
                >
                  Additional Description / Notes (optional)
                </label>
                <textarea
                  id="cs-modal-notes"
                  rows={3}
                  maxLength={1000}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Share helpful details (avoid sensitive personal ID numbers in demo mode)"
                  className="w-full p-3 rounded-lg bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#94A3B8] dark:border-[#475569] text-sm text-[#0F172A] dark:text-[#F8FAFC] resize-none"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E2E8F0] dark:border-[#1E293B]">
                <p className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  Demo fee: {service.demoFeeLabel} · {service.estimatedDays}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  {!resubmitTarget && (
                    <button
                      type="button"
                      onClick={handleSaveDraft}
                      className="min-h-[44px] px-4 rounded-lg border border-[#CBD5E1] dark:border-[#475569] bg-white dark:bg-[#1E293B] hover:bg-[#F1F5F9] dark:hover:bg-[#334155] text-[#0F172A] dark:text-[#F8FAFC] text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Save className="w-4 h-4" aria-hidden="true" />
                      <span>Save Draft</span>
                    </button>
                  )}
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                  >
                    <span>Preview Application</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </form>
          )}

          {step === 'preview' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#1E293B]/60 border border-[#CBD5E1] dark:border-[#334155] p-4 space-y-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#E2E8F0] dark:border-[#334155]">
                  <h3 className="font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                    Application Preview
                  </h3>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded bg-[#E0F2FE] text-[#0369A1]">
                    {service.requiresMunicipality ? 'Ward → Municipality' : 'Ward Level Approval'}
                  </span>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <dt className="text-[#64748B] dark:text-[#94A3B8]">Applicant</dt>
                    <dd className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{applicantName}</dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B] dark:text-[#94A3B8]">Municipality / Ward</dt>
                    <dd className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      {municipality} · {wardNumber}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-[#64748B] dark:text-[#94A3B8]">Location / Landmark</dt>
                    <dd className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">{locationDetails}</dd>
                  </div>
                  {service.customFields.map((f) => (
                    <div key={f.key}>
                      <dt className="text-[#64748B] dark:text-[#94A3B8]">{f.label}</dt>
                      <dd className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {formFields[f.key] || '—'}
                      </dd>
                    </div>
                  ))}
                  <div>
                    <dt className="text-[#64748B] dark:text-[#94A3B8]">Checklist Confirmed</dt>
                    <dd className="font-semibold text-[#0F766E] dark:text-[#2DD4BF]">
                      {checkedDocs.length} of {service.requiredDocuments.length} documents
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#64748B] dark:text-[#94A3B8]">Attached Files</dt>
                    <dd className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      {attachments.length > 0
                        ? attachments.map((a) => a.name).join(', ')
                        : 'None attached'}
                    </dd>
                  </div>
                  {notes.trim() && (
                    <div className="sm:col-span-2">
                      <dt className="text-[#64748B] dark:text-[#94A3B8]">Notes</dt>
                      <dd className="text-[#334155] dark:text-[#CBD5E1]">{notes}</dd>
                    </div>
                  )}
                </dl>
              </div>

              <p className="text-xs text-[#475569] dark:text-[#94A3B8]">
                {isCloudSynced
                  ? 'This application will be stored securely in Firebase Firestore under your Google account.'
                  : 'Preview mode: stored in this browser until you sign in with Google above for persistent cloud sync.'}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep('form')}
                  className="min-h-[44px] px-4 rounded-lg border border-[#CBD5E1] dark:border-[#475569] text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                  <span>Edit Form</span>
                </button>

                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirmSubmit}
                  className="min-h-[44px] px-6 rounded-lg bg-[#0F766E] hover:bg-[#115E59] disabled:opacity-60 text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                  <span>{submitting ? 'Submitting...' : 'Submit Application'}</span>
                </button>
              </div>
            </div>
          )}

          {step === 'done' && (
            <div className="py-4 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-[#CCFBF1] dark:bg-[#134E4A] mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-8 h-8 text-[#0F766E] dark:text-[#5EEAD4]" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-xl font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {getSubmissionSuccessMessage(service.categoryId)}
                </h3>
                <p className="text-sm text-[#475569] dark:text-[#94A3B8]">
                  Save your unique tracking ID to follow Ward &amp; Municipality review updates:
                </p>
              </div>
              <div className="inline-block px-5 py-3 rounded-xl bg-[#F8FAFC] dark:bg-[#1E293B] border border-[#CBD5E1] dark:border-[#475569]">
                <p className="text-[11px] uppercase tracking-wider text-[#64748B] font-semibold">
                  Application Tracking ID
                </p>
                <p className="text-2xl font-extrabold font-mono text-[#1E40AF] dark:text-[#60A5FA] mt-0.5">
                  {submittedRef}
                </p>
              </div>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="min-h-[44px] px-6 rounded-lg bg-[#1E40AF] hover:bg-[#1D4ED8] text-white text-sm font-semibold cursor-pointer"
                >
                  Back to Citizen Services
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
