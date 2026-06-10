import React from 'react';

export function RegionalCoverage() {
  const regions = [
    'Gauteng', 'Western Cape', 'KwaZulu-Natal', 'Eastern Cape',
    'Free State', 'Limpopo', 'Mpumalanga', 'North West', 'Northern Cape'
  ];
  
  return (
    <section className="regional-coverage" id="home-regional-coverage">
      <h2 id="regional-coverage-heading">Across All 9 Provinces</h2>
      <p id="regional-coverage-subtitle">From Soweto to Musina, Khayelitsha to Makhanda</p>
      
      <div className="regions-grid" id="provinces-tags-container">
        {regions.map(region => (
          <span key={region} className="region-tag" id={`region-tag-${region.toLowerCase().replace(/[^a-z0-0]/g, '-')}`}>{region}</span>
        ))}
      </div>
      
      <div className="success-stories" id="regional-success-stories">
        <h3 id="success-stories-heading">Success Stories</h3>
        <div className="stories-grid" id="success-stories-grid">
          <div className="story" id="story-soweto">
            <div className="story-location">📍 Soweto, Gauteng</div>
            <div className="story-business">Spaza Shop</div>
            <div className="story-result">R 25,000 funding approved</div>
          </div>
          <div className="story" id="story-musina">
            <div className="story-location">📍 Musina, Limpopo</div>
            <div className="story-business">Farm Stall</div>
            <div className="story-result">Formalized business registration</div>
          </div>
          <div className="story" id="story-makhanda">
            <div className="story-location">📍 Makhanda, Eastern Cape</div>
            <div className="story-business">Tech Startup</div>
            <div className="story-result">Trust Score 720 → funding ready</div>
          </div>
        </div>
      </div>
    </section>
  );
}
