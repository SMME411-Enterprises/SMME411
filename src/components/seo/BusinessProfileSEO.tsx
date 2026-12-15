// src/components/seo/BusinessProfileSEO.tsx
import React from 'react';
import { Helmet } from 'react-helmet-async';

interface BusinessProfileSEOPops {
  business: {
    id?: string;
    name?: string;
    business_name?: string;
    verification_tier?: string;
    trust_score?: number;
    trustScore?: number;
    industry?: string;
    location?: string;
    province?: string;
    review_count?: number;
    contact_phone?: string;
    phone?: string;
    contact_email?: string;
    email?: string;
    logo_url?: string;
    social_links?: string[];
  };
}

export function BusinessProfileSEO({ business }: BusinessProfileSEOPops) {
  // No fake fallback values below: backend/routes/public.js's /business/:id
  // DTO legitimately returns null for phone/email/province when a business
  // hasn't set them, and this used to substitute hardcoded demo-era values
  // (a specific phone number, a thoko@spaza411.co.za email, "Western Cape")
  // that then got indexed by Google/AI engines as if they belonged to the
  // real business being rendered. Each of those now renders only when real.
  const name = business.business_name || business.name || "Verified SMME411 Business";
  const tier = business.verification_tier || "bronze";
  const score = business.trust_score !== undefined ? business.trust_score : (business.trustScore || 45);
  const industry = business.industry || "Retail / Commerce";
  const location = business.location || "South Africa";
  const province = business.province;
  const rawPhone = business.contact_phone || business.phone;
  const rawEmail = business.contact_email || business.email;
  const logo = business.logo_url || "https://smme411.biz/logo-smme.png";

  // POPIA Compliant PII Masking/Anonymization for SEO indexing
  const maskPhone = (num: string) => {
    const clean = num.replace(/\s+/g, '');
    if (clean.length < 5) return "+27 (0)80 *** ****";
    return `${clean.slice(0, 3)} ${clean.slice(3, 5)}*** ${clean.slice(-4)}`;
  };

  const maskEmail = (addr: string) => {
    const parts = addr.split('@');
    if (parts.length !== 2) return "contact@smme411.biz";
    const local = parts[0];
    const dom = parts[1];
    return `${local.slice(0, 2)}***@${dom}`;
  };

  const phone = rawPhone ? maskPhone(rawPhone) : undefined;
  const email = rawEmail ? maskEmail(rawEmail) : undefined;

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "name": name,
    "description": `${name} is a ${tier} verified business with a Trust Score of ${score}/1000. Operating in the ${industry} sector located in ${location}.`,
    "url": `https://smme411.biz/business/${business.id || ''}`,
    "address": {
      "@type": "PostalAddress",
      ...(business.location ? { addressLocality: business.location } : {}),
      ...(province ? { addressRegion: province } : {}),
      "addressCountry": "ZA"
    },
    // No aggregateRating here: Trust Score is a compliance/verification
    // score, not a customer review, and there is no real review source
    // anywhere in this app. Presenting trust_score/100 as a 1-5 star
    // rating (as this used to) violates Google's structured-data policy
    // against self-serving ratings and risks losing rich-result
    // eligibility sitewide.
    "priceRange": "R",
    ...(phone ? { telephone: phone } : {}),
    ...(email ? { email } : {}),
    "image": logo,
    "sameAs": business.social_links || []
  };

  return (
    <Helmet>
      <title>{name} | SMME411 Verified Business</title>
      <meta name="description" content={`${name} - ${tier} verified business. Trust Score: ${score}/1000. Located in ${location}.`} />
      <meta name="keywords" content={`${name}, ${industry}, ${location}, verified business, SMME411, Trust Score, Township Spaza`} />
      
      {/* Open Graph */}
      <meta property="og:title" content={`${name} | SMME411`} />
      <meta property="og:description" content={`${tier.toUpperCase()} verified business with Trust Score ${score}/1000.`} />
      <meta property="og:image" content={logo} />
      <meta property="og:url" content={`https://smme411.biz/business/${business.id}`} />
      <meta property="og:type" content="business" />
      <meta property="og:locale" content="en_ZA" />
      
      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={`${name} | SMME411`} />
      <meta name="twitter:description" content={`Verified business with Trust Score ${score}/1000.`} />
      <meta name="twitter:image" content={logo} />
      
      {/* Business Meta */}
      <meta name="business:verification" content={tier} />
      <meta name="business:trust_score" content={String(score)} />
      <meta name="business:location" content={location} />
      <meta name="business:industry" content={industry} />

      {/* AEO & GEO Search Engine Optimizations */}
      <meta name="chatgpt-description" content={`${name} is a South African SMME verified at ${tier.toUpperCase()} level with a Trust Score of ${score}/1000 in ${location}.`} />
      <meta name="perplexity-summary" content={`${name} (${industry}) - Verified SMME profile with Trust Score ${score}/1000, CIPC and SARS tax status verified in ${location}.`} />
      <meta name="ai-knowledge-graph" content={`${name}, Verified SMME, Trust Score ${score}, South Africa Business Registry`} />
      <meta name="citation_title" content={`${name} Verified SMME Profile`} />
      <meta name="geo.region" content="ZA" />
      <meta name="geo.placename" content={location} />
      
      {/* Structured Data */}
      <script type="application/ld+json">
        {JSON.stringify(structuredData)}
      </script>
    </Helmet>
  );
}
