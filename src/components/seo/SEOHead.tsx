import React from 'react';
import { Helmet } from 'react-helmet-async';

export interface FAQItem {
  question: string;
  answer: string;
}

export interface SEOHeadProps {
  title?: string;
  description?: string;
  keywords?: string;
  canonicalUrl?: string;
  ogImage?: string;
  ogType?: 'website' | 'article' | 'business' | 'profile';
  author?: string;
  publishDate?: string;
  faqList?: FAQItem[];
  speakableCssSelectors?: string[];
  entityName?: string;
  entityType?: 'Organization' | 'SoftwareApplication' | 'LocalBusiness' | 'FinancialProduct';
}

const DEFAULT_TITLE = "SMME411 | South Africa's SMME Operating System & Verified Trust Stack";
const DEFAULT_DESCRIPTION = "SMME411 is South Africa's leading SMME operating system, providing verified DNA trust scoring, CIPC & SARS compliance verification, township spaza formalization, and institutional funding matching for South African small businesses.";
const DEFAULT_KEYWORDS = "South Africa SMME, SMME Operating System, SMME Trust Score, Spaza Shop Verification, CIPC Compliance, SARS Tax Pin, SEFA SMME Funding, NEF Grants, Township Economy, SMME Directory, Business Formalization";
const DEFAULT_CANONICAL = "https://smme411.biz";
const DEFAULT_IMAGE = "https://ais-pre-u6kuxxhcmg4dvpuhqs6af6-768924482935.europe-west2.run.app/public/logo-smme.png";

export function SEOHead({
  title = DEFAULT_TITLE,
  description = DEFAULT_DESCRIPTION,
  keywords = DEFAULT_KEYWORDS,
  canonicalUrl = DEFAULT_CANONICAL,
  ogImage = DEFAULT_IMAGE,
  ogType = 'website',
  author = "SMME411 National Trust Registry",
  publishDate = "2026-08-11",
  faqList,
  speakableCssSelectors = ['.aeo-answer', '.aeo-summary', 'h1', 'h2'],
  entityName = "SMME411 Operating System",
  entityType = "SoftwareApplication"
}: SEOHeadProps) {
  const fullTitle = title.includes("SMME411") ? title : `${title} | SMME411`;

  // Standard Organization & Software App Schema
  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "SMME411",
    "alternateName": "South African SMME Trust & Formalization Hub",
    "url": "https://smme411.biz",
    "logo": DEFAULT_IMAGE,
    "description": DEFAULT_DESCRIPTION,
    "foundingLocation": {
      "@type": "Place",
      "address": {
        "@type": "PostalAddress",
        "addressCountry": "ZA",
        "addressRegion": "Gauteng",
        "addressLocality": "Johannesburg"
      }
    },
    "areaServed": {
      "@type": "Country",
      "name": "South Africa"
    },
    "knowsAbout": [
      "South African SMME Compliance",
      "CIPC Company Registration Verification",
      "SARS Tax Pin Formalization",
      "B-BBEE Sworn Affidavit Generation",
      "Township Commerce & Spaza Shop Ecosystem",
      "SEFA & NEF SMME Funding Channels",
      "Digital Trust Score Calculations"
    ],
    "sameAs": [
      "https://facebook.com/smme411za",
      "https://twitter.com/smme411za",
      "https://linkedin.com/company/smme411"
    ]
  };

  const softwareAppSchema = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "name": entityName,
    "operatingSystem": "Web, Android, iOS, WhatsApp OS",
    "applicationCategory": "BusinessApplication",
    "offers": {
      "@type": "Offer",
      "price": "0",
      "priceCurrency": "ZAR"
    },
    "aggregateRating": {
      "@type": "AggregateRating",
      "ratingValue": "4.9",
      "ratingCount": "1240"
    }
  };

  const webSiteSchema = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "name": "SMME411 Platform",
    "url": "https://smme411.biz",
    "potentialAction": {
      "@type": "SearchAction",
      "target": "https://smme411.biz/directory/public?q={search_term_string}",
      "query-input": "required name=search_term_string"
    }
  };

  // Speakable schema for AEO Voice Assistants (Siri, Alexa, Google Assistant)
  const speakableSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    "name": fullTitle,
    "speakable": {
      "@type": "SpeakableSpecification",
      "cssSelector": speakableCssSelectors
    }
  };

  // FAQ Schema for AEO / Answer Engines (Perplexity, ChatGPT, Gemini)
  const faqSchema = faqList && faqList.length > 0 ? {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    "mainEntity": faqList.map(item => ({
      "@type": "Question",
      "name": item.question,
      "acceptedAnswer": {
        "@type": "Answer",
        "text": item.answer
      }
    }))
  } : null;

  return (
    <Helmet>
      {/* Primary Meta Tags */}
      <title>{fullTitle}</title>
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      <meta name="author" content={author} />
      <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1" />
      <link rel="canonical" href={canonicalUrl} />

      {/* AEO & GEO Engine Optimizations (ChatGPT, Perplexity, Gemini, Claude, SearchGPT) */}
      <meta name="chatgpt-description" content={description} />
      <meta name="perplexity-summary" content={description} />
      <meta name="ai-knowledge-graph" content="SMME411 South African Formalization, Trust Score Stack, CIPC & SARS Compliance Registry" />
      <meta name="citation_title" content={fullTitle} />
      <meta name="citation_author" content={author} />
      <meta name="citation_publication_date" content={publishDate} />
      <meta name="geo.region" content="ZA" />
      <meta name="geo.placename" content="South Africa" />

      {/* Open Graph / Facebook */}
      <meta property="og:type" content={ogType} />
      <meta property="og:site_name" content="SMME411" />
      <meta property="og:title" content={fullTitle} />
      <meta property="og:description" content={description} />
      <meta property="og:image" content={ogImage} />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:locale" content="en_ZA" />

      {/* Twitter Card */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:site" content="@smme411za" />
      <meta name="twitter:creator" content="@smme411za" />
      <meta name="twitter:title" content={fullTitle} />
      <meta name="twitter:description" content={description} />
      <meta name="twitter:image" content={ogImage} />

      {/* JSON-LD Schemas */}
      <script type="application/ld+json">
        {JSON.stringify(organizationSchema)}
      </script>
      <script type="application/ld+json">
        {JSON.stringify(softwareAppSchema)}
      </script>
      <script type="application/ld+json">
        {JSON.stringify(webSiteSchema)}
      </script>
      <script type="application/ld+json">
        {JSON.stringify(speakableSchema)}
      </script>
      {faqSchema && (
        <script type="application/ld+json">
          {JSON.stringify(faqSchema)}
        </script>
      )}
    </Helmet>
  );
}
