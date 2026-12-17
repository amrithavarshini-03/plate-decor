"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ShoppingBag,
  Sparkles,
  Calendar,
  MapPin,
  Clock,
  ArrowRight,
  MessageCircle,
  AlertCircle,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Search,
  RefreshCw,
  X,
  Phone,
  Layers,
  Lock,
  User,
} from "lucide-react";
import { api, ApiBooking, getCustomerUser, getCustomerOrderIds } from "@/services/api";
import { SITE_CONFIG } from "@/config/site.config";
import { useLanguage } from "@/context/LanguageContext";

export default function MyOrdersPage() {
  const { language } = useLanguage();
  const [customerUser, setCustomerUser] = useState<any>(null);
  const [orders, setOrders] = useState<ApiBooking[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchPhone, setSearchPhone] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Cancellation Modal state
  const [cancellingOrder, setCancellingOrder] = useState<ApiBooking | null>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancellingInProgress, setCancellingInProgress] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const loadOrders = async (phoneFilter?: string) => {
    setLoading(true);
    try {
      const user = getCustomerUser();
      const storedIds = getCustomerOrderIds();

      const fetched = await api.getMyOrders({
        email: user?.email,
        phone: phoneFilter || user?.phone,
        orderIds: storedIds,
      });

      setOrders(fetched);
    } catch (err) {
      console.warn("Could not fetch remote orders, falling back to local storage:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const user = getCustomerUser();
    setCustomerUser(user);
    if (user) {
      loadOrders(user.phone);
    } else {
      setLoading(false);
    }
  }, []);

  const handleSearchByPhone = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchPhone.trim()) return;
    setSearching(true);
    try {
      const results = await api.getMyOrders({
        phone: searchPhone.trim(),
        orderIds: [searchPhone.trim().toUpperCase()],
      });
      if (results.length > 0) {
        // Merge with existing
        const map = new Map<string, ApiBooking>();
        orders.forEach((o) => map.set(o.id, o));
        results.forEach((o) => map.set(o.id, o));
        setOrders(Array.from(map.values()));
        showToast(`Found ${results.length} order(s) for ${searchPhone}`);
      } else {
        showToast("No orders found with that phone or reference number.");
      }
    } catch {
      showToast("Could not lookup orders right now. Please try again.");
    } finally {
      setSearching(false);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancellingOrder) return;
    const trimmedReason = cancelReason.trim();
    if (!trimmedReason) {
      setCancelError(
        language === "ta"
          ? "ஆர்டரை ரத்து செய்ய காரணத்தைக் குறிப்பிடுவது அவசியம்."
          : "Please enter a reason for cancellation before cancelling."
      );
      return;
    }
    setCancelError(null);
    setCancellingInProgress(true);
    try {
      const updated = await api.cancelBooking(cancellingOrder.id, trimmedReason);
      setOrders((prev) =>
        prev.map((o) =>
          o.id === cancellingOrder.id ? { ...o, ...updated, status: "cancelled" } : o
        )
      );
      showToast(
        language === "ta"
          ? `ஆர்டர் ${cancellingOrder.id} வெற்றிகரமாக ரத்து செய்யப்பட்டது.`
          : `Order ${cancellingOrder.id} has been cancelled successfully.`
      );
      setCancellingOrder(null);
      setCancelReason("");
      setCancelError(null);
    } catch (err: any) {
      const msg = err.message || (language === "ta" ? "ஆர்டரை ரத்து செய்ய முடியவில்லை" : "Failed to cancel order");
      setCancelError(msg);
      showToast(msg);
    } finally {
      setCancellingInProgress(false);
    }
  };

  // Status Badge Helper
  const renderStatusBadge = (status: ApiBooking["status"]) => {
    switch (status) {
      case "quoted":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-300 text-xs font-bold animate-pulse">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>{language === "ta" ? "மேற்கோள் தயார்! 🎉" : "Formal Quote Ready! 🎉"}</span>
          </span>
        );
      case "confirmed":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-800 border border-blue-300 text-xs font-bold">
            <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
            <span>{language === "ta" ? "முன்பதிவு உறுதி செய்யப்பட்டது" : "Booking Confirmed"}</span>
          </span>
        );
      case "completed":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-purple-50 text-purple-800 border border-purple-300 text-xs font-bold">
            <CheckCircle2 className="w-3.5 h-3.5 text-purple-600" />
            <span>{language === "ta" ? "விழா நிறைவடைந்தது" : "Ceremony Completed"}</span>
          </span>
        );
      case "cancelled":
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 text-red-800 border border-red-300 text-xs font-bold">
            <XCircle className="w-3.5 h-3.5 text-red-600" />
            <span>{language === "ta" ? "ரத்து செய்யப்பட்டது" : "Cancelled"}</span>
          </span>
        );
      case "new":
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 text-amber-900 border border-amber-300 text-xs font-semibold">
            <Clock className="w-3.5 h-3.5 text-amber-600" />
            <span>{language === "ta" ? "கலைஞர் பரிசீலனையில்" : "Under Artisan Review"}</span>
          </span>
        );
    }
  };

  const filteredOrders = orders.filter((o) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      o.id.toLowerCase().includes(q) ||
      o.customer_name.toLowerCase().includes(q) ||
      o.occasion.toLowerCase().includes(q) ||
      (o.function_date && o.function_date.toLowerCase().includes(q))
    );
  });

  return (
    <div className="min-h-screen py-12 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto space-y-10">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 px-5 py-3 rounded-full bg-[#2B1A2E] text-white text-xs font-semibold shadow-2xl border border-[#E9A62B] animate-in fade-in slide-in-from-bottom-3 duration-200">
          {toastMessage}
        </div>
      )}

      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FFFDF9] border border-[#E8DAC8] text-xs font-semibold text-[#2F5D3A] uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5 text-[#E9A62B]" />
          <span>{language === "ta" ? "விழா ஆர்டர்கள் & மேற்கோள்கள்" : "Ceremonial Orders & Quotations"}</span>
        </div>
        <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-[#2B1A2E]">
          {language === "ta" ? "எனது ஆர்டர்கள்" : "My Orders"}
        </h1>
        <p className="text-sm sm:text-base text-[#635166]">
          {language === "ta"
            ? "உங்கள் தட்டு அலங்காரக் கோரிக்கைகள், கலைஞர்கள் அனுப்பிய மேற்கோள்கள் மற்றும் விழாத் திட்டங்களை இங்கே கண்காணிக்கவும்."
            : "Track your plate decoration requests, review formal quotes sent by the decorators, and manage your ceremony plans."}
        </p>
      </div>

      {/* Quick Lookup Card */}
      <div className="p-6 rounded-3xl bg-[#FFFDF9] border border-[#E8DAC8] shadow-xs flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="space-y-1 text-center md:text-left">
          <span className="font-serif font-bold text-base text-[#2B1A2E] block">
            {language === "ta" ? "முன்பு பதிவு செய்த ஆர்டரைத் தேடுகிறீர்களா?" : "Looking for an order placed earlier?"}
          </span>
          <span className="text-xs text-[#635166]">
            {language === "ta"
              ? "உங்கள் வாட்ஸ்அப் எண் அல்லது முன்பதிவு எண்ணை (BRB-2026-XXXX) உள்ளிடவும்."
              : "Enter your WhatsApp Phone Number or Booking Reference ID (e.g. BRB-2026-XXXX)."}
          </span>
        </div>

        <form onSubmit={handleSearchByPhone} className="flex items-center gap-2 w-full md:w-auto">
          <input
            type="text"
            placeholder={language === "ta" ? "தொலைபேசி எண் அல்லது BRB-2026-..." : "e.g. 8056343769 or BRB-2026-..."}
            value={searchPhone}
            onChange={(e) => setSearchPhone(e.target.value)}
            className="px-4 py-2.5 rounded-full border border-[#E8DAC8] bg-[#FAF5EE] text-xs text-[#2B1A2E] w-full md:w-64 focus:outline-none focus:border-[#2F5D3A]"
          />
          <button
            type="submit"
            disabled={searching}
            className="px-5 py-2.5 rounded-full bg-[#2F5D3A] text-white text-xs font-semibold hover:bg-[#214229] transition-colors shrink-0 disabled:opacity-50"
          >
            {searching ? (language === "ta" ? "தேடுகிறது..." : "Searching...") : (language === "ta" ? "தேடு" : "Find")}
          </button>
        </form>
      </div>

      {/* Search and Refresh Filter */}
      {orders.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#635166] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={language === "ta" ? "விழா, தேதி, ஆர்டர் எண் மூலம் தேட..." : "Filter by occasion, date, ID..."}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-full border border-[#E8DAC8] bg-[#FFFDF9] text-xs text-[#2B1A2E]"
            />
          </div>

          <button
            onClick={() => loadOrders()}
            className="inline-flex items-center gap-1.5 text-xs text-[#635166] hover:text-[#2F5D3A] self-end sm:self-auto font-medium"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>{language === "ta" ? "நிலையைப் புதுப்பிக்க" : "Refresh Status"}</span>
          </button>
        </div>
      )}

      {/* Orders List Area */}
      {loading ? (
        <div className="py-20 text-center space-y-4">
          <div className="w-10 h-10 border-3 border-[#2F5D3A] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs text-[#635166] font-medium">
            {language === "ta" ? "உங்கள் ஆர்டர்கள் பெறப்படுகின்றன..." : "Retrieving your ceremonial orders..."}
          </p>
        </div>
      ) : !customerUser ? (
        <div className="py-14 px-6 sm:px-12 text-center rounded-3xl bg-[#FFFDF9] border-2 border-[#E4C580] space-y-6 max-w-lg mx-auto shadow-xl animate-in zoom-in-95">
          <div className="w-20 h-20 rounded-full bg-[#2F5D3A] text-white flex items-center justify-center mx-auto shadow-md">
            <Lock className="w-9 h-9 text-[#E9A62B]" />
          </div>
          <div className="space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#2F5D3A] block">
              {language === "ta" ? "வாடிக்கையாளர் உள்நுழைவு அவசியம்" : "Customer Sign-In Required"}
            </span>
            <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#2B1A2E]">
              {language === "ta" ? "உங்கள் ஆர்டர்களைப் பார்க்க உள்நுழையவும்" : "Sign In to View Your Orders"}
            </h2>
            <p className="text-xs text-[#635166] leading-relaxed">
              {language === "ta"
                ? "உங்கள் தட்டு ஆர்டர்கள், மேற்கோள்கள் மற்றும் முன்பதிவுகளை நிர்வகிக்க உங்கள் BRB Decors கணக்கில் உள்நுழையவும்."
                : "Please sign in to your BRB Decors account to view your ceremonial plate orders, track live formal quotes from our decorators, and manage bookings."}
            </p>
          </div>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/login?redirect=/my-orders&mode=login"
              className="w-full sm:w-auto px-7 py-3 rounded-full bg-[#2F5D3A] text-white text-xs font-bold hover:bg-[#214229] transition-all shadow-md flex items-center justify-center gap-2"
            >
              <User className="w-4 h-4 text-[#E9A62B]" />
              <span>{language === "ta" ? "கணக்கில் உள்நுழைக" : "Sign In to Account"}</span>
            </Link>
            <Link
              href="/login?redirect=/my-orders&mode=register"
              className="w-full sm:w-auto px-7 py-3 rounded-full bg-[#FAF3E7] text-[#2B1A2E] text-xs font-bold hover:bg-[#E8DAC8] border border-[#E8DAC8] transition-all flex items-center justify-center gap-2"
            >
              <span>{language === "ta" ? "புதிய கணக்கு உருவாக்க" : "Create New Account"}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="py-16 px-6 text-center rounded-3xl bg-[#FFFDF9] border border-[#E8DAC8] space-y-6 max-w-lg mx-auto shadow-xs">
          <div className="w-16 h-16 rounded-full bg-[#FAF3E7] border-2 border-[#E4C580] flex items-center justify-center mx-auto text-[#2F5D3A]">
            <ShoppingBag className="w-8 h-8" />
          </div>
          <div className="space-y-2">
            <h3 className="font-serif text-2xl font-bold text-[#2B1A2E]">
              {language === "ta" ? "ஆர்டர்கள் எதுவும் இல்லை" : "No Ceremonial Orders Found"}
            </h3>
            <p className="text-xs text-[#635166] leading-relaxed">
              {language === "ta" ? (
                <>
                  <strong>{customerUser.email}</strong> கணக்கில் எந்தத் தட்டு அலங்கார ஆர்டரும் இல்லை. எங்கள் தட்டு திட்டமிடல் பக்கத்தில் உங்கள் ஆர்டரை உருவாக்கவும்.
                </>
              ) : (
                <>
                  You haven&apos;t placed any plate decoration requests yet with account <strong>{customerUser.email}</strong>. Use our interactive Plate Planner to create your custom thaalam arrangement.
                </>
              )}
            </p>
          </div>
          <Link
            href="/plan"
            className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#2F5D3A] text-white text-xs font-bold hover:bg-[#214229] transition-all shadow-md"
          >
            <Sparkles className="w-4 h-4 text-[#E9A62B]" />
            <span>{language === "ta" ? "உங்கள் தட்டுத் தொகுப்பைத் திட்டமிடுங்கள்" : "Plan Your Ceremonial Plate Set"}</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredOrders.map((order) => {
            const hasFormalQuote = Boolean(order.estimate_amount && order.estimate_amount > 0);
            const advanceAmount = hasFormalQuote ? Math.round((order.estimate_amount || 0) * 0.5) : 0;
            const balanceAmount = hasFormalQuote ? Math.round((order.estimate_amount || 0) * 0.5) : 0;
            const canCancel = order.status !== "cancelled" && order.status !== "completed";

            const waInquiryMessage = encodeURIComponent(
              `Vanakkam BRB Decors! Regarding my ceremonial order *${order.id}* (${order.occasion.replace("_", " ")} on ${order.function_date}):\n` +
              (hasFormalQuote ? `I have reviewed the formal quote of ₹${order.estimate_amount?.toLocaleString("en-IN")}. I would like to discuss the 50% advance confirmation.` : `Could you please update me on the quotation status?`)
            );

            return (
              <div
                key={order.id}
                className="bg-[#FFFDF9] rounded-3xl border border-[#E8DAC8] p-6 sm:p-8 space-y-6 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden"
              >
                {/* Decorative Top Accent Stripe based on status */}
                <div
                  className={`absolute top-0 left-0 right-0 h-1.5 ${
                    order.status === "quoted"
                      ? "bg-emerald-500"
                      : order.status === "confirmed"
                      ? "bg-blue-500"
                      : order.status === "cancelled"
                      ? "bg-red-400"
                      : "bg-[#E9A62B]"
                  }`}
                />

                {/* Card Top: Order ID, Date Placed & Status Badge */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E8DAC8]/60">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-sm text-[#2B1A2E] bg-[#FAF3E7] px-3 py-1 rounded-full border border-[#E8DAC8]">
                        {language === "ta" ? `ஆர்டர் #${order.id}` : `Order #${order.id}`}
                      </span>
                      {renderStatusBadge(order.status)}
                    </div>
                    <span className="text-[11px] text-[#635166] block">
                      {language === "ta" ? "பதிவு செய்த தேதி:" : "Placed on"}{" "}
                      {new Date(order.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    </span>
                  </div>

                  {/* WhatsApp Quick Chat */}
                  <a
                    href={`https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${waInquiryMessage}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#2F5D3A] text-[#2F5D3A] hover:bg-[#2F5D3A]/5 text-xs font-semibold transition-colors shrink-0"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-[#2F5D3A]" />
                    <span>{language === "ta" ? "வாட்ஸ்அப்பில் கேட்க" : "Inquire on WhatsApp"}</span>
                  </a>
                </div>

                {/* FORMAL QUOTE SPOTLIGHT BANNER (When Admin has quoted) */}
                {hasFormalQuote && order.status !== "cancelled" && (
                  <div className="p-5 sm:p-6 rounded-2xl bg-[#FAF3E7] border-2 border-[#E4C580] space-y-4 shadow-xs">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-[#E9A62B]" />
                        <span className="font-serif font-bold text-base text-[#2B1A2E]">
                          {language === "ta" ? "முறையான மேற்கோள் பெறப்பட்டது" : "Formal Quotation Received"}
                        </span>
                      </div>
                      <span className="text-[11px] font-semibold text-[#2F5D3A] bg-white px-2.5 py-1 rounded-full border border-[#2F5D3A]/30">
                        {order.status === "confirmed"
                          ? language === "ta"
                            ? "முன்பணம் பெறப்பட்டது ✓"
                            : "Deposit Recorded ✓"
                          : language === "ta"
                          ? "50% முன்பணம் நிலுவையில்"
                          : "Awaiting 50% Advance"}
                      </span>
                    </div>

                    {/* Price Breakdown Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="p-3.5 rounded-xl bg-white border border-[#E8DAC8]">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-[#635166] block">
                          {language === "ta" ? "மொத்த மேற்கோள் தொகை" : "Total Quoted Investment"}
                        </span>
                        <span className="font-serif text-xl font-bold text-[#2B1A2E] block mt-1">
                          ₹{order.estimate_amount?.toLocaleString("en-IN")}
                        </span>
                        <span className="text-[10px] text-[#635166] mt-0.5 block">
                          {language === "ta" ? "முழுமையான விழா அலங்காரம்" : "All-inclusive ceremonial decor"}
                        </span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-white border border-[#2F5D3A]/30">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-[#2F5D3A] block">
                          {language === "ta" ? "நிலை 1: 50% முன்பணம்" : "Stage 1: 50% Advance"}
                        </span>
                        <span className="font-serif text-xl font-bold text-[#2F5D3A] block mt-1">
                          ₹{advanceAmount.toLocaleString("en-IN")}
                        </span>
                        <span className="text-[10px] text-[#635166] mt-0.5 block">
                          {language === "ta" ? "கலைஞர் & தேதியை உறுதி செய்ய" : "To reserve decorator & auspicious date"}
                        </span>
                      </div>

                      <div className="p-3.5 rounded-xl bg-white border border-[#E8DAC8]">
                        <span className="text-[10px] uppercase font-bold tracking-wider text-[#E9A62B] block">
                          {language === "ta" ? "நிலை 2: 50% மீதித் தொகை" : "Stage 2: 50% Balance"}
                        </span>
                        <span className="font-serif text-xl font-bold text-[#2B1A2E] block mt-1">
                          ₹{balanceAmount.toLocaleString("en-IN")}
                        </span>
                        <span className="text-[10px] text-[#635166] mt-0.5 block">
                          {language === "ta" ? "விழா நாளில் அலங்காரம் முடிந்த பின்" : "On event day after plate arrangement"}
                        </span>
                      </div>
                    </div>

                    {/* Artisan Notes if present */}
                    {order.notes && order.notes.includes("[Quote") && (
                      <div className="p-3 rounded-xl bg-white/80 border border-[#E8DAC8] text-xs text-[#2B1A2E] space-y-1">
                        <span className="font-semibold text-[11px] text-[#635166] block uppercase tracking-wider">
                          {language === "ta" ? "கலைஞர் குறிப்புகள் & பொருட்கள்:" : "Artisan Notes & Material Inclusions:"}
                        </span>
                        <p className="whitespace-pre-wrap text-xs text-[#2B1A2E]">
                          {order.notes.split("\n").filter((l) => l.includes("[Quote")).join("\n")}
                        </p>
                      </div>
                    )}

                    {/* Direct Confirmation Action */}
                    {order.status === "quoted" && (
                      <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-3">
                        <span className="text-xs text-[#635166]">
                          {language === "ta"
                            ? "💬 தொடரத் தயாரா? 50% முன்பணம் செலுத்தி தேதியை உறுதி செய்ய வாட்ஸ்அப்பில் பேசவும்:"
                            : "💬 Ready to proceed? Message us on WhatsApp to confirm your slot with 50% advance:"}
                        </span>
                        <a
                          href={`https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(
                            `Vanakkam BRB Decors! I accept the formal quote of ₹${order.estimate_amount?.toLocaleString("en-IN")} for Order #${order.id}. Please send UPI / Bank details for the 50% advance (₹${advanceAmount.toLocaleString("en-IN")}).`
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full sm:w-auto px-5 py-2.5 rounded-full bg-[#2F5D3A] text-white font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-[#214229] transition-colors shadow-xs"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-[#E9A62B]" />
                          <span>
                            {language === "ta"
                              ? `50% முன்பணம் செலுத்தி உறுதி செய்க (₹${advanceAmount.toLocaleString("en-IN")})`
                              : `Confirm & Pay 50% Advance (₹${advanceAmount.toLocaleString("en-IN")})`}
                          </span>
                        </a>
                      </div>
                    )}
                  </div>
                )}

                {/* Ceremony Specifications */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  <div className="p-3 rounded-xl bg-[#FAF5EE] space-y-1">
                    <span className="text-[#635166] text-[10px] uppercase font-bold block">
                      {language === "ta" ? "விழா வகை" : "Ceremony Type"}
                    </span>
                    <span className="font-semibold text-sm text-[#2B1A2E] block capitalize">
                      {order.occasion.replace("_", " ")}
                    </span>
                    <span className="text-[11px] text-[#2F5D3A] font-medium">
                      {order.service_type === "diy"
                        ? language === "ta"
                          ? "அலங்காரம் மட்டும்"
                          : "Decoration Only"
                        : language === "ta"
                        ? "முழு அலங்கார சேவை"
                        : "Full-Service Plating"}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-[#FAF5EE] space-y-1">
                    <span className="text-[#635166] text-[10px] uppercase font-bold block">
                      {language === "ta" ? "விழா தேதி" : "Function Date"}
                    </span>
                    <span className="font-semibold text-sm text-[#2B1A2E] flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-[#2F5D3A]" />
                      <span>{order.function_date}</span>
                    </span>
                    <span className="text-[11px] text-[#635166] flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      <span>{order.city} {order.venue ? `(${order.venue})` : ""}</span>
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-[#FAF5EE] space-y-1">
                    <span className="text-[#635166] text-[10px] uppercase font-bold block">
                      {language === "ta" ? "தட்டுகள்" : "Plates Configured"}
                    </span>
                    <span className="font-semibold text-sm text-[#2B1A2E] flex items-center gap-1">
                      <Layers className="w-3.5 h-3.5 text-[#2F5D3A]" />
                      <span>
                        {language === "ta" ? `${order.plate_count} அலங்காரத் தட்டுகள்` : `${order.plate_count} Arranged Plates`}
                      </span>
                    </span>
                    <span className="text-[11px] text-[#635166]">
                      {order.stage_required
                        ? language === "ta"
                          ? "மேடை அலங்காரம் உட்பட"
                          : "Stage Backdrop Included"
                        : language === "ta"
                        ? "தட்டுகள் மட்டும்"
                        : "Plates Only"}
                    </span>
                  </div>

                  <div className="p-3 rounded-xl bg-[#FAF5EE] space-y-1">
                    <span className="text-[#635166] text-[10px] uppercase font-bold block">
                      {language === "ta" ? "மேற்கோள் நிலை" : "Quotation Status"}
                    </span>
                    <span className="font-semibold text-xs text-[#2B1A2E] block">
                      {hasFormalQuote
                        ? language === "ta"
                          ? `மேற்கோள்: ₹${order.estimate_amount?.toLocaleString("en-IN")}`
                          : `Formal Quote: ₹${order.estimate_amount?.toLocaleString("en-IN")}`
                        : language === "ta"
                        ? "கலைஞர் பரிசீலனையில் உள்ளது"
                        : "Artisan Review in Progress"}
                    </span>
                    <span className="text-[10px] text-[#2F5D3A] block">
                      {hasFormalQuote
                        ? language === "ta"
                          ? "50% முன்பணம் & 50% விழா நாளில்"
                          : "50% Advance & 50% on Event Day"
                        : language === "ta"
                        ? "தேதி சரிபார்த்த பின் மேற்கோள் வழங்கப்படும்"
                        : "Quoted by Admin upon slot check"}
                    </span>
                  </div>
                </div>

                {/* Plate Types Requested */}
                {order.plate_types && order.plate_types.length > 0 && (
                  <div className="space-y-1.5 text-xs">
                    <span className="text-[#635166] font-semibold text-[11px] uppercase tracking-wider block">
                      {language === "ta" ? "தட்டு வகைகள்:" : "Plate Categories:"}
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {order.plate_types.map((type) => (
                        <span
                          key={type}
                          className="px-2.5 py-1 rounded-full bg-[#FAF3E7] text-[#2B1A2E] border border-[#E8DAC8] text-[11px] capitalize"
                        >
                          {type.replace("_", " ")}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Client Inspiration Photos if any */}
                {order.inspirations && order.inspirations.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-[#E8DAC8]/40 text-xs">
                    <span className="text-[#635166] font-semibold text-[11px] uppercase tracking-wider block">
                      {language === "ta"
                        ? `உங்கள் மாதிரிப் புகைப்படங்கள் (${order.inspirations.length}):`
                        : `Your Inspiration Photos (${order.inspirations.length}):`}
                    </span>
                    <div className="flex items-center gap-3 overflow-x-auto pb-2">
                      {order.inspirations.map((insp, idx) => (
                        <div
                          key={idx}
                          className="w-20 h-20 rounded-xl overflow-hidden border border-[#E8DAC8] bg-[#FAF5EE] shrink-0 relative group"
                        >
                          <Image
                            src={insp.url}
                            alt={insp.preview_title || "Inspiration"}
                            fill
                            className="object-cover"
                            unoptimized
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Bottom Actions: Cancel Order */}
                <div className="flex items-center justify-between pt-4 border-t border-[#E8DAC8]/60 text-xs flex-wrap gap-3">
                  <div className="space-y-0.5">
                    <div className="text-[11px] text-[#635166]">
                      {language === "ta" ? "வாடிக்கையாளர்:" : "Client:"} <strong>{order.customer_name}</strong> ({order.phone})
                    </div>
                    {order.status === "cancelled" && order.notes && order.notes.includes("[Cancelled by Customer") && (
                      <div className="text-[11px] text-red-700">
                        {order.notes
                          .split("\n")
                          .filter((l) => l.includes("[Cancelled by Customer"))
                          .slice(-1)[0]}
                      </div>
                    )}
                  </div>

                  {canCancel && (
                    <button
                      onClick={() => {
                        setCancellingOrder(order);
                        setCancelReason("");
                        setCancelError(null);
                      }}
                      className="px-3.5 py-1.5 rounded-full border border-red-300 text-red-700 bg-red-50/50 hover:bg-red-100 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {language === "ta" ? "ஆர்டரை ரத்து செய்" : "Cancel Order"}
                    </button>
                  )}

                  {order.status === "cancelled" && (
                    <span className="text-xs font-semibold text-red-600 italic">
                      {language === "ta" ? "ஆர்டர் ரத்து செய்யப்பட்டது" : "Order Cancelled"}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* CANCELLATION CONFIRMATION MODAL */}
      {cancellingOrder && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FFFDF9] rounded-3xl border-2 border-red-200 p-6 sm:p-8 max-w-md w-full space-y-5 shadow-2xl animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-red-700 font-serif font-bold text-lg">
                <AlertCircle className="w-5 h-5 text-red-600" />
                <span>{language === "ta" ? "ஆர்டரை ரத்து செய்யவும்" : "Cancel Ceremonial Order"}</span>
              </div>
              <button
                onClick={() => {
                  setCancellingOrder(null);
                  setCancelReason("");
                  setCancelError(null);
                }}
                className="text-[#635166] hover:text-[#2B1A2E] p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#635166] leading-relaxed">
              {language === "ta" ? (
                <>
                  <strong>{cancellingOrder.function_date}</strong> அன்று நடைபெறும்{" "}
                  <span className="text-[#2B1A2E] font-semibold">{cancellingOrder.occasion.replace("_", " ")}</span> விழாவிற்கான ஆர்டர்{" "}
                  <strong>#{cancellingOrder.id}</strong>-ஐ ரத்து செய்ய விரும்புகிறீர்களா?
                </>
              ) : (
                <>
                  Are you sure you want to cancel order <strong>#{cancellingOrder.id}</strong> for the{" "}
                  <span className="text-[#2B1A2E] font-semibold">{cancellingOrder.occasion.replace("_", " ")}</span> ceremony on{" "}
                  <strong>{cancellingOrder.function_date}</strong>?
                </>
              )}
            </p>

            <div>
              <label className="block text-xs font-semibold text-[#2B1A2E] mb-1">
                {language === "ta" ? "ரத்து செய்வதற்கான காரணம்" : "Reason for cancellation"}{" "}
                <span className="text-red-600">*</span>
              </label>
              <textarea
                rows={3}
                required
                placeholder={
                  language === "ta"
                    ? "உ.ம். விழா தேதி மாற்றப்பட்டது / தள்ளிவைக்கப்பட்டது..."
                    : "e.g. Ceremony postponed, change of date..."
                }
                value={cancelReason}
                onChange={(e) => {
                  setCancelReason(e.target.value);
                  if (cancelError && e.target.value.trim()) {
                    setCancelError(null);
                  }
                }}
                className={`w-full p-2.5 rounded-xl border bg-[#FAF5EE] text-xs text-[#2B1A2E] focus:outline-none ${
                  cancelError || !cancelReason.trim()
                    ? "border-red-300 focus:border-red-500"
                    : "border-[#E8DAC8] focus:border-[#2F5D3A]"
                }`}
              />
              {cancelError ? (
                <p className="text-[11px] text-red-600 mt-1 font-medium">{cancelError}</p>
              ) : (
                <p className="text-[10px] text-[#635166] mt-1">
                  {language === "ta"
                    ? "* ஆர்டரை ரத்து செய்ய காரணத்தைக் கட்டாயம் குறிப்பிட வேண்டும்."
                    : "* Please provide a mandatory reason to enable order cancellation."}
                </p>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setCancellingOrder(null);
                  setCancelReason("");
                  setCancelError(null);
                }}
                disabled={cancellingInProgress}
                className="px-4 py-2 rounded-full border border-[#E8DAC8] bg-[#FFFDF9] text-xs font-semibold text-[#2B1A2E] hover:bg-[#FAF3E7]"
              >
                {language === "ta" ? "ஆர்டரைத் தொடர்" : "Keep Order"}
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                disabled={cancellingInProgress || !cancelReason.trim()}
                className="px-5 py-2 rounded-full bg-red-600 text-white text-xs font-semibold hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {cancellingInProgress
                  ? language === "ta"
                    ? "ரத்து செய்யப்படுகிறது..."
                    : "Cancelling..."
                  : language === "ta"
                  ? "ஆம், ஆர்டரை ரத்து செய்"
                  : "Yes, Cancel Order"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
