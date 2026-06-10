import React from 'react';

interface HeroSectionProps {
  onCtaClick?: () => void;
}

export function HeroSection({ onCtaClick }: HeroSectionProps) {
  return (
    <section className="hero" id="home-messaging-hero">
      <h1 className="hero-title" id="home-hero-heading">
        The operating system that grows with your business
      </h1>
      
      <p className="hero-subtitle" id="home-hero-description">
        SMME411 helps South African small businesses register, 
        get funded, comply with regulations, and scale—whether 
        you run a spaza in Soweto, a salon in Khayelitsha, a farm 
        in Limpopo, or a startup in Cape Town.
      </p>
      
      <div className="hero-stats" id="home-hero-stats-row">
        <div className="stat" id="hero-stat-businesses">
          <span className="value">2,500+</span>
          <span className="label">Businesses</span>
        </div>
        <div className="stat" id="hero-stat-townships">
          <span className="value">23</span>
          <span className="label">Townships & Towns</span>
        </div>
        <div className="stat" id="hero-stat-funding">
          <span className="value">R 12.4M</span>
          <span className="label">Funding Unlocked</span>
        </div>
      </div>
      
      <button className="hero-cta" onClick={onCtaClick} id="hero-cta-btn">
        Start Growing Your Business →
      </button>
    </section>
  );
}
