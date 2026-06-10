import React from 'react';

export function BusinessTypes() {
  const businessTypes = [
    { icon: '🏪', name: 'Spaza Shops', description: 'Corner stores, tuck shops' },
    { icon: '💇', name: 'Salons & Barbers', description: 'Hair, beauty, grooming' },
    { icon: '🍞', name: 'Food & Baking', description: 'Bakeries, catering, restaurants' },
    { icon: '🔨', name: 'Construction', description: 'Building, plumbing, electrical' },
    { icon: '🚚', name: 'Logistics', description: 'Transport, delivery' },
    { icon: '💻', name: 'Tech & Services', description: 'IT, consulting, professional' },
    { icon: '🌾', name: 'Agriculture', description: 'Farming, produce' },
    { icon: '🏭', name: 'Manufacturing', description: 'Production, crafts' }
  ];
  
  return (
    <section className="business-types" id="home-business-types">
      <h2 id="business-types-heading">For Every Type of Business</h2>
      <p id="business-types-subtitle">From spaza shops to startups. From rural villages to city centers.</p>
      
      <div className="types-grid" id="business-types-grid">
        {businessTypes.map(type => (
          <div key={type.name} className="type-card" id={`type-card-${type.name.toLowerCase().replace(/[^a-z0-9]/g, '-')}`}>
            <div className="type-icon">{type.icon}</div>
            <div className="type-name">{type.name}</div>
            <div className="type-desc">{type.description}</div>
          </div>
        ))}
      </div>
    </section>
  );
}
