"use client";

import React, { useState, useEffect, Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Check,
  Upload,
  MessageCircle,
  Plus,
  Minus,
  HelpCircle,
  X,
  ImageIcon,
  ShieldCheck,
  ShoppingBag,
  ExternalLink,
  Lock,
  User,
  Mail,
  Phone,
  AlertCircle,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import { SITE_CONFIG } from "@/config/site.config";
import { PetalButton } from "@/components/primitives/PetalButton";
import { triggerGrandPetalShower } from "@/components/primitives/PetalBurst";
import { api, getCustomerUser, saveCustomerOrderId, saveLocalBooking, getCustomerOrderIds } from "@/services/api";
import { MOCK_GALLERY } from "@/data/mockData";

export interface UploadedImage {
  url: string;
  name: string;
}

interface BookingFormState {
  // Step 1
  name: string;
  phone: string;
  email: string;
  city: string;
  venue: string;
  date: string;
  // Step 2
  occasion: string;
  customOccasion: string;
  // Step 3
  serviceType: "full_service" | "diy";
  // Step 4
  plateCount: number;
  plateTypes: string[];
  stageRequired: boolean;
  // Step 5
  themeColor: string;
  specialNotes: string;
  deityTheme: string;
  uploadedImages: UploadedImage[];
  // Step 6
  budgetEstimate: string;
}

const INITIAL_STATE: BookingFormState = {
  name: "",
  phone: "",
  email: "",
  city: "Chennai",
  venue: "",
  date: "",
  occasion: "puberty",
  customOccasion: "",
  serviceType: "full_service",
  plateCount: 5,
  plateTypes: ["fruits", "flowers"],
  stageRequired: false,
  themeColor: "",
  specialNotes: "",
  deityTheme: "",
  uploadedImages: [],
  budgetEstimate: "Formal Quote on Review",
};

function PlatePlannerInner() {
  const { language, t } = useLanguage();
  const searchParams = useSearchParams();
  const templateParam = searchParams.get("template");
  const occasionParam = searchParams.get("occasion");
  const imgParam = searchParams.get("img");
  const titleParam = searchParams.get("title");

  const [selectedTemplate, setSelectedTemplate] = useState<{
    id: string;
    title: string;
    image: string;
    occasion?: string;
  } | null>(null);

  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState<BookingFormState>(INITIAL_STATE);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [step1Attempted, setStep1Attempted] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [bookingReference, setBookingReference] = useState<string>("");
  const [shopPreference, setShopPreference] = useState<"now" | "later" | null>(null);
  const [hasExistingOrders, setHasExistingOrders] = useState(false);

  // Auth gating modal states (triggered if user not signed in when ordering)
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authMode, setAuthMode] = useState<"register" | "login">("register");
  const [authIdentifier, setAuthIdentifier] = useState("");
  const [authFullName, setAuthFullName] = useState("");
  const [authPhone, setAuthPhone] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authError, setAuthError] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(false);

  // Sync template from URL query params (e.g. from /gallery "Plan one like this")
  useEffect(() => {
    if (templateParam || imgParam) {
      const match = templateParam ? MOCK_GALLERY.find((item) => item.id === templateParam) : null;
      const img = imgParam || match?.imageUrl || "";
      const title = titleParam || match?.title || "Custom Ceremonial Plating";
      const occ = occasionParam || match?.occasion || undefined;

      setSelectedTemplate({
        id: templateParam || "custom-gallery",
        title,
        image: img,
        occasion: occ,
      });

      if (occ) {
        setFormData((prev) => ({
          ...prev,
          occasion: occ,
        }));
      }
    }
  }, [templateParam, occasionParam, imgParam, titleParam]);

  useEffect(() => {
    const ids = getCustomerOrderIds();
    if (ids.length > 0) {
      setHasExistingOrders(true);
    }
  }, []);

  // Pre-fill logged-in customer info
  useEffect(() => {
    const user = getCustomerUser();
    if (user) {
      const cleanUserPhone = user.phone ? user.phone.replace(/\D/g, "").slice(-10) : "";
      setFormData((prev) => ({
        ...prev,
        name: prev.name || user.full_name || user.username || "",
        email: prev.email || user.email || "",
        phone: prev.phone || cleanUserPhone,
      }));
    }
  }, []);

  // Current local YYYY-MM-DD deferred into effect to avoid SSR/prerender timestamp mismatch
  const [todayStr, setTodayStr] = useState<string>("");

  useEffect(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    setTodayStr(`${year}-${month}-${day}`);
  }, []);

  const isDateValid = Boolean(formData.date && (!todayStr || formData.date >= todayStr));
  const isPhoneValid = /^\d{10}$/.test(formData.phone);

  const isStep1Complete =
    formData.name.trim().length >= 2 &&
    isPhoneValid &&
    formData.city.trim().length > 0 &&
    isDateValid;

  const handleNextStep = () => {
    if (step === 1) {
      if (!isStep1Complete) {
        setStep1Attempted(true);
        return;
      }
    }
    setStep((prev) => prev + 1);
  };

  // Restore from localStorage
  useEffect(() => {
    const saved = localStorage.getItem("brb_plate_plan");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const restoredDate = parsed.date && parsed.date >= todayStr ? parsed.date : "";
        const rawDigits = typeof parsed.phone === "string" ? parsed.phone.replace(/\D/g, "") : "";
        const restoredPhone = rawDigits.length > 10 ? rawDigits.slice(-10) : rawDigits;
        setFormData((prev) => ({
          ...prev,
          ...parsed,
          phone: restoredPhone,
          date: restoredDate,
          uploadedImages: Array.isArray(parsed.uploadedImages) ? parsed.uploadedImages : [],
          themeColor: parsed.themeColor || (Array.isArray(parsed.themeColors) ? parsed.themeColors.join(", ") : ""),
        }));
      } catch {
        // ignore
      }
    }
  }, [todayStr]);

  // Save to localStorage on change
  useEffect(() => {
    try {
      localStorage.setItem("brb_plate_plan", JSON.stringify(formData));
    } catch {
      // ignore storage quota limit
    }
  }, [formData]);

  // Pricing: Quoted formally by BRB Decors artisans upon review based on plate count and fresh florals
  const quoteStatusStr = "Formal Quote on Review";

  const updateField = <K extends keyof BookingFormState>(field: K, val: BookingFormState[K]) => {
    setFormData((prev) => ({ ...prev, [field]: val }));
  };

  const togglePlateType = (type: string) => {
    const existing = formData.plateTypes;
    if (existing.includes(type)) {
      if (existing.length > 1) {
        updateField("plateTypes", existing.filter((t) => t !== type));
      }
    } else {
      updateField("plateTypes", [...existing, type]);
    }
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    const remainingSlots = 7 - formData.uploadedImages.length;
    if (remainingSlots <= 0) {
      setUploadError("You can upload a maximum of 7 inspiration photos.");
      return;
    }

    const selectedFiles = Array.from(files).slice(0, remainingSlots);
    setUploadingImages(true);
    setUploadError(null);

    const newImages: UploadedImage[] = [];

    for (const file of selectedFiles) {
      try {
        const uploaded = await api.uploadFile(file);
        newImages.push({
          url: uploaded.url,
          name: uploaded.filename || file.name,
        });
      } catch {
        const dataUrl = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
        newImages.push({
          url: dataUrl,
          name: file.name,
        });
      }
    }

    updateField("uploadedImages", [...formData.uploadedImages, ...newImages]);
    setUploadingImages(false);
    e.target.value = "";
  };

  const removeUploadedImage = (index: number) => {
    updateField(
      "uploadedImages",
      formData.uploadedImages.filter((_, i) => i !== index)
    );
  };

  const executeBookingOrder = async (custUser?: any) => {
    setSubmitting(true);
    const finalName = custUser?.full_name || formData.name || "Client";
    const finalPhone = custUser?.phone || formData.phone || "Not specified";
    const finalEmail = custUser?.email || formData.email || undefined;

    try {
      const inspirations = formData.uploadedImages.map((img, i) => ({
        type: "image",
        url: img.url,
        preview_title: img.name || `Client Inspiration #${i + 1}`,
      }));

      // If customer selected a gallery template, include it in inspirations so admin can see it
      if (selectedTemplate && !inspirations.some((insp) => insp.url === selectedTemplate.image)) {
        inspirations.unshift({
          type: "image",
          url: selectedTemplate.image,
          preview_title: `Selected Style: ${selectedTemplate.title}`,
        });
      }

      const orderNotes = [
        selectedTemplate ? `[Selected Gallery Style: ${selectedTemplate.title}]` : "",
        formData.specialNotes || "",
      ]
        .filter(Boolean)
        .join("\n");

      const res = await api.createBooking({
        customer_name: finalName,
        phone: finalPhone,
        email: finalEmail,
        city: formData.city,
        venue: formData.venue || undefined,
        function_date: formData.date || "Upcoming Auspicious Date",
        occasion: formData.occasion,
        custom_occasion: formData.customOccasion || undefined,
        service_type: formData.serviceType,
        plate_count: formData.plateCount,
        plate_types: formData.plateTypes,
        stage_required: formData.stageRequired,
        theme_colors: formData.themeColor.trim() ? [formData.themeColor.trim()] : [],
        notes: orderNotes,
        budget_range: "Formal Quote on Review (50% Advance to Confirm Slot, 50% Balance on Event Day)",
        inspirations,
      });
      setBookingReference(res.id);
      saveCustomerOrderId(res.id);
      saveLocalBooking(res);
    } catch (err) {
      console.warn("Could not post to backend API, using local reference:", err);
      const fallbackId = `BRB-${new Date().getFullYear()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
      setBookingReference(fallbackId);

      const fallbackInspirations = formData.uploadedImages.map((img, i) => ({
        type: "image",
        url: img.url,
        preview_title: img.name || `Inspiration #${i + 1}`,
      }));
      if (selectedTemplate && !fallbackInspirations.some((insp) => insp.url === selectedTemplate.image)) {
        fallbackInspirations.unshift({
          type: "image",
          url: selectedTemplate.image,
          preview_title: `Selected Style: ${selectedTemplate.title}`,
        });
      }

      const orderNotes = [
        selectedTemplate ? `[Selected Gallery Style: ${selectedTemplate.title}]` : "",
        formData.specialNotes || "",
      ]
        .filter(Boolean)
        .join("\n");

      const fallbackBooking: any = {
        id: fallbackId,
        customer_name: finalName,
        phone: finalPhone,
        email: finalEmail,
        city: formData.city,
        venue: formData.venue,
        function_date: formData.date || "Upcoming Auspicious Date",
        occasion: formData.occasion,
        custom_occasion: formData.customOccasion,
        service_type: formData.serviceType,
        plate_count: formData.plateCount,
        plate_types: formData.plateTypes,
        stage_required: formData.stageRequired,
        theme_colors: formData.themeColor.trim() ? [formData.themeColor.trim()] : [],
        notes: orderNotes,
        budget_range: "Formal Quote on Review (50% Advance to Confirm Slot, 50% Balance on Event Day)",
        status: "new",
        deposit_paid: false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        inspirations: fallbackInspirations,
      };
      saveLocalBooking(fallbackBooking);
      saveCustomerOrderId(fallbackId);
    } finally {
      setSubmitting(false);
      setIsSubmitted(true);
      triggerGrandPetalShower();
    }
  };

  const handleFinalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const customer = getCustomerUser();
    if (!customer) {
      // Pre-fill auth form fields from Step 1 inputs
      if (formData.name) setAuthFullName(formData.name);
      if (formData.phone) setAuthPhone(formData.phone);
      if (formData.email) {
        setAuthEmail(formData.email);
        setAuthIdentifier(formData.email);
      }
      setAuthError(null);
      setShowAuthModal(true);
      return;
    }
    await executeBookingOrder(customer);
  };

  const handleModalLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await api.customerLogin(authIdentifier, authEmail);
      setShowAuthModal(false);
      setFormData((prev) => ({
        ...prev,
        name: res.user.full_name || prev.name,
        email: res.user.email || prev.email,
        phone: res.user.phone || prev.phone,
      }));
      await executeBookingOrder(res.user);
    } catch (err: any) {
      setAuthError(err.message || "No account found matching this mobile number and email.");
    } finally {
      setAuthLoading(false);
    }
  };

  const handleModalRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authPhone.replace(/\D/g, "").length !== 10) {
      setAuthError(
        language === "ta"
          ? "சரியான 10 இலக்க கைபேசி எண்ணை உள்ளிடவும்."
          : "Please enter a valid 10-digit mobile number."
      );
      return;
    }
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await api.customerRegister({
        full_name: authFullName,
        phone: authPhone,
        email: authEmail,
      });
      setShowAuthModal(false);
      setFormData((prev) => ({
        ...prev,
        name: res.user.full_name || authFullName,
        email: res.user.email || authEmail,
        phone: res.user.phone || authPhone,
      }));
      await executeBookingOrder(res.user);
    } catch (err: any) {
      setAuthError(err.message || "Registration failed");
    } finally {
      setAuthLoading(false);
    }
  };

  const occasionsList = [
    {
      id: "puberty",
      label: language === "ta" ? "மஞ்சள் நீராட்டு விழா" : "Puberty Ceremony (Manjal Neerattu)",
      image: "/images/decor/sevvazhai_golden_lotus.jpg",
    },
    {
      id: "wedding",
      label: language === "ta" ? "திருமண சீர்வரிசை தட்டுகள்" : "Ceremonial Wedding Seer Varisai",
      image: "/images/decor/maappillai_penn_dolls_seer.jpg",
    },
    {
      id: "baby_shower",
      label: language === "ta" ? "வளைகாப்பு & சீமந்தம்" : "Valaikappu & Seemantham",
      image: "/images/decor/baby_footprint_mandarin_sugar.jpg",
    },
    {
      id: "housewarming",
      label: language === "ta" ? "புதுமனை புகுவிழா (கிரஹப்பிரவேசம்)" : "Housewarming (Grihapravesam)",
      image: "/images/decor/sacred_kalasam_ganesha_mandala.jpg",
    },
    {
      id: "birthday",
      label: language === "ta" ? "மணிவிழா / சஷ்டியப்தபூர்த்தி" : "Milestone Birthday / Sashtiapthapoorthi",
      image: "/images/decor/pathinaru_selvangal_coconuts.jpg",
    },
    {
      id: "other",
      label: language === "ta" ? "பிற பாரம்பரிய கொண்டாட்டங்கள்" : "Other Traditional Celebration",
      image: "/images/decor/pistachio_almond_floral_bouquet.jpg",
    },
  ];

  const currentOccasionObj =
    occasionsList.find((o) => o.id === formData.occasion) || occasionsList[0];

  const previewImage = selectedTemplate?.image || currentOccasionObj.image;
  const previewTitle = selectedTemplate?.title || currentOccasionObj.label;

  const whatsappInquiryUrl = `https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(
    `Vanakkam BRB Decors! I planned a ceremonial plate set on your website:\n\n` +
    `• Reference: ${bookingReference || "Pending"}\n` +
    `• Name: ${formData.name}\n` +
    `• Occasion: ${formData.occasion}\n` +
    `• Date: ${formData.date}\n` +
    `• Plates: ${formData.plateCount}\n` +
    `• Service: ${formData.serviceType === "full_service" ? "Full-Service (Products + Decoration)" : "Decoration Only (Customer Provides Products)"}\n` +
    `• Color Theme: ${formData.themeColor || "Open to recommendation"}\n` +
    (selectedTemplate ? `• Selected Gallery Style: ${selectedTemplate.title}\n` : "") +
    `• Inspiration Photos: ${formData.uploadedImages.length > 0 ? `${formData.uploadedImages.length} attached` : "None"}\n` +
    `• Pricing: Formal Quote Requested\n` +
    `• Payment Terms: 50% Advance to Lock Slot | 50% Balance on Event Day\n\n` +
    `Please let me know your availability and send the formal quote!`
  )}`;

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto mb-10 space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FFFDF9] border border-[#E8DAC8] text-xs font-semibold text-[#2F5D3A] uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5 text-[#E9A62B]" />
          <span>{language === "ta" ? "விழாத் தட்டு முன்பதிவு" : "Interactive Ceremonial Booking"}</span>
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-[#2B1A2E]">
          {language === "ta" ? "தட்டு திட்டமிடுதல்" : "The Plate Planner"}
        </h1>
        <p className="text-sm sm:text-base text-[#635166]">
          {language === "ta"
            ? "உங்கள் குடும்ப மரபுகளுக்கு ஏற்ப ஒவ்வொரு தட்டும் அமைக்கப்படுகிறது. படிப்படியாக உங்கள் தொகுப்பை உருவாக்குங்கள்."
            : "Every plate is arranged to match your family traditions. Build your set step-by-step."}
        </p>
      </div>

      {/* Existing Orders Quick Link Banner */}
      {hasExistingOrders && !isSubmitted && (
        <div className="max-w-4xl mx-auto mb-8 p-4 rounded-2xl bg-[#FFFDF9] border border-[#E4C580] flex flex-col sm:flex-row items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3 text-xs text-[#2B1A2E]">
            <div className="w-8 h-8 rounded-full bg-[#FAF3E7] border border-[#E4C580] flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4 text-[#2F5D3A]" />
            </div>
            <div>
              <span className="font-bold text-[#2B1A2E] block">
                {language === "ta"
                  ? "BRB Decors-இல் உங்கள் செயல்பாட்டில் உள்ள ஆர்டர்கள் உள்ளன"
                  : "You have active ceremonial orders with BRB Decors"}
              </span>
              <span className="text-[#635166] text-[11px]">
                {language === "ta"
                  ? "ஆர்டர் நிலையைக் கண்காணிக்கவும், மேற்கோள்களைப் பார்க்கவும் அல்லது முன்பதிவுகளை நிர்வகிக்கவும்."
                  : "Track review progress, view formal quotes, or manage your bookings anytime."}
              </span>
            </div>
          </div>
          <Link
            href="/my-orders"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#2F5D3A] hover:bg-[#214229] text-white text-xs font-semibold shadow-xs transition-colors shrink-0"
          >
            <span>{language === "ta" ? "எனது ஆர்டர்களைக் காண்க" : "View My Orders"}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      )}

      {isSubmitted ? (
        // Confirmation Screen with Petal Shower
        <div className="max-w-2xl mx-auto bg-[#FFFDF9] rounded-3xl border-2 border-[#E4C580] p-8 sm:p-14 text-center space-y-6 shadow-2xl animate-in zoom-in-95 duration-400">
          <div className="w-24 h-24 rounded-full bg-[#2F5D3A] text-white mx-auto flex items-center justify-center border-4 border-[#FFFDF9] shadow-xl">
            <Check className="w-12 h-12" />
          </div>

          <div className="space-y-1">
            <span className="text-xs font-bold uppercase tracking-widest text-[#E9A62B] block">
              {language === "ta" ? "உங்கள் தட்டுக் கனவு பெறப்பட்டது" : "Plate Dream Received"}
            </span>
            {bookingReference && (
              <span className="inline-block px-3 py-1 rounded-full bg-[#2F5D3A]/10 text-xs font-mono font-bold text-[#2F5D3A] border border-[#2F5D3A]/20">
                {language === "ta" ? `முன்பதிவு எண்: ${bookingReference}` : `Booking ID: ${bookingReference}`}
              </span>
            )}
          </div>

          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#2B1A2E]">
            {language === "ta"
              ? "உங்கள் தட்டு அலங்காரத் திட்டம் வெற்றிகரமாகப் பெறப்பட்டது!"
              : "Your Plate is on its Way to Being Planned!"}
          </h2>

          <p className="text-sm text-[#635166] leading-relaxed max-w-md mx-auto">
            {language === "ta" ? (
              <>
                வணக்கம் {formData.name || "மதிப்பிற்குரிய வாடிக்கையாளரே"}!{" "}
                <span className="font-semibold text-[#2B1A2E]">{formData.date || "உங்கள் மங்கல நன்னாளில்"}</span> நடைபெறும் விழாவிற்கு{" "}
                <span className="font-semibold text-[#2F5D3A]">{formData.plateCount} தட்டுகள்</span> அமைக்க உங்கள் கோரிக்கை பதிவு செய்யப்பட்டுள்ளது.
              </>
            ) : (
              <>
                Vanakkam {formData.name || "cherished client"}! We have recorded your ceremonial plating request for{" "}
                <span className="font-semibold text-[#2F5D3A]">{formData.plateCount} plates</span> on{" "}
                <span className="font-semibold text-[#2B1A2E]">{formData.date || "your auspicious date"}</span>.
              </>
            )}
          </p>

          <div className="p-5 rounded-2xl bg-[#FAF3E7] border border-[#E4C580] text-xs text-[#2B1A2E] space-y-3 text-left">
            <div className="flex justify-between items-center border-b border-[#E4C580]/60 pb-2">
              <span className="text-[#635166]">
                {language === "ta" ? "மேற்கோள் & கட்டண நிலை" : "Quotation & Payment Status"}
              </span>
              <span className="font-bold text-sm text-[#2F5D3A] inline-flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#E9A62B]" />
                <span>{language === "ta" ? "மேற்கோள் பரிசீலனையில் உள்ளது" : "Formal Quote in Review"}</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="p-3.5 rounded-xl bg-white/90 border border-[#2F5D3A]/20 shadow-sm">
                <span className="text-[10px] uppercase font-bold tracking-wider text-[#2F5D3A] block">
                  {language === "ta" ? "நிலை 1: 50% முன்பணம்" : "Stage 1: 50% Advance"}
                </span>
                <span className="font-serif text-sm font-bold text-[#2F5D3A] block mt-0.5">
                  {language === "ta" ? "தேதி உறுதி செய்த பின் அறிவிக்கப்படும்" : "Quoted upon Slot Review"}
                </span>
                <p className="text-[10px] text-[#635166] mt-1 leading-snug">
                  {language === "ta"
                    ? "தேதி உறுதிப்படுத்தப்பட்ட பிறகு கலைஞர் குழுவை ஒதுக்கச் செலுத்தப்படும்."
                    : "Paid to confirm date & lock decorator slot once slot availability is verified."}
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-white/90 border border-[#E4C580] shadow-sm">
                <span className="text-[10px] uppercase font-bold tracking-wider text-[#E9A62B] block">
                  {language === "ta" ? "நிலை 2: மீதி 50% தொகை" : "Stage 2: 50% Balance"}
                </span>
                <span className="font-serif text-sm font-bold text-[#2B1A2E] block mt-0.5">
                  {language === "ta" ? "விழா நாளில் செலுத்தலாம்" : "Payable on Event Day"}
                </span>
                <p className="text-[10px] text-[#635166] mt-1 leading-snug">
                  {language === "ta"
                    ? "விழா நாளில் அலங்காரப் பணிகள் முழுமையாக முடிந்த பிறகே மண்டபத்தில் செலுத்த வேண்டும்."
                    : "Payable at the mandapam / venue on the day of the event only after decoration work is completed."}
                </p>
              </div>
            </div>

            <div className="text-[11px] text-[#635166] pt-2 border-t border-[#E4C580]/40 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-[#2F5D3A] shrink-0 mt-0.5" />
              <span>
                {language === "ta" ? (
                  <>
                    <strong>கூடுதல் கட்டணமில்லை:</strong> நேரடி UPI (GPay/PhonePe/Paytm), வங்கிப் பரிமாற்றம் (NEFT/IMPS), அல்லது விழா இடத்தில் ரொக்கம்/UPI ஏற்கப்படுகிறது.
                  </>
                ) : (
                  <>
                    <strong>Zero Extra Charges:</strong> We accept direct UPI (GPay/PhonePe/Paytm), Bank Transfer (NEFT/IMPS), or On-Site Cash/UPI. No gateway surcharges or processing fees!
                  </>
                )}
              </span>
            </div>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/my-orders"
              className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-[#E9A62B] text-[#2B1A2E] font-bold text-xs flex items-center justify-center gap-2 shadow-md hover:bg-[#d8961f] transition-all"
            >
              <ShoppingBag className="w-4 h-4 text-[#2B1A2E]" />
              <span>{language === "ta" ? "எனது ஆர்டர்கள் & மேற்கோள்களைக் காண்க" : "View My Orders & Quotes"}</span>
            </Link>

            <a
              href={whatsappInquiryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto px-7 py-3.5 rounded-full bg-[#2F5D3A] text-[#FBF6EC] font-semibold text-xs flex items-center justify-center gap-2 shadow-md hover:bg-[#214229] transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#E9A62B]" />
              <span>{language === "ta" ? "வாட்ஸ்அப்பில் உரையாட" : "Chat on WhatsApp"}</span>
            </a>

            <Link
              href="/"
              className="w-full sm:w-auto px-5 py-3.5 rounded-full border border-[#E8DAC8] bg-[#FFFDF9] text-xs font-semibold text-[#2B1A2E] hover:bg-[#FAF3E7]"
            >
              {language === "ta" ? "முகப்புக்குத் திரும்பு" : "Back to Home"}
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          {/* Left Column: 6-Step Stepper Form */}
          <div className="lg:col-span-7 bg-[#FFFDF9] rounded-3xl p-6 sm:p-10 border border-[#E8DAC8] shadow-sm space-y-8">
            {/* Stepper Progress Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-[#635166]">
                <span>
                  {language === "ta" ? `படி ${step} / 6:` : `Step ${step} of 6:`}{" "}
                  <strong className="text-[#2F5D3A]">
                    {
                      (language === "ta"
                        ? [
                            "அடிப்படை விவரங்கள்",
                            "விழா வகை",
                            "சேவை விருப்பம்",
                            "தட்டுகள்",
                            "உங்கள் விருப்ப அலங்காரம்",
                            "இறுதிப் பார்வை",
                          ]
                        : [
                            "First, the basics",
                            "The occasion",
                            "Service preference",
                            "The plates",
                            "Make it yours",
                            "One last look",
                          ])[step - 1]
                    }
                  </strong>
                </span>
                <span>{Math.round((step / 6) * 100)}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#FAF3E7] overflow-hidden">
                <div
                  className="h-full bg-[#E9A62B] transition-all duration-400 ease-out"
                  style={{ width: `${(step / 6) * 100}%` }}
                />
              </div>
            </div>

            {/* Step 1: Who and When */}
            {step === 1 && (
              <div className="space-y-4">
                <h3 className="font-serif text-2xl font-bold text-[#2B1A2E]">
                  {language === "ta" ? "அடிப்படை விவரங்கள்" : "First, the Basics"}
                </h3>
                <p className="text-xs text-[#635166]">
                  {language === "ta"
                    ? "யாருக்காக இந்த விழா மற்றும் சுப முகூர்த்த நாள் எப்போது என்பதைப் பகிருங்கள்."
                    : "Let us know who we are honoring and when the auspicious muhurtham takes place."}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  <div>
                    <label className="block text-xs font-semibold text-[#2B1A2E] mb-1">
                      {language === "ta" ? "உங்கள் முழுப் பெயர்" : "Your Full Name"} <span className="text-[#A8232F]">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      placeholder={language === "ta" ? "உ.ம். எஸ். மீனாட்சி" : "e.g. S. Meenakshi"}
                      value={formData.name}
                      onChange={(e) => updateField("name", e.target.value)}
                      className={`w-full text-xs rounded-xl border p-3 text-[#2B1A2E] focus:outline-none transition-colors ${
                        step1Attempted && !formData.name.trim()
                          ? "border-[#A8232F] bg-[#FFF5F5] focus:border-[#A8232F]"
                          : "border-[#E8DAC8] bg-[#FAF5EE] focus:border-[#2F5D3A]"
                      }`}
                    />
                    {step1Attempted && !formData.name.trim() && (
                      <span className="text-[10px] text-[#A8232F] mt-1 block">
                        {language === "ta" ? "முழுப் பெயர் அவசியம்" : "Full name is required"}
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2B1A2E] mb-1">
                      {language === "ta" ? "வாட்ஸ்அப் தொலைபேசி எண்" : "WhatsApp Phone Number"} <span className="text-[#A8232F]">*</span>
                    </label>
                    <input
                      type="tel"
                      inputMode="numeric"
                      maxLength={10}
                      pattern="\d{10}"
                      required
                      value={formData.phone}
                      onChange={(e) =>
                        updateField("phone", e.target.value.replace(/\D/g, "").slice(0, 10))
                      }
                      className={`w-full text-xs rounded-xl border p-3 text-[#2B1A2E] focus:outline-none transition-colors ${
                        (step1Attempted && !isPhoneValid) || (formData.phone.length > 0 && !isPhoneValid)
                          ? "border-[#A8232F] bg-[#FFF5F5] focus:border-[#A8232F]"
                          : "border-[#E8DAC8] bg-[#FAF5EE] focus:border-[#2F5D3A]"
                      }`}
                    />
                    {(step1Attempted || formData.phone.length > 0) && !isPhoneValid && (
                      <span className="text-[10px] text-[#A8232F] mt-1 block">
                        {language === "ta"
                          ? "சரியான 10 இலக்க கைபேசி எண்ணை மட்டும் உள்ளிடவும்"
                          : "Please enter a valid 10-digit mobile number (numbers only)"}
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2B1A2E] mb-1">
                      {language === "ta" ? "ஊர் / மாவட்டம் (தமிழ்நாடு)" : "City / Location in Tamil Nadu"} <span className="text-[#A8232F]">*</span>
                    </label>
                    <select
                      value={formData.city}
                      onChange={(e) => updateField("city", e.target.value)}
                      className="w-full text-xs rounded-xl border border-[#E8DAC8] bg-[#FAF5EE] p-3 text-[#2B1A2E] focus:outline-none focus:border-[#2F5D3A]"
                    >
                      <option value="Chennai">{language === "ta" ? "சென்னை" : "Chennai"}</option>
                      <option value="Madurai">{language === "ta" ? "மதுரை" : "Madurai"}</option>
                      <option value="Coimbatore">{language === "ta" ? "கோயம்புத்தூர்" : "Coimbatore"}</option>
                      <option value="Tiruchirappalli">{language === "ta" ? "திருச்சிராப்பள்ளி (திருச்சி)" : "Tiruchirappalli (Trichy)"}</option>
                      <option value="Salem">{language === "ta" ? "சேலம்" : "Salem"}</option>
                      <option value="Tirunelveli">{language === "ta" ? "திருநெல்வேலி" : "Tirunelveli"}</option>
                      <option value="Other">{language === "ta" ? "பிற தமிழ்நாடு மாவட்டம்" : "Other Tamil Nadu District"}</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-[#2B1A2E] mb-1">
                      {language === "ta" ? "விழா தேதி" : "Function Date"} <span className="text-[#A8232F]">*</span>
                    </label>
                    <input
                      type="date"
                      required
                      min={todayStr || undefined}
                      value={formData.date}
                      onChange={(e) => updateField("date", e.target.value)}
                      className={`w-full text-xs rounded-xl border p-3 text-[#2B1A2E] focus:outline-none transition-colors ${
                        (step1Attempted && !formData.date.trim()) || (formData.date && todayStr && formData.date < todayStr)
                          ? "border-[#A8232F] bg-[#FFF5F5] focus:border-[#A8232F]"
                          : "border-[#E8DAC8] bg-[#FAF5EE] focus:border-[#2F5D3A]"
                      }`}
                    />
                    {step1Attempted && !formData.date.trim() && (
                      <span className="text-[10px] text-[#A8232F] mt-1 block">
                        {language === "ta" ? "விழா தேதி அவசியம்" : "Function date is required"}
                      </span>
                    )}
                    {formData.date && todayStr && formData.date < todayStr && (
                      <span className="text-[10px] text-[#A8232F] mt-1 block">
                        {language === "ta"
                          ? "கடந்த தேதிகளைத் தேர்வு செய்ய முடியாது. இன்று அல்லது எதிர்கால தேதியைத் தேர்வு செய்யவும்."
                          : "Past dates cannot be selected. Please choose today or a future date."}
                      </span>
                    )}
                  </div>


                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-[#2B1A2E] mb-1">
                      {language === "ta" ? "மண்டபம் / இடம் (விருப்பம்)" : "Venue / Mandapam Name (Optional)"}
                    </label>
                    <input
                      type="text"
                      placeholder={language === "ta" ? "உ.ம். மண்டபத்தின் பெயர்" : "e.g. Mayor Ramanathan Chettiar Hall, MRC Nagar"}
                      value={formData.venue}
                      onChange={(e) => updateField("venue", e.target.value)}
                      className="w-full text-xs rounded-xl border border-[#E8DAC8] bg-[#FAF5EE] p-3 text-[#2B1A2E] focus:outline-none focus:border-[#2F5D3A]"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: The Occasion */}
            {step === 2 && (
              <div className="space-y-4">
                <h3 className="font-serif text-2xl font-bold text-[#2B1A2E]">
                  {language === "ta" ? "விழாவைத் தேர்ந்தெடுக்கவும்" : "Select the Ceremony"}
                </h3>
                <p className="text-xs text-[#635166]">
                  {language === "ta"
                    ? "ஒவ்வொரு விழாவிற்கும் தனித்துவமான மங்கலப் பொருட்கள் (மஞ்சள், வளையல், தேங்காய், வெள்ளிப் பொருட்கள்) தேவைப்படுகின்றன."
                    : "Different celebrations call for different auspicious elements (turmeric roots, bangles, coconuts, or silver motifs)."}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {occasionsList.map((occ) => {
                    const isSelected = formData.occasion === occ.id;
                    return (
                      <div
                        key={occ.id}
                        onClick={() => updateField("occasion", occ.id)}
                        className={`cursor-pointer p-4 rounded-2xl border flex items-center gap-3 transition-all ${
                          isSelected
                            ? "bg-[#FAF3E7] border-[#2F5D3A] shadow-sm font-semibold"
                            : "bg-[#FFFDF9] border-[#E8DAC8] hover:bg-[#FAF5EE]"
                        }`}
                      >
                        <div className="relative w-12 h-12 rounded-full overflow-hidden shrink-0 border border-[#E4C580]">
                          <Image src={occ.image} alt={occ.label} fill className="object-cover" />
                        </div>
                        <span className="text-xs text-[#2B1A2E] leading-snug">{occ.label}</span>
                      </div>
                    );
                  })}
                </div>

                {formData.occasion === "other" && (
                  <div className="pt-2">
                    <label className="block text-xs font-semibold text-[#2B1A2E] mb-1">
                      {language === "ta" ? "விழாவைக் குறிப்பிடவும்" : "Specify Celebration"}
                    </label>
                    <input
                      type="text"
                      placeholder={language === "ta" ? "உ.ம். ஆயுஷ்ய ஹோமம் / உபநயனம்" : "e.g. Ayushya Homam / Upanayanam"}
                      value={formData.customOccasion}
                      onChange={(e) => updateField("customOccasion", e.target.value)}
                      className="w-full text-xs rounded-xl border border-[#E8DAC8] bg-[#FAF5EE] p-3"
                    />
                  </div>
                )}
              </div>
            )}

            {/* Step 3: Service Type (Full-Service vs Decoration Only) */}
            {step === 3 && (
              <div className="space-y-4">
                <h3 className="font-serif text-2xl font-bold text-[#2B1A2E]">
                  {language === "ta" ? "அலங்கார சேவை வகையைத் தேர்வு செய்க" : "Select Decoration Service Type"}
                </h3>
                <p className="text-xs text-[#635166]">
                  {language === "ta"
                    ? "பொருட்கள் மற்றும் அலங்காரம் இரண்டையும் நாங்களே செய்ய வேண்டுமா அல்லது பொருட்களை நீங்கள் தந்து அலங்காரத்திற்கு மட்டும் கட்டணம் செலுத்த விரும்புகிறீர்களா?"
                    : "Choose whether you want BRB Decors to provide both the products and decoration, or prefer to supply the products yourself and pay only for our decoration work."}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                  {/* Option 1: Full-Service (Products + Decoration) */}
                  <div
                    onClick={() => updateField("serviceType", "full_service")}
                    className={`cursor-pointer p-6 rounded-2xl border-2 transition-all flex flex-col justify-between ${
                      formData.serviceType === "full_service"
                        ? "bg-[#FAF3E7] border-[#2F5D3A] shadow-md ring-1 ring-[#2F5D3A]"
                        : "bg-[#FFFDF9] border-[#E8DAC8] hover:border-[#2F5D3A]/50"
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#2F5D3A] bg-[#2F5D3A]/10 px-2.5 py-0.5 rounded-full">
                          {language === "ta" ? "முழு சேவை (பொருட்கள் + வேலை)" : "All-Inclusive (Products + Work)"}
                        </span>
                        {formData.serviceType === "full_service" && (
                          <span className="w-5 h-5 rounded-full bg-[#2F5D3A] text-white flex items-center justify-center text-xs">
                            ✓
                          </span>
                        )}
                      </div>
                      <div>
                        <h4 className="font-serif text-xl font-bold text-[#2B1A2E]">
                          {language === "ta" ? "முழு அலங்கார சேவை" : "Full-Service Decoration"}
                        </h4>
                        <p className="text-[11px] font-medium text-[#2F5D3A] mt-0.5">
                          {language === "ta"
                            ? "பொருட்கள் மற்றும் அலங்கார வேலை இரண்டிற்கும் கட்டணம்"
                            : "You pay for both products and decoration work"}
                        </p>
                      </div>
                      <p className="text-xs text-[#635166] leading-relaxed">
                        {language === "ta"
                          ? "புதிய பழங்கள், மலர்கள், இனிப்புகள், உலர் பழங்கள் மற்றும் பித்தளை தட்டுகளை எங்கள் குழு வாங்கி, நேர்த்தியாக அலங்கரித்து மண்டபத்தில் நேரில் வழங்குகிறது."
                          : "Our team procures all fresh fruits, flowers, sweets, dry fruits, and brass plates, then professionally styles each plate and delivers them directly to your mandapam or venue."}
                      </p>
                      <ul className="space-y-1.5 pt-2 border-t border-[#E8DAC8]/60 text-[11px] text-[#2B1A2E]">
                        <li className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-[#2F5D3A] shrink-0" />
                          <span>{language === "ta" ? "அனைத்துப் பொருட்களையும் BRB Decors வாங்கித் தரும்" : "BRB Decors purchases & supplies all materials"}</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-[#2F5D3A] shrink-0" />
                          <span>{language === "ta" ? "தட்டு அலங்காரம் & மண்டப விநியோகம்" : "Professional plate styling & venue delivery"}</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-[#2F5D3A] shrink-0" />
                          <span>{language === "ta" ? "உங்களுக்குக் கடை அலைச்சல் ஏதும் இல்லை" : "Zero shopping or preparation needed from you"}</span>
                        </li>
                      </ul>
                    </div>
                  </div>

                  {/* Option 2: Decoration Only (Customer Provides Products) */}
                  <div
                    onClick={() => updateField("serviceType", "diy")}
                    className={`cursor-pointer p-6 rounded-2xl border-2 transition-all flex flex-col justify-between ${
                      formData.serviceType === "diy"
                        ? "bg-[#FAF3E7] border-[#C88515] shadow-md ring-1 ring-[#C88515]"
                        : "bg-[#FFFDF9] border-[#E8DAC8] hover:border-[#C88515]/50"
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#C88515] bg-[#C88515]/10 px-2.5 py-0.5 rounded-full">
                          {language === "ta" ? "அலங்காரம் மட்டும் (பொருட்கள் உங்களுடையது)" : "Decoration Only (You Supply Items)"}
                        </span>
                        {formData.serviceType === "diy" && (
                          <span className="w-5 h-5 rounded-full bg-[#C88515] text-white flex items-center justify-center text-xs">
                            ✓
                          </span>
                        )}
                      </div>
                      <div>
                        <h4 className="font-serif text-xl font-bold text-[#2B1A2E]">
                          {language === "ta" ? "அலங்காரம் மட்டும்" : "Decoration Only"}
                        </h4>
                        <p className="text-[11px] font-medium text-[#C88515] mt-0.5">
                          {language === "ta" ? "அலங்கார வேலைக்கு மட்டுமே கட்டணம் செலுத்துவீர்கள்" : "You pay only for our decoration work"}
                        </p>
                      </div>
                      <p className="text-xs text-[#635166] leading-relaxed">
                        {language === "ta"
                          ? "பழங்கள், இனிப்புகள் மற்றும் தட்டுகளை நீங்களே வழங்குகிறீர்கள் — உங்கள் சொந்தப் பொருட்களையோ அல்லது 'Shop the Look' பக்கத்தில் உள்ள தள்ளுபடி கடைகளிலோ வாங்கலாம். எங்கள் கலைஞர்கள் அலங்காரத்தைச் செய்வார்கள்."
                          : "You supply the products (fruits, sweets, and plates) — using your own heirloom items, or buying from our recommended Amazon links and partner shops on 'Shop the Look' with BRB Decors discounts. Our decorators handle all the decoration work."}
                      </p>
                      <ul className="space-y-1.5 pt-2 border-t border-[#E8DAC8]/60 text-[11px] text-[#2B1A2E]">
                        <li className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-[#C88515] shrink-0" />
                          <span>{language === "ta" ? "அலங்கார வேலைக்கு மட்டுமே கட்டணம்" : "Pay only for decoration work (save on material markups)"}</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-[#C88515] shrink-0" />
                          <span>{language === "ta" ? "சொந்தப் பொருட்கள் அல்லது 'Shop the Look' வழியாக வாங்கலாம்" : "Provide your own items or buy via 'Shop the Look'"}</span>
                        </li>
                        <li className="flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-[#C88515] shrink-0" />
                          <span>{language === "ta" ? "BRB Decors உங்கள் தட்டுகளை அழகாக அலங்கரிக்கும்" : "BRB Decors expertly decorates and styles your plates"}</span>
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Decoration Only: Shop the Look Banner (Shop Now or Later) */}
                {formData.serviceType === "diy" && (
                  <div className="p-5 rounded-2xl bg-gradient-to-br from-[#FFFDF9] to-[#FAF3E7] border-2 border-[#E9A62B]/60 shadow-md space-y-3.5 animate-in fade-in slide-in-from-top-2">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#C88515] bg-[#C88515]/10 px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                            <ShoppingBag className="w-3.5 h-3.5" />
                            {language === "ta" ? "தட்டுகள் & பொருட்கள் பரிந்துரை" : "Curated DIY Trays & Materials"}
                          </span>
                          {shopPreference === "later" && (
                            <span className="text-[10px] font-semibold text-[#2F5D3A] bg-[#2F5D3A]/10 px-2 py-0.5 rounded-full">
                              {language === "ta" ? "✓ படி 6-க்காகச் சேமிக்கப்பட்டது" : "✓ Saved for Step 6 Review"}
                            </span>
                          )}
                        </div>
                        <h4 className="font-serif text-base font-bold text-[#2B1A2E]">
                          {language === "ta"
                            ? "பித்தளைத் தட்டுகள், சிலைகள் அல்லது அலங்காரக் கருவிகள் தேவையா?"
                            : "Need trays, brass plates, deity figurines, or craft tools?"}
                        </h4>
                        <p className="text-xs text-[#635166] leading-relaxed">
                          {language === "ta"
                            ? "இந்த ஆர்டருக்கான பொருட்களை நீங்கள் வழங்குகிறீர்கள். உங்கள் குடும்பத் தட்டுகளைப் பயன்படுத்தலாம் அல்லது 10–15% தள்ளுபடியுடன் Shop the Look தொகுப்பிலிருந்து வாங்கலாம்."
                            : "You supply the items for this order. You can use your family heirlooms, or source them from our curated Shop the Look collection with exclusive vendor discounts (10–15% off in Chennai, Madurai & Coimbatore)."}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <a
                        href="/shop"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#2F5D3A] text-white text-xs font-bold shadow-sm hover:bg-[#214229] transition-all hover:scale-[1.02] active:scale-[0.98]"
                      >
                        <ShoppingBag className="w-3.5 h-3.5 text-[#E9A62B]" />
                        <span>{language === "ta" ? "பொருட்களை இப்போது பார்க்க (புதிய தாவல்)" : "Shop the Look Now (Opens New Tab)"}</span>
                        <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                      </a>

                      <button
                        type="button"
                        onClick={() => setShopPreference("later")}
                        className={`px-4 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                          shopPreference === "later"
                            ? "bg-[#FAF3E7] text-[#2F5D3A] border-[#2F5D3A] ring-1 ring-[#2F5D3A]"
                            : "bg-white text-[#635166] border-[#E8DAC8] hover:border-[#2F5D3A]/50 hover:text-[#2B1A2E]"
                        }`}
                      >
                        {shopPreference === "later"
                          ? language === "ta"
                            ? "✓ படி 6-இல் நினைவூட்டல் அமைக்கப்பட்டது"
                            : "✓ Reminder set for Step 6"
                          : language === "ta"
                          ? "பிறகு வாங்குகிறேன் (படி 6-இல் நினைவூட்டு)"
                          : "Shop Later (Remind Me in Step 6)"}
                      </button>
                    </div>

                    {shopPreference === "later" && (
                      <div className="p-2.5 rounded-xl bg-[#2F5D3A]/10 border border-[#2F5D3A]/20 text-xs text-[#2F5D3A] font-medium flex items-center gap-2">
                        <Check className="w-4 h-4 shrink-0" />
                        <span>
                          {language === "ta"
                            ? "தேர்வு சேமிக்கப்பட்டது! இறுதிப் படி 6-இல் Shop the Look இணைப்பு காட்டப்படும்."
                            : "Choice saved! You can complete your plate design now. We will display the Shop the Look link on your final Step 6 review page."}
                        </span>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Step 4: The Plates Quantity & Types */}
            {step === 4 && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-serif text-2xl font-bold text-[#2B1A2E]">
                    {language === "ta" ? "தட்டுகள் & எண்ணிக்கை" : "The Plates & Quantities"}
                  </h3>
                  <p className="text-xs text-[#635166]">
                    {language === "ta"
                      ? "பாரம்பரிய சீர்வரிசையில் ஒற்றைப்படை எண்ணிக்கையில் (5, 7, 11, அல்லது 21 தட்டுகள்) அமைப்பது மங்கலமாகும்."
                      : "Traditional seer varisai typically consists of odd-numbered sets (5, 7, 11, or 21 plates)."}
                  </p>
                </div>

                {/* Plate Quantity Stepper */}
                <div className="p-4 rounded-2xl bg-[#FAF5EE] border border-[#E8DAC8] flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-[#2B1A2E] block">
                      {language === "ta" ? "தட்டுகளின் எண்ணிக்கை" : "Number of Plates"}
                    </span>
                    <span className="text-[11px] text-[#635166]">
                      {language === "ta"
                        ? "ஒற்றைப்படை எண்கள் (5, 7, 11, 21) மங்கலமானவை."
                        : "Odd counts (5, 7, 11, 21) are considered auspicious."}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => updateField("plateCount", Math.max(1, formData.plateCount - 1))}
                      className="w-9 h-9 rounded-full bg-[#FFFDF9] border border-[#E8DAC8] flex items-center justify-center hover:bg-[#E8DAC8]"
                    >
                      <Minus className="w-4 h-4 text-[#2B1A2E]" />
                    </button>
                    <span className="font-serif text-2xl font-bold text-[#2F5D3A] w-8 text-center">
                      {formData.plateCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateField("plateCount", formData.plateCount + 1)}
                      className="w-9 h-9 rounded-full bg-[#FFFDF9] border border-[#E8DAC8] flex items-center justify-center hover:bg-[#E8DAC8]"
                    >
                      <Plus className="w-4 h-4 text-[#2B1A2E]" />
                    </button>
                  </div>
                </div>

                {/* Plate Types Multi-select */}
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-[#2B1A2E]">
                    {language === "ta"
                      ? "தேவைப்படும் தட்டு வகைகள் (பொருத்தமான அனைத்தையும் தேர்வு செய்க)"
                      : "Types of Plates Desired (Select all that apply)"}
                  </label>
                  <div className="grid grid-cols-2 gap-2.5">
                    {[
                      { id: "fruits", label: language === "ta" ? "புதிய பழ மண்டலங்கள்" : "Fresh Fruit Mandalas" },
                      { id: "flowers", label: language === "ta" ? "மலர் மாலை & வளையங்கள்" : "Floral Garlands & Rings" },
                      { id: "sweets_dryfruits", label: language === "ta" ? "உலர் பழங்கள் & இனிப்புகள்" : "Dry Fruits & Confections" },
                      { id: "deity", label: language === "ta" ? "தெய்வ சிலை / கலசம்" : "Deity Figurine / Kalasam" },
                      { id: "baby_theme", label: language === "ta" ? "தொட்டில் / வடிவமைப்புத் தட்டு" : "Cradle / Cutout Theme" },
                    ].map((item) => {
                      const isChecked = formData.plateTypes.includes(item.id);
                      return (
                        <button
                          type="button"
                          key={item.id}
                          onClick={() => togglePlateType(item.id)}
                          className={`p-3 rounded-xl border text-xs font-medium text-left flex items-center justify-between transition-colors ${
                            isChecked
                              ? "bg-[#FAF3E7] border-[#2F5D3A] text-[#2F5D3A] font-semibold"
                              : "bg-[#FFFDF9] border-[#E8DAC8] text-[#635166]"
                          }`}
                        >
                          <span>{item.label}</span>
                          {isChecked && <Check className="w-3.5 h-3.5 text-[#2F5D3A]" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Stage Backdrop Toggle */}
                <div className="p-4 rounded-2xl bg-[#FFFDF9] border border-[#E8DAC8] flex items-center justify-between">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-[#2B1A2E] block">
                      {language === "ta" ? "விழா மேடை அலங்காரம் தேவையா?" : "Include Ceremonial Stage Backdrop?"}
                    </span>
                    <span className="text-[11px] text-[#635166]">
                      {language === "ta"
                        ? "வாழை மரம், சாமந்தி மாலைகள் & பித்தளை உருளிகள்."
                        : "Banana tree trunks, hanging marigold ropes & brass urlis."}
                    </span>
                  </div>

                  <input
                    type="checkbox"
                    checked={formData.stageRequired}
                    onChange={(e) => updateField("stageRequired", e.target.checked)}
                    className="w-5 h-5 accent-[#2F5D3A] rounded cursor-pointer"
                  />
                </div>
              </div>
            )}

            {/* Step 5: Make It Yours (Themes & Mood Board) */}
            {step === 5 && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-serif text-2xl font-bold text-[#2B1A2E]">
                    {language === "ta" ? "உங்கள் விருப்ப அலங்காரம்" : "Make It Yours"}
                  </h3>
                  <p className="text-xs text-[#635166]">
                    {language === "ta"
                      ? "மாதிரிப் புகைப்படங்களைப் பதிவேற்றவும், விருப்பமான வண்ணம் அல்லது தெய்வ சிலை தேவைகளைக் குறிப்பிடவும்."
                      : "Upload reference photos, mention an optional color palette, or note any special deity and brass requests."}
                  </p>
                </div>

                {/* Optional Color Theme Text Field */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-[#2B1A2E]">
                      {language === "ta" ? "விழா வண்ணத் தீம்" : "Ceremonial Color Theme"}
                    </label>
                    <span className="text-[11px] text-[#635166] font-normal italic">
                      {language === "ta" ? "விருப்பம்" : "Optional"}
                    </span>
                  </div>
                  <input
                    type="text"
                    placeholder={
                      language === "ta"
                        ? "உ.ம். பாரம்பரிய மஞ்சள் & பச்சை, இளஞ்சிவப்பு & தங்கம்"
                        : "e.g. Traditional Marigold & Green, Pastel Pink & Gold, or leave blank"
                    }
                    value={formData.themeColor}
                    onChange={(e) => updateField("themeColor", e.target.value)}
                    className="w-full text-xs rounded-xl border border-[#E8DAC8] bg-[#FAF5EE] p-3 text-[#2B1A2E] placeholder:text-[#635166]/60 focus:outline-none focus:border-[#2F5D3A]"
                  />
                  <p className="text-[11px] text-[#635166]">
                    {language === "ta"
                      ? "விருப்பமான வண்ணங்களைக் குறிப்பிடவும், அல்லது எங்கள் கலைஞர்கள் தேர்வு செய்ய வெறுமனே விடவும்."
                      : "Specify any preferred colors, or leave blank for our decorators to curate the palette."}
                  </p>
                </div>

                {/* Multi-Image Inspiration Uploader (up to 7 images) */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <label className="block text-xs font-semibold text-[#2B1A2E]">
                        {language === "ta" ? "மாதிரிப் புகைப்படங்கள்" : "Inspiration Photos"}
                      </label>
                      <p className="text-[11px] text-[#635166]">
                        {language === "ta"
                          ? "உங்களுக்குப் பிடித்த தட்டு அலங்காரப் புகைப்படங்களை இங்கே பதிவேற்றவும்."
                          : "Upload photos from Instagram, Pinterest, or your gallery showing plate styles you like."}
                      </p>
                    </div>
                    <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#FAF3E7] border border-[#E4C580] text-[#8C5D0B]">
                      {formData.uploadedImages.length} / 7
                    </span>
                  </div>

                  {/* Dropzone Upload Button */}
                  {formData.uploadedImages.length < 7 ? (
                    <label
                      className={`relative flex flex-col items-center justify-center p-6 border-2 border-dashed rounded-2xl cursor-pointer transition-all ${
                        uploadingImages
                          ? "border-[#2F5D3A] bg-[#2F5D3A]/5 cursor-wait"
                          : "border-[#E8DAC8] bg-[#FAF5EE]/60 hover:border-[#2F5D3A] hover:bg-[#FAF3E7]"
                      }`}
                    >
                      <input
                        type="file"
                        multiple
                        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
                        disabled={uploadingImages || formData.uploadedImages.length >= 7}
                        onChange={handleImageUpload}
                        className="sr-only"
                      />
                      <div className="w-10 h-10 rounded-full bg-white border border-[#E8DAC8] flex items-center justify-center text-[#2F5D3A] mb-2 shadow-xs">
                        <Upload className="w-5 h-5" />
                      </div>
                      <span className="text-xs font-semibold text-[#2B1A2E]">
                        {uploadingImages
                          ? language === "ta"
                            ? "புகைப்படங்கள் பதிவேற்றப்படுகின்றன..."
                            : "Uploading photos..."
                          : language === "ta"
                          ? "புகைப்படங்களைத் தேர்ந்தெடுக்க இங்கே கிளிக் செய்யவும்"
                          : "Click to browse or drag photos here"}
                      </span>
                      <span className="text-[11px] text-[#635166] mt-0.5">
                        {language === "ta"
                          ? `JPG, PNG, WebP • மேலும் ${7 - formData.uploadedImages.length} புகைப்படங்கள் வரை (தலா 10MB)`
                          : `JPG, PNG, WebP • Up to ${7 - formData.uploadedImages.length} more ${7 - formData.uploadedImages.length === 1 ? "photo" : "photos"} (Max 10MB each)`}
                      </span>
                    </label>
                  ) : (
                    <div className="p-3 rounded-xl bg-[#FAF3E7] border border-[#E8DAC8] text-center text-xs text-[#8C5D0B]">
                      {language === "ta"
                        ? "அதிகபட்சம் 7 புகைப்படங்கள் பதிவேற்றப்பட்டுள்ளன."
                        : "Maximum of 7 inspiration photos reached. Click × on any photo to remove it and upload a different one."}
                    </div>
                  )}

                  {uploadError && (
                    <p className="text-xs text-[#A8232F]">{uploadError}</p>
                  )}

                  {/* Uploaded Thumbnails Grid */}
                  {formData.uploadedImages.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                      {formData.uploadedImages.map((img, idx) => (
                        <div
                          key={idx}
                          className="group relative rounded-xl overflow-hidden border border-[#E8DAC8] bg-white shadow-xs aspect-square"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={img.url}
                            alt={img.name || `Inspiration ${idx + 1}`}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                          <span className="absolute bottom-1.5 left-1.5 px-2 py-0.5 rounded-md bg-black/65 text-[10px] text-white font-semibold">
                            {language === "ta" ? `படம் #${idx + 1}` : `Photo #${idx + 1}`}
                          </span>
                          <button
                            type="button"
                            onClick={() => removeUploadedImage(idx)}
                            title="Remove photo"
                            className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/60 hover:bg-[#A8232F] text-white text-xs flex items-center justify-center transition-colors shadow-xs"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Special Requests */}
                <div>
                  <label className="block text-xs font-semibold text-[#2B1A2E] mb-1">
                    {language === "ta" ? "சிறப்புக் குறிப்புகள் அல்லது தெய்வ சிலை தேவைகள்" : "Special Notes or Deity Requests"}
                  </label>
                  <textarea
                    rows={3}
                    placeholder={
                      language === "ta"
                        ? "உ.ம். காமதேனு பித்தளை சிலை மற்றும் கூடுதல் மல்லிகை சரங்கள் சேர்க்கவும்."
                        : "e.g. Please include Kamadhenu brass statue and extra jasmine strands."
                    }
                    value={formData.specialNotes}
                    onChange={(e) => updateField("specialNotes", e.target.value)}
                    className="w-full text-xs rounded-xl border border-[#E8DAC8] bg-[#FAF5EE] p-3 text-[#2B1A2E]"
                  />
                </div>
              </div>
            )}

            {/* Step 6: Review & Send */}
            {step === 6 && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-serif text-2xl font-bold text-[#2B1A2E]">
                    {language === "ta" ? "இறுதிப் பார்வை" : "One Last Look"}
                  </h3>
                  <p className="text-xs text-[#635166]">
                    {language === "ta"
                      ? "உங்கள் கோரிக்கையை எங்கள் அலங்கார ஸ்டுடியோவிற்கு அனுப்பும் முன் விவரங்களைச் சரிபார்க்கவும்."
                      : "Review your ceremonial summary before sending your plate dream to our decor studio."}
                  </p>
                </div>

                {/* Summary Table */}
                <div className="p-6 rounded-2xl bg-[#FAF5EE] border border-[#E8DAC8] space-y-3 text-xs">
                  <div className="flex justify-between border-b border-[#E8DAC8]/60 pb-2">
                    <span className="text-[#635166]">{language === "ta" ? "விழா நாயகர் / பெயர்" : "Host Name"}</span>
                    <span className="font-semibold text-[#2B1A2E]">{formData.name || "—"}</span>
                  </div>
                  <div className="flex justify-between border-b border-[#E8DAC8]/60 pb-2">
                    <span className="text-[#635166]">{language === "ta" ? "விழா வகை" : "Occasion"}</span>
                    <span className="font-semibold text-[#2B1A2E] capitalize">
                      {formData.occasion.replace("_", " ")}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-[#E8DAC8]/60 pb-2">
                    <span className="text-[#635166]">{language === "ta" ? "தேதி & ஊர்" : "Date & City"}</span>
                    <span className="font-semibold text-[#2B1A2E]">
                      {formData.date || "TBD"} ({formData.city})
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-[#E8DAC8]/60 pb-2">
                    <span className="text-[#635166]">{language === "ta" ? "சேவை விருப்பம்" : "Service Preference"}</span>
                    <span className="font-semibold text-[#2F5D3A]">
                      {formData.serviceType === "full_service"
                        ? language === "ta"
                          ? "முழு சேவை (பொருட்கள் + அலங்காரம்)"
                          : "Full-Service (Products + Decoration)"
                        : language === "ta"
                        ? "அலங்காரம் மட்டும் (பொருட்கள் உங்களுடையது)"
                        : "Decoration Only (Customer Provides Products)"}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-[#E8DAC8]/60 pb-2">
                    <span className="text-[#635166]">{language === "ta" ? "தட்டுகள் எண்ணிக்கை" : "Plates Configured"}</span>
                    <span className="font-semibold text-[#2B1A2E]">
                      {language === "ta" ? `${formData.plateCount} அலங்காரத் தட்டுகள்` : `${formData.plateCount} Decorative Thaalams`}
                    </span>
                  </div>
                  <div className="flex justify-between border-b border-[#E8DAC8]/60 pb-2">
                    <span className="text-[#635166]">{language === "ta" ? "வண்ணத் தீம்" : "Color Theme"}</span>
                    <span className="font-semibold text-[#2B1A2E]">
                      {formData.themeColor || (language === "ta" ? "கலைஞர் தேர்வு" : "Decorator's choice")}
                    </span>
                  </div>
                  {formData.uploadedImages.length > 0 && (
                    <div className="border-b border-[#E8DAC8]/60 pb-2 space-y-2">
                      <div className="flex justify-between">
                        <span className="text-[#635166]">{language === "ta" ? "மாதிரிப் புகைப்படங்கள்" : "Inspiration Photos"}</span>
                        <span className="font-semibold text-[#2F5D3A]">
                          {language === "ta" ? `${formData.uploadedImages.length} இணைக்கப்பட்டது` : `${formData.uploadedImages.length} attached`}
                        </span>
                      </div>
                      <div className="flex gap-2 overflow-x-auto py-1">
                        {formData.uploadedImages.map((img, i) => (
                          <div key={i} className="w-12 h-12 rounded-lg overflow-hidden border border-[#E8DAC8] shrink-0">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={img.url} alt={img.name} className="w-full h-full object-cover" />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <div className="flex justify-between items-center pt-1 border-t border-[#E8DAC8]/60 mt-1">
                    <span className="text-[#2B1A2E] font-bold text-sm">
                      {language === "ta" ? "கட்டண மதிப்பீடு" : "Pricing Calculation"}
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF3E7] text-xs font-serif font-bold text-[#2F5D3A] border border-[#E4C580]">
                      <Sparkles className="w-3.5 h-3.5 text-[#E9A62B]" />
                      <span>{language === "ta" ? "பரிசீலனைக்குப் பின் மேற்கோள்" : "Formal Quote on Review"}</span>
                    </span>
                  </div>
                </div>

                {/* 50% Advance & 50% Event Day Balance Card */}
                <div className="p-5 rounded-2xl bg-gradient-to-br from-[#FFFDF9] to-[#FAF3E7] border-2 border-[#E4C580] space-y-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-7 h-7 rounded-full bg-[#2F5D3A] text-[#FBF6EC] flex items-center justify-center font-bold text-xs shrink-0 shadow-sm">
                      50
                    </div>
                    <div>
                      <h4 className="font-serif text-sm font-bold text-[#2B1A2E]">
                        {language === "ta" ? "வெளிப்படையான 2-கட்ட கட்டண முறை" : "Transparent 2-Stage Payment Structure"}
                      </h4>
                      <p className="text-[11px] text-[#635166]">
                        {language === "ta"
                          ? "50% முன்பணம் தேதியை உறுதிப்படுத்த, மீதி 50% விழா நாளில் அலங்காரம் முடிந்த பிறகு."
                          : "50% Advance to confirm your slot, 50% Balance on event day after setup."}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {/* Stage 1: 50% Advance */}
                    <div className="p-3.5 rounded-xl bg-white border border-[#2F5D3A]/30 shadow-sm space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#2F5D3A]">
                          {language === "ta" ? "1. முன்பணம் (50%)" : "1. Advance (50%)"}
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#2F5D3A]/10 text-[#2F5D3A]">
                          {language === "ta" ? "தேதியை உறுதிப்படுத்த" : "To Confirm Slot"}
                        </span>
                      </div>
                      <div className="font-serif text-base font-bold text-[#2F5D3A]">
                        {language === "ta" ? "மேற்கோளில் 50%" : "50% of Formal Quote"}
                      </div>
                      <p className="text-[11px] text-[#635166] leading-relaxed">
                        {language === "ta"
                          ? "முகூர்த்த தேதி உறுதி செய்யப்பட்ட பின் செலுத்தப்படும். கலைஞர்களை ஒதுக்க இது உதவும்."
                          : "Paid after our team verifies muhurtham slot availability. Reserves the lead decorator and begins artisan prep."}
                      </p>
                    </div>

                    {/* Stage 2: 50% Balance */}
                    <div className="p-3.5 rounded-xl bg-white border border-[#E4C580] shadow-sm space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#E9A62B]">
                          {language === "ta" ? "2. மீதித் தொகை (50%)" : "2. Balance (50%)"}
                        </span>
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#FAF3E7] text-[#976008]">
                          {language === "ta" ? "விழா நாளில்" : "On Event Day"}
                        </span>
                      </div>
                      <div className="font-serif text-base font-bold text-[#2B1A2E]">
                        {language === "ta" ? "விழா நாளில் 50%" : "50% on Event Day"}
                      </div>
                      <p className="text-[11px] text-[#635166] leading-relaxed">
                        {language === "ta" ? (
                          <>
                            அனைத்து அலங்காரப் பணிகளும் முழுமையாக முடிந்த <strong>பிறகே</strong> மண்டபத்தில் செலுத்த வேண்டும்.
                          </>
                        ) : (
                          <>
                            Payable at the mandapam / venue on the day of the event <strong>only after</strong> all plate decoration work is fully completed.
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Zero Extra Surcharge Guarantee */}
                  <div className="p-3 rounded-xl bg-[#2F5D3A]/5 border border-[#2F5D3A]/15 text-[11px] text-[#2B1A2E] space-y-1">
                    <div className="flex items-center gap-1.5 font-semibold text-[#2F5D3A]">
                      <ShieldCheck className="w-4 h-4 text-[#2F5D3A]" />
                      <span>{language === "ta" ? "கூடுதல் கட்டணங்கள் இல்லை (0% சேவைக் கட்டணம்)" : "Zero Extra Charges (0% Processing Fees)"}</span>
                    </div>
                    <p className="text-[#635166] leading-relaxed">
                      {language === "ta"
                        ? "கூடுதல் 2–3% கட்டணம் கிடையாது. நேரடி UPI (GPay, PhonePe, Paytm), வங்கிப் பரிமாற்றம் (NEFT / IMPS), அல்லது விழா நாளில் ரொக்கம் / UPI மூலம் செலுத்தலாம்."
                        : "We do not charge 2% – 3% gateway convenience fees. You can pay via Direct UPI (GPay, PhonePe, Paytm), Direct Bank Transfer (NEFT / IMPS), or On-Site Cash / UPI on the event day."}
                    </p>
                  </div>
                </div>

                {/* Step 6: Shop the Look Banner for Decoration Only */}
                {formData.serviceType === "diy" && (
                  <div className="p-5 rounded-2xl bg-gradient-to-br from-[#FFFDF9] to-[#FAF3E7] border-2 border-[#C88515] space-y-3.5 shadow-md animate-in fade-in">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-[10px] font-bold uppercase tracking-wider text-[#C88515] bg-[#C88515]/10 px-2.5 py-0.5 rounded-full flex items-center gap-1.5">
                            <ShoppingBag className="w-3.5 h-3.5" />
                            {language === "ta" ? "நினைவூட்டல்: அலங்காரம் மட்டும்" : "Reminder: Decoration Only Selected"}
                          </span>
                          <span className="text-[10px] font-semibold text-[#2F5D3A] bg-[#2F5D3A]/10 px-2 py-0.5 rounded-full">
                            {language === "ta" ? "பொருட்கள் வாடிக்கையாளருடையது" : "Customer Supplies Materials"}
                          </span>
                        </div>
                        <h4 className="font-serif text-base font-bold text-[#2B1A2E]">
                          {language === "ta"
                            ? "உங்கள் தட்டுகள், பித்தளைப் பொருட்கள் & சிலைகளைத் தயாராக வைத்திருக்கிறீர்களா?"
                            : "Ready to arrange your plates, brass trays & figurines?"}
                        </h4>
                        <p className="text-xs text-[#635166] leading-relaxed">
                          {language === "ta"
                            ? "அலங்காரம் மட்டும் தேர்வு செய்துள்ளதால், விழாவிற்கு முன் தேவையான பித்தளைத் தட்டுகள், பழங்கள் மற்றும் மலர்களைத் தயாராக வைத்திருக்கவும். எங்களின் Shop the Look பக்கத்தில் தள்ளுபடி கடைகளைப் பார்க்கவும்."
                            : "As you selected Decoration Only, please ensure your brass trays, fresh fruits, flowers, or deity figurines are ready before the ceremony date. Visit our curated Shop the Look collection for recommended links and exclusive 10–15% partner store discounts across Tamil Nadu."}
                        </p>
                      </div>
                    </div>

                    <div className="pt-1 flex flex-wrap items-center gap-3">
                      <a
                        href="/shop"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#C88515] text-white text-xs font-bold shadow-md hover:bg-[#a56b0c] transition-all hover:scale-[1.02] active:scale-[0.98]"
                      >
                        <ShoppingBag className="w-4 h-4" />
                        <span>{language === "ta" ? "பொருட்களைப் பார்க்க (Shop the Look) ➔" : "Browse & Shop the Look ➔"}</span>
                        <ExternalLink className="w-3.5 h-3.5 opacity-80" />
                      </a>
                      <span className="text-[11px] text-[#635166]">
                        {language === "ta"
                          ? "(புதிய தாவலில் திறக்கும் — உங்கள் திட்ட விவரங்கள் சேமிக்கப்பட்டிருக்கும்)"
                          : "(Opens in a new tab — your plan details will remain saved)"}
                      </span>
                    </div>
                  </div>
                )}

                <div className="p-3.5 rounded-2xl bg-[#FFFDF9] border border-[#E8DAC8] text-[11px] text-[#635166]">
                  {language === "ta" ? (
                    <>
                      💡 <strong>இப்போது எந்தக் கட்டணமும் வசூலிக்கப்படாது.</strong> உங்கள் விவரங்களைச் சமர்ப்பிக்கவும்; முதலில் சுப முகூர்த்த தேதியை உறுதிப்படுத்துவோம்.
                    </>
                  ) : (
                    <>
                      💡 <strong>No payment is taken right now.</strong> Click below to submit your details and request this slot. We will confirm auspicious slot availability with you first.
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Stepper Navigation Buttons */}
            <div className="pt-4 border-t border-[#F4EDE0] space-y-2">
              <div className="flex items-center justify-between">
                {step > 1 ? (
                  <button
                    type="button"
                    onClick={() => setStep(step - 1)}
                    className="px-5 py-2.5 rounded-full border border-[#E8DAC8] text-xs font-semibold text-[#2B1A2E] hover:bg-[#FAF3E7] flex items-center gap-2"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>{language === "ta" ? "முந்தையது" : "Previous"}</span>
                  </button>
                ) : (
                  <div />
                )}

                {step < 6 ? (
                  <PetalButton
                    onClick={handleNextStep}
                    disabled={step === 1 && !isStep1Complete}
                    size="md"
                    variant="primary"
                    icon={<ArrowRight className="w-3.5 h-3.5" />}
                  >
                    {language === "ta" ? "அடுத்த படிக்குச் செல்ல" : "Continue to Next Step"}
                  </PetalButton>
                ) : (
                  <PetalButton
                    onClick={handleFinalSubmit}
                    disabled={submitting}
                    size="lg"
                    variant="primary"
                    icon={<Sparkles className="w-4 h-4" />}
                  >
                    {submitting
                      ? language === "ta"
                        ? "சமர்ப்பிக்கப்படுகிறது..."
                        : "Arranging & Submitting..."
                      : language === "ta"
                      ? "என் தட்டுத் திட்டத்தை அனுப்புக"
                      : "Send My Plate Dream"}
                  </PetalButton>
                )}
              </div>

              {step === 1 && !isStep1Complete && (
                <p className="text-right text-[11px] text-[#A8232F] italic">
                  {language === "ta"
                    ? "* அடுத்த படிக்குச் செல்ல பெயர், 10 இலக்க வாட்ஸ்அப் எண் மற்றும் விழா தேதியை நிரப்பவும்."
                    : "* Please fill in your name, 10-digit WhatsApp number, and function date to continue to the next step."}
                </p>
              )}
            </div>
          </div>

          {/* Right Column: Live 3D Interactive Thaalam Stage */}
          <div className="lg:col-span-5 sticky top-28 space-y-6">
            <div className="bg-[#FFFDF9] rounded-3xl p-6 sm:p-8 border-2 border-[#E4C580] shadow-xl text-center space-y-4">
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#E9A62B]">
                {language === "ta" ? "நேரடி தட்டு முன்னோட்டம்" : "Live Thaalam Preview"}
              </span>

              {/* 3D Round Plate Frame with Visual Rims & Continuous Subtle Motion */}
              <div className="relative w-64 h-64 sm:w-72 sm:h-72 mx-auto rounded-full border-4 border-[#E4C580] p-3 shadow-2xl bg-gradient-to-br from-[#FFFDF9] to-[#FAF3E7] flex items-center justify-center">
                {/* Visual Stacked Plates Backing based on plateCount */}
                {[...Array(Math.min(5, Math.max(1, formData.plateCount)))].map((_, i) => (
                  <div
                    key={i}
                    className="absolute inset-0 rounded-full border-2 border-[#E4C580]/40 pointer-events-none transition-transform duration-500"
                    style={{
                      transform: `translate(${i * 2}px, ${i * -3}px) scale(${1 - i * 0.02})`,
                      zIndex: -i,
                    }}
                  />
                ))}

                {/* Main 3D Photographic Plate with Smooth Hover Orbit */}
                <div className="relative w-full h-full rounded-full overflow-hidden shadow-inner border border-[#E8DAC8]">
                  <Image
                    src={previewImage}
                    alt={previewTitle}
                    fill
                    unoptimized
                    className="object-cover transition-transform duration-700 hover:scale-105"
                  />
                </div>
              </div>

              {/* Plate Counter Summary Badge */}
              <div className="pt-2">
                {selectedTemplate && (
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-2 rounded-full bg-[#FAF3E7] border border-[#E4C580] text-[11px] font-bold text-[#8B5E14]">
                    <Sparkles className="w-3.5 h-3.5 text-[#E9A62B]" />
                    <span>{language === "ta" ? "தேர்ந்தெடுத்த மாதிரி" : "Selected Gallery Style"}</span>
                  </div>
                )}
                <h4 className="font-serif text-lg font-bold text-[#2B1A2E]">
                  {previewTitle}
                </h4>
                <p className="text-xs text-[#2F5D3A] font-semibold mt-0.5">
                  {language === "ta" ? `${formData.plateCount} அலங்காரத் தட்டுகள்` : `Set of ${formData.plateCount} Arranged Plates`}
                </p>
                <div className="mt-3 pt-2.5 border-t border-[#E8DAC8]/60 space-y-1.5 text-left bg-[#FAF5EE] rounded-xl p-2.5">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-[#635166]">{language === "ta" ? "கட்டண முறை:" : "Pricing Structure:"}</span>
                    <span className="font-bold text-[#2F5D3A]">{language === "ta" ? "பரிசீலனைக்குப் பின் மேற்கோள்" : "Formal Quote on Review"}</span>
                  </div>
                  <div className="flex justify-between items-center text-[11px] text-[#2F5D3A]">
                    <span className="font-semibold">{language === "ta" ? "50% முன்பணம்:" : "50% Advance:"}</span>
                    <span className="font-bold">{language === "ta" ? "தேதி உறுதிப்படுத்த" : "To Reserve Slot"}</span>
                  </div>
                  <div className="flex justify-between items-center text-[11px] text-[#635166]">
                    <span>{language === "ta" ? "50% விழா நாளில்:" : "50% On Event Day:"}</span>
                    <span className="font-medium text-[#2B1A2E]">{language === "ta" ? "அலங்காரத்திற்குப் பின்" : "Payable after Decor"}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Auth Gating Modal for Non-Signed-In Customers */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDF9] max-w-md w-full rounded-3xl p-6 sm:p-8 border-2 border-[#E4C580] shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 relative">
            <button
              onClick={() => setShowAuthModal(false)}
              className="absolute top-5 right-5 w-8 h-8 rounded-full bg-[#FAF3E7] hover:bg-[#E8DAC8] text-[#2B1A2E] flex items-center justify-center transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center space-y-1 pt-1">
              <div className="w-12 h-12 rounded-full bg-[#2F5D3A] text-[#FBF6EC] mx-auto flex items-center justify-center shadow-md">
                <Lock className="w-6 h-6 text-[#E9A62B]" />
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-[#2F5D3A] block">
                {language === "ta" ? "ஆர்டர் செய்ய உள்நுழைவு அவசியம்" : "Sign In Required to Place Order"}
              </span>
              <h3 className="font-serif text-2xl font-bold text-[#2B1A2E]">
                {authMode === "register"
                  ? language === "ta"
                    ? "வாடிக்கையாளர் கணக்கு உருவாக்க"
                    : "Create Customer Account"
                  : language === "ta"
                  ? "உங்கள் கணக்கில் உள்நுழைய"
                  : "Sign In to Your Account"}
              </h3>
              <p className="text-xs text-[#635166]">
                {authMode === "register"
                  ? language === "ta"
                    ? "உங்கள் தட்டுத் திட்டத்தைச் சேமித்து மேற்கோள்களைப் பெற கணக்கை உருவாக்கவும்."
                    : "Create a quick account to save your plate dream, receive formal quotes, and track orders."
                  : language === "ta"
                  ? "இந்த முன்பதிவை முடிக்க உங்கள் BRB Decors கணக்கில் உள்நுழையவும்."
                  : "Sign in with your BRB Decors account to complete this ceremonial booking."}
              </p>
            </div>

            {/* Toggle Tabs */}
            <div className="flex rounded-xl bg-[#FAF3E7] p-1 border border-[#E8DAC8]">
              <button
                type="button"
                onClick={() => {
                  setAuthMode("register");
                  setAuthError(null);
                }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  authMode === "register" ? "bg-[#2F5D3A] text-white shadow-xs" : "text-[#635166]"
                }`}
              >
                {language === "ta" ? "புதிய பயனர் (பதிவு)" : "New User (Sign Up)"}
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthMode("login");
                  setAuthError(null);
                }}
                className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  authMode === "login" ? "bg-[#2F5D3A] text-white shadow-xs" : "text-[#635166]"
                }`}
              >
                {language === "ta" ? "ஏற்கனவே கணக்கு உள்ளது" : "Existing User (Sign In)"}
              </button>
            </div>

            {authError && (
              <div className="p-2.5 rounded-xl bg-[#FFF0F0] border border-[#F5C2C2] text-xs text-[#A8232F] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            {authMode === "register" ? (
              <form onSubmit={handleModalRegister} className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-[#2B1A2E] flex items-center gap-1">
                    <User className="w-3 h-3 text-[#E9A62B]" />
                    <span>{language === "ta" ? "உங்கள் முழுப் பெயர் *" : "Your Full Name *"}</span>
                  </label>
                  <input
                    type="text"
                    value={authFullName}
                    onChange={(e) => setAuthFullName(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-[#E8DAC8] bg-[#FAF3E7] text-xs text-[#2B1A2E]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-[#2B1A2E] flex items-center gap-1">
                    <Phone className="w-3 h-3 text-[#E9A62B]" />
                    <span>{language === "ta" ? "வாட்ஸ்அப் தொடர்பு எண் *" : "WhatsApp Contact Number *"}</span>
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={authPhone}
                    onChange={(e) => setAuthPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-[#E8DAC8] bg-[#FAF3E7] text-xs text-[#2B1A2E]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-[#2B1A2E] flex items-center gap-1">
                    <Mail className="w-3 h-3 text-[#E9A62B]" />
                    <span>{language === "ta" ? "மின்னஞ்சல் முகவரி *" : "Email Address *"}</span>
                  </label>
                  <input
                    type="email"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-[#E8DAC8] bg-[#FAF3E7] text-xs text-[#2B1A2E]"
                  />
                </div>

                <div className="pt-2">
                  <PetalButton
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-2.5 flex items-center justify-center gap-2"
                  >
                    <span>
                      {authLoading
                        ? language === "ta"
                          ? "உருவாக்கி முன்பதிவு செய்கிறது..."
                          : "Creating & Booking..."
                        : language === "ta"
                        ? "கணக்கு உருவாக்கி ஆர்டர் செய்ய"
                        : "Create Account & Place Order"}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </PetalButton>
                </div>
              </form>
            ) : (
              <form onSubmit={handleModalLogin} className="space-y-3.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-[#2B1A2E] flex items-center gap-1">
                    <Phone className="w-3 h-3 text-[#E9A62B]" />
                    <span>{language === "ta" ? "கைபேசி எண் *" : "Mobile Number *"}</span>
                  </label>
                  <input
                    type="tel"
                    inputMode="numeric"
                    maxLength={10}
                    value={authIdentifier}
                    onChange={(e) => setAuthIdentifier(e.target.value.replace(/\D/g, "").slice(0, 10))}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-[#E8DAC8] bg-[#FAF3E7] text-xs text-[#2B1A2E]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-[#2B1A2E] flex items-center gap-1">
                    <Mail className="w-3 h-3 text-[#E9A62B]" />
                    <span>{language === "ta" ? "மின்னஞ்சல் முகவரி *" : "Email Address *"}</span>
                  </label>
                  <input
                    type="email"
                    value={authEmail}
                    onChange={(e) => setAuthEmail(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-[#E8DAC8] bg-[#FAF3E7] text-xs text-[#2B1A2E]"
                  />
                </div>

                <div className="pt-2">
                  <PetalButton
                    type="submit"
                    disabled={authLoading}
                    className="w-full py-2.5 flex items-center justify-center gap-2"
                  >
                    <span>
                      {authLoading
                        ? language === "ta"
                          ? "உள்நுழைந்து முன்பதிவு செய்கிறது..."
                          : "Signing in & Booking..."
                        : language === "ta"
                        ? "உள்நுழைந்து ஆர்டர் செய்ய"
                        : "Sign In & Place Order"}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </PetalButton>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function PlatePlannerPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen py-24 flex items-center justify-center text-center">
          <div className="space-y-3">
            <div className="w-10 h-10 border-3 border-[#2F5D3A] border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-xs text-[#635166] font-medium">Opening Ceremonial Plate Planner...</p>
          </div>
        </div>
      }
    >
      <PlatePlannerInner />
    </Suspense>
  );
}
