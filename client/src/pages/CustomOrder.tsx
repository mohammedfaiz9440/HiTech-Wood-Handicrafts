import React, { useId, useRef, useState } from "react";
import {
  Send,
  MessageCircle,
  CheckCircle2,
  Paperclip,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { doc, setDoc } from "firebase/firestore";
import { db } from "../../firebase/firebase";

interface CustomOrderFormData {
  fullName: string;
  furnitureType: string;
}

const initialForm: CustomOrderFormData = {
  fullName: "",
  furnitureType: "",
};

export default function CustomOrder() {
  const { user } = useAuth();
  const headingId = useId();
  const fullNameId = useId();
  const fullNameErrorId = useId();
  const furnitureTypeId = useId();
  const furnitureErrorId = useId();
  const photosId = useId();
  const photosLabelId = useId();

  const fullNameRef = useRef<HTMLInputElement>(null);
  const furnitureTypeRef = useRef<HTMLSelectElement>(null);

  const [formData, setFormData] = useState<CustomOrderFormData>({
    ...initialForm,
    fullName: user?.displayName || "",
  });
  const [fileNames, setFileNames] = useState<string[]>([]);
  const [touched, setTouched] = useState<{ fullName: boolean; furnitureType: boolean }>({
    fullName: false,
    furnitureType: false,
  });
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fullNameInvalid =
    (touched.fullName || submitAttempted) && !formData.fullName.trim();
  const furnitureInvalid =
    (touched.furnitureType || submitAttempted) && !formData.furnitureType;

  const handleChange = (field: keyof CustomOrderFormData, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (errorMessage) {
      setErrorMessage(null);
    }
  };

  const validateAndFocus = () => {
    setSubmitAttempted(true);
    const trimmedName = formData.fullName.trim();
    if (!trimmedName || !formData.furnitureType) {
      setErrorMessage("Please enter your full name and select a furniture type.");
      if (!trimmedName) {
        fullNameRef.current?.focus();
      } else {
        furnitureTypeRef.current?.focus();
      }
      return false;
    }
    setErrorMessage(null);
    return true;
  };

  const generateWhatsAppMessage = () => {
    return (
      `*CUSTOM ORDER REQUEST - HITECH WOOD HANDICRAFTS*\n\n` +
      `👤 *Name:* ${formData.fullName.trim() || "Customer"}\n` +
      `🪑 *Furniture:* ${formData.furnitureType || "-"}\n` +
      (fileNames.length > 0
        ? `📎 *Reference Photos:* ${fileNames.join(", ")}\n`
        : "") +
      `\n_Sent via HiTech Wood Website_`
    );
  };

  const handleWhatsAppSubmit = () => {
    if (!validateAndFocus()) {
      return;
    }
    const msg = generateWhatsAppMessage();
    const url = `https://wa.me/916304270702?text=${encodeURIComponent(msg)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateAndFocus()) {
      return;
    }

    setSubmitting(true);

    const randomNum = Math.floor(100000 + Math.random() * 900000);
    const orderId = `CUST-${randomNum}`;
    const payload = {
      id: orderId,
      fullName: formData.fullName.trim(),
      furnitureType: formData.furnitureType,
      referencePhotos: fileNames,
      fileName: fileNames.length > 0 ? fileNames.join(", ") : null,
      createdAt: new Date().toISOString(),
    };

    try {
      try {
        const docRef = doc(db, "custom_inquiries", orderId);
        await setDoc(docRef, {
          ...payload,
          userId: user?.uid || "guest",
        });
      } catch (fsErr) {
        console.warn("Firestore custom inquiry fallback:", fsErr);
      }

      try {
        const existing = localStorage.getItem("hitech_custom_inquiries");
        const list = existing ? JSON.parse(existing) : [];
        list.unshift(payload);
        localStorage.setItem("hitech_custom_inquiries", JSON.stringify(list));
      } catch (localErr) {
        console.error("Local storage error:", localErr);
      }

      setSubmittedId(orderId);
    } catch (err: unknown) {
      console.error("Custom order submission failed:", err);
      setErrorMessage("Failed to submit online. Please click 'Send via WhatsApp' instead!");
    } finally {
      setSubmitting(false);
    }
  };

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = Array.from(e.target.files ?? []).map((file) => file.name);
    if (selected.length > 0) {
      setFileNames((prev) => Array.from(new Set([...prev, ...selected])));
    }
    e.target.value = "";
  };

  const removeFile = (nameToRemove: string) => {
    setFileNames((prev) => prev.filter((name) => name !== nameToRemove));
  };

  return (
    <div className="min-h-screen bg-gray-50 py-6 sm:py-8 px-4 sm:px-6">
      <div className="max-w-xl mx-auto">
        
        {/* Minimal Header */}
        <div className="text-center mb-5">
          <span className="text-amber-800 text-[11px] font-bold uppercase tracking-widest block mb-0.5">
            Bespoke Woodworking
          </span>
          <h1
            id={headingId}
            className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight"
          >
            Custom Order Request
          </h1>
          <p className="mt-1 text-xs text-gray-500 max-w-sm mx-auto">
            Direct workshop estimate within 24 hours for custom furniture pieces.
          </p>
        </div>

        {/* Minimal Form Card */}
        <div className="bg-white rounded-2xl shadow-sm border border-stone-200/90 p-5 sm:p-6">
          {errorMessage && (
            <div
              role="alert"
              aria-live="polite"
              className="mb-4 p-2.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl font-medium"
            >
              {errorMessage}
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            noValidate
            aria-labelledby={headingId}
            className="space-y-4"
          >
            {/* Full Name */}
            <div>
              <label
                htmlFor={fullNameId}
                className="block text-xs font-semibold text-gray-700 mb-1.5"
              >
                Full Name <span aria-hidden="true">*</span>
              </label>
              <input
                ref={fullNameRef}
                id={fullNameId}
                name="fullName"
                type="text"
                required
                autoComplete="name"
                enterKeyHint="next"
                placeholder="Your full name"
                value={formData.fullName}
                aria-invalid={fullNameInvalid ? "true" : "false"}
                aria-describedby={fullNameInvalid ? fullNameErrorId : undefined}
                onChange={(e) => handleChange("fullName", e.target.value)}
                onBlur={() =>
                  setTouched((prev) =>
                    formData.fullName !== "" || prev.fullName
                      ? { ...prev, fullName: true }
                      : prev
                  )
                }
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-gray-400 text-base sm:text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-amber-800 aria-[invalid=true]:border-red-600 aria-[invalid=true]:bg-red-50/40"
              />
              {fullNameInvalid && (
                <p id={fullNameErrorId} className="mt-1 text-xs text-red-700">
                  Please enter your full name.
                </p>
              )}
            </div>

            {/* Furniture Type */}
            <div>
              <label
                htmlFor={furnitureTypeId}
                className="block text-xs font-semibold text-gray-700 mb-1.5"
              >
                Furniture <span aria-hidden="true">*</span>
              </label>
              <select
                ref={furnitureTypeRef}
                id={furnitureTypeId}
                name="furnitureType"
                required
                value={formData.furnitureType}
                aria-invalid={furnitureInvalid ? "true" : "false"}
                aria-describedby={furnitureInvalid ? furnitureErrorId : undefined}
                onChange={(e) => {
                  handleChange("furnitureType", e.target.value);
                  setTouched((prev) => ({ ...prev, furnitureType: true }));
                }}
                onBlur={() => {
                  if (formData.furnitureType !== "" || submitAttempted) {
                    setTouched((prev) => ({ ...prev, furnitureType: true }));
                  }
                }}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-gray-400 text-base sm:text-sm bg-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-amber-800 aria-[invalid=true]:border-red-600 aria-[invalid=true]:bg-red-50/40"
              >
                <option value="" disabled>
                  Select Category
                </option>
                <option value="Sofa">Sofa / Sectional</option>
                <option value="Doors">Wooden Door</option>
                <option value="Dining Table">Dining Table</option>
                <option value="Bed">Bed / Headboard</option>
                <option value="Wardrobe">Wardrobe</option>
                <option value="TV Unit">TV Unit</option>
                <option value="Office Furniture">Office Chair / Desk</option>
                <option value="Custom Project">Other Custom Piece</option>
              </select>
              {furnitureInvalid && (
                <p id={furnitureErrorId} className="mt-1 text-xs text-red-700">
                  Please select a furniture category.
                </p>
              )}
            </div>

            {/* Reference Photos */}
            <div>
              <span
                id={photosLabelId}
                className="block text-xs font-semibold text-gray-700 mb-1.5"
              >
                Reference Photos (Optional)
              </span>
              <label
                htmlFor={photosId}
                className="w-full min-h-[44px] border border-gray-400 hover:border-amber-800 focus-within:outline-2 focus-within:outline-offset-1 focus-within:outline-amber-800 rounded-lg px-3 py-2 flex items-center justify-between cursor-pointer bg-gray-50/70 hover:bg-gray-50 transition text-sm"
              >
                <input
                  id={photosId}
                  name="referencePhotos"
                  type="file"
                  accept="image/*,.pdf"
                  multiple
                  aria-labelledby={photosLabelId}
                  className="sr-only"
                  onChange={handleFilesSelected}
                />
                <span className="flex items-center gap-2 text-gray-600 truncate">
                  <Paperclip size={15} className="text-amber-800 shrink-0" />
                  <span className="truncate">
                    {fileNames.length > 0
                      ? `${fileNames.length} photo${fileNames.length > 1 ? "s" : ""} selected — add more`
                      : "Attach reference photos"}
                  </span>
                </span>
                <span className="text-xs text-gray-500 font-medium ml-2 shrink-0">
                  Browse
                </span>
              </label>

              {fileNames.length > 0 && (
                <ul className="mt-2 flex flex-wrap gap-1.5" aria-label="Selected reference photos">
                  {fileNames.map((name) => (
                    <li
                      key={name}
                      className="inline-flex items-center gap-1.5 bg-stone-100 border border-stone-200 text-gray-700 text-xs px-2.5 py-1 rounded-lg max-w-full"
                    >
                      <span className="truncate max-w-[200px]">{name}</span>
                      <button
                        type="button"
                        onClick={() => removeFile(name)}
                        className="text-gray-500 hover:text-red-600 rounded focus-visible:outline-2 focus-visible:outline-amber-800"
                        aria-label={`Remove ${name}`}
                        title={`Remove ${name}`}
                      >
                        <X size={13} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Dual Action Buttons */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2">
              <button
                type="button"
                onClick={handleWhatsAppSubmit}
                className="w-full min-h-[44px] bg-[#25D366] hover:bg-[#20ba59] text-white py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm shadow-xs transition flex items-center justify-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-800"
              >
                <MessageCircle size={15} className="fill-current" />
                <span>Send via WhatsApp</span>
              </button>

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[44px] bg-amber-800 hover:bg-amber-900 text-white py-2.5 px-4 rounded-xl font-bold text-xs sm:text-sm shadow-xs transition flex items-center justify-center gap-2 disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-800"
              >
                <Send size={14} />
                <span>{submitting ? "Submitting..." : "Submit Online"}</span>
              </button>
            </div>
          </form>
        </div>

      </div>

      {/* Confirmation Modal */}
      {submittedId && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-black/50 backdrop-blur-xs" onClick={() => setSubmittedId(null)} />
          <div className="relative bg-white w-full max-w-sm rounded-2xl shadow-xl p-6 z-10 text-center animate-in fade-in zoom-in-95">
            <div className="w-12 h-12 bg-green-100 text-green-700 rounded-full flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 size={24} />
            </div>
            <h3 className="text-xl font-bold text-gray-900">Request Received!</h3>
            <p className="text-xs font-mono font-bold text-amber-800 mt-1">
              Ref #{submittedId}
            </p>
            <p className="text-xs text-gray-600 mt-2">
              Thank you, <strong>{formData.fullName}</strong>. We will review your custom {formData.furnitureType} specifications and contact you shortly.
            </p>

            <div className="mt-5 flex flex-col gap-2">
              <button
                onClick={handleWhatsAppSubmit}
                className="w-full bg-[#25D366] hover:bg-[#20ba59] text-white py-2.5 rounded-xl font-bold text-xs flex items-center justify-center gap-2 shadow-xs"
              >
                <MessageCircle size={15} className="fill-current" />
                Chat on WhatsApp Directly
              </button>
              <button
                onClick={() => setSubmittedId(null)}
                className="w-full bg-gray-100 hover:bg-gray-200 text-gray-800 py-2 rounded-xl font-semibold text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
