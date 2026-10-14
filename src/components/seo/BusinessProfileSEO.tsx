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
  const name = business.business_name || business.name || "Gugulethu Spaza Traders";
  const tier = business.verification_tier || "bronze";
  const score = business.trust_score !== undefined ? business.trust_score : (business.trustScore || 45);
  const industry = business.industry || "Retail / Commerce";
  const location = business.location || "Cape Town, South Africa";
  const province = business.province || "Western Cape";
  const rawPhone = business.contact_phone || business.phone || "+27 83 492 1011";
  const rawEmail = business.contact_email || business.email || "thoko@spaza411.co.za";
  const logo = business.logo_url || "https://ais-pre-u6kuxxhcmg4dvpuhqs6af6-768924482935.europe-west2.run.app/public/logo-smme.png";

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

  const phone = maskPhone(rawPhone);
  const email = maskEmail(rawEmail);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "name": name,
    "description": `${name} is a ${tier} verified business with a Trust Score of ${score}/1000. Operating in the ${industry} sector located in ${location}.`,
    "url": `https://smme411.biz/business/${business.id || 'b-gugulethu-trader'}`,
    "address": {
      "@type": "PostalAddress",
      "addressLocality": location,
      "addressRegion": province,
      "addressCountry": "ZA"
    },
    "aggregateRating": {
      "@type": "AggregateRating",
      "ratingValue": score / 100,
      "ratingCount": business.review_count || 1
    },
    "priceRange": "R",
    "telephone": phone,
    "email": email,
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
