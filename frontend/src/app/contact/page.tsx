"use client";

import React, { useState } from "react";
import { MessageCircle, Phone, MapPin, Clock, Sparkles, Send } from "lucide-react";
import { SITE_CONFIG } from "@/config/site.config";
import { PetalButton } from "@/components/primitives/PetalButton";
import { triggerPetalBurst } from "@/components/primitives/PetalBurst";
import { useLanguage } from "@/context/LanguageContext";

export default function ContactPage() {
  const { language } = useLanguage();
  const [formSent, setFormSent] = useState(false);
  const [contactForm, setContactForm] = useState({
    name: "",
    phone: "",
    occasion: "wedding",
    message: "",
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    triggerPetalBurst();
    setFormSent(true);
  };

  const whatsappUrl = `https://wa.me/${SITE_CONFIG.whatsappNumber}?text=${encodeURIComponent(
    SITE_CONFIG.whatsappMessage
  )}`;

  return (
    <div className="min-h-screen py-16 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto space-y-16">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#FFFDF9] border border-[#E8DAC8] text-xs font-semibold text-[#2F5D3A] uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5 text-[#E9A62B]" />
          <span>{language === "ta" ? "எங்கள் கலைஞர்களுடன் இணையுங்கள்" : "Connect With Our Decorators"}</span>
        </div>
        <h1 className="font-serif text-4xl sm:text-5xl font-bold text-[#2B1A2E]">
          {language === "ta" ? "உங்களுடன் இணைந்து அலங்கரிக்கக் காத்திருக்கிறோம்" : "We're Here to Arrange With You"}
        </h1>
        <p className="text-sm sm:text-base text-[#635166]">
          {language === "ta"
            ? "பருவகால மலர்கள், தட்டுகளின் எண்ணிக்கை அல்லது சுப முகூர்த்த தேதிகள் குறித்த சந்தேகங்கள் உள்ளதா? நேரடியாகத் தொடர்பு கொள்ளுங்கள்."
            : "Have questions about seasonal flowers, plate counts, or auspicious muhurtham dates? Reach out directly."}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        {/* Contact Info Cards */}
        <div className="lg:col-span-5 space-y-6">
          {/* Direct WhatsApp Callout */}
          <div className="p-8 rounded-3xl bg-[#2F5D3A] text-[#FBF6EC] space-y-4 border-2 border-[#E4C580] shadow-xl">
            <span className="text-xs font-bold uppercase tracking-wider text-[#E9A62B]">
              {language === "ta" ? "விரைவான பதில்" : "Quickest Response"}
            </span>
            <h3 className="font-serif text-2xl font-bold text-[#FAF3E7]">
              {language === "ta" ? "வாட்ஸ்அப்பில் உரையாடுங்கள்" : "Chat With Us on WhatsApp"}
            </h3>
            <p className="text-xs text-[#FBF6EC]/80 leading-relaxed">
              {language === "ta"
                ? "உங்கள் புடவை புகைப்படம், மண்டப விவரங்கள் அல்லது விருப்பப் படங்களைப் பகிருங்கள். 1-2 மணி நேரத்திற்குள் நாங்கள் பதிலளிப்போம்."
                : "Send us your saree photo, mandapam details, or Pinterest board. We reply with initial ideas within 1-2 hours."}
            </p>
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#FFFDF9] text-[#2F5D3A] text-xs font-bold shadow-md hover:bg-[#FAF3E7] transition-colors"
            >
              <MessageCircle className="w-4 h-4 text-[#2F5D3A]" />
              <span>{language === "ta" ? `வாட்ஸ்அப்: ${SITE_CONFIG.phone}` : `Launch WhatsApp: ${SITE_CONFIG.phone}`}</span>
            </a>
          </div>

          {/* Details list */}
          <div className="p-8 rounded-3xl bg-[#FFFDF9] border border-[#E8DAC8] space-y-6 shadow-sm">
            <div className="flex items-start gap-4">
              <Phone className="w-5 h-5 text-[#2F5D3A] shrink-0 mt-0.5" />
              <div>
                <span className="text-[11px] font-bold uppercase text-[#635166] block">
                  {language === "ta" ? "தொலைபேசி ஆலோசனை" : "Phone Consultation"}
                </span>
                <span className="text-sm font-semibold text-[#2B1A2E]">{SITE_CONFIG.phone}</span>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <MapPin className="w-5 h-5 text-[#2F5D3A] shrink-0 mt-0.5" />
              <div>
                <span className="text-[11px] font-bold uppercase text-[#635166] block">
                  {language === "ta" ? "முகவரி" : "Address"}
                </span>
                <span className="text-sm font-semibold text-[#2B1A2E]">
                  {language === "ta" ? "கோயம்புத்தூர்" : "Coimbatore"}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-4">
              <Clock className="w-5 h-5 text-[#2F5D3A] shrink-0 mt-0.5" />
              <div>
                <span className="text-[11px] font-bold uppercase text-[#635166] block">
                  {language === "ta" ? "ஆலோசனை நேரம்" : "Consultation Hours"}
                </span>
                <span className="text-sm font-semibold text-[#2B1A2E]">{SITE_CONFIG.hours}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Contact Form */}
        <div className="lg:col-span-7 bg-[#FFFDF9] rounded-3xl p-8 sm:p-10 border border-[#E8DAC8] shadow-sm">
          {formSent ? (
            <div className="text-center py-16 space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#2F5D3A] text-white flex items-center justify-center mx-auto">
                ✓
              </div>
              <h3 className="font-serif text-2xl font-bold text-[#2B1A2E]">
                {language === "ta" ? "உங்கள் செய்தி பெறப்பட்டது" : "Message Received with Reverence"}
              </h3>
              <p className="text-xs text-[#635166] max-w-sm mx-auto">
                {language === "ta"
                  ? `நன்றி, ${contactForm.name}! எங்கள் குழு விரைவில் உங்களை வாட்ஸ்அப் / தொலைபேசி வழியாகத் தொடர்பு கொள்ளும்.`
                  : `Thank you, ${contactForm.name}! Our team will get back to you via WhatsApp / phone shortly.`}
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <h3 className="font-serif text-2xl font-bold text-[#2B1A2E]">
                  {language === "ta" ? "நேரடி செய்தி அனுப்பவும்" : "Send a Direct Note"}
                </h3>
                <p className="text-xs text-[#635166]">
                  {language === "ta"
                    ? "உங்கள் விவரங்களை உள்ளிடவும், சுப ஆலோசனைக்காக உங்களைத் தொடர்பு கொள்கிறோம்."
                    : "Leave your details and we will coordinate an auspicious consultation."}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-semibold text-[#2B1A2E] mb-1">
                    {language === "ta" ? "உங்கள் பெயர் *" : "Your Name *"}
                  </label>
                  <input
                    type="text"
                    required
                    placeholder={language === "ta" ? "உ.ம். ஆனந்தி ராஜன்" : "e.g. Anandhi Rajan"}
                    value={contactForm.name}
                    onChange={(e) => setContactForm({ ...contactForm, name: e.target.value })}
                    className="w-full text-xs rounded-xl border border-[#E8DAC8] bg-[#FAF5EE] p-3 text-[#2B1A2E]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#2B1A2E] mb-1">
                    {language === "ta" ? "வாட்ஸ்அப் எண் *" : "WhatsApp Number *"}
                  </label>
                  <input
                    type="tel"
                    required
                    inputMode="numeric"
                    maxLength={10}
                    value={contactForm.phone}
                    onChange={(e) =>
                      setContactForm({
                        ...contactForm,
                        phone: e.target.value.replace(/\D/g, "").slice(0, 10),
                      })
                    }
                    className="w-full text-xs rounded-xl border border-[#E8DAC8] bg-[#FAF5EE] p-3 text-[#2B1A2E]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#2B1A2E] mb-1">
                    {language === "ta" ? "விழா வகை" : "Ceremony Type"}
                  </label>
                  <select
                    value={contactForm.occasion}
                    onChange={(e) => setContactForm({ ...contactForm, occasion: e.target.value })}
                    className="w-full text-xs rounded-xl border border-[#E8DAC8] bg-[#FAF5EE] p-3 text-[#2B1A2E]"
                  >
                    <option value="puberty">{language === "ta" ? "மஞ்சள் நீராட்டு விழா" : "Puberty Ceremony (Manjal Neerattu Vizha)"}</option>
                    <option value="wedding">{language === "ta" ? "திருமண சீர்வரிசை" : "Wedding Seer Varisai"}</option>
                    <option value="baby_shower">{language === "ta" ? "வளைகாப்பு & சீமந்தம்" : "Valaikappu & Seemantham"}</option>
                    <option value="housewarming">{language === "ta" ? "புதுமனை புகுவிழா / விசேஷங்கள்" : "Housewarming / Festivals"}</option>
                    <option value="other">{language === "ta" ? "பிற கொண்டாட்டங்கள்" : "Other Celebration"}</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-[#2B1A2E] mb-1">
                    {language === "ta" ? "உங்கள் செய்தி" : "Your Message"}
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder={
                      language === "ta"
                        ? "விழா தேதி, மண்டபம் மற்றும் நீங்கள் விரும்பும் தனித்துவத் தட்டுகள் பற்றி எழுதுங்கள்..."
                        : "Tell us about the function date, venue, and any custom plates you have in mind..."
                    }
                    value={contactForm.message}
                    onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                    className="w-full text-xs rounded-xl border border-[#E8DAC8] bg-[#FAF5EE] p-3 text-[#2B1A2E]"
                  />
                </div>
              </div>

              <div className="pt-2">
                <PetalButton type="submit" size="md" variant="primary" icon={<Send className="w-3.5 h-3.5" />}>
                  {language === "ta" ? "ஆலோசனை கோரிக்கையை அனுப்புக" : "Send Consultation Request"}
                </PetalButton>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
