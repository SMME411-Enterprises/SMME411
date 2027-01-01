import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { InteractiveVisitsMap } from '../../../src/components/agent/InteractiveVisitsMap';

const visits = [
  {
    id: 'b1111111-1111-1111-1111-111111111111',
    name: 'Mama Thandi Spaza',
    location: 'Vilakazi St, Soweto, Gauteng',
    distance: 'Distance unavailable',
    status: 'pending',
    recommendedStock: 'Cooldrinks, bread'
  },
  {
    id: 'b2222222-2222-2222-2222-222222222222',
    name: 'Corner Store',
    location: 'Unknown province, South Africa',
    distance: 'Distance unavailable',
    status: 'visited',
    recommendedStock: 'Airtime, snacks'
  }
];

describe('InteractiveVisitsMap', () => {
  it('renders without crashing when given no GPS data at all', () => {
    render(<InteractiveVisitsMap visits={[]} onToggleVisit={() => {}} />);
    expect(screen.getByText('Territory Map')).toBeInTheDocument();
  });

  it('plots a visit it can geocode and separately lists one it cannot, instead of fabricating a position', () => {
    render(
      <InteractiveVisitsMap
        visits={visits}
        onToggleVisit={() => {}}
        agentName="Thabo"
        area="Soweto"
        currentGps={{ latitude: -26.2485, longitude: 27.854, accuracy: 4, status: 'locked' }}
        isAcquiringGps={false}
        refreshAgentGps={() => {}}
      />
    );

    // The geocodable visit shows up as a real waypoint in the route planner.
    expect(screen.getByText('Mama Thandi Spaza')).toBeInTheDocument();
    // The ungeocodable visit is disclosed rather than silently plotted somewhere fake.
    expect(screen.getByText(/couldn't be placed on the map/i)).toBeInTheDocument();
    expect(screen.getByText(/Corner Store/)).toBeInTheDocument();
  });

  it('shows a real in/out-of-zone banner only when the agent area is a known township', () => {
    const { rerender } = render(
      <InteractiveVisitsMap
        visits={[]}
        onToggleVisit={() => {}}
        area="Soweto"
        currentGps={{ latitude: -26.2485, longitude: 27.854, accuracy: 4, status: 'locked' }}
      />
    );
    expect(screen.getByText(/within assigned area/i)).toBeInTheDocument();

    rerender(
      <InteractiveVisitsMap
        visits={[]}
        onToggleVisit={() => {}}
        area="Somewhere not in the known township table"
        currentGps={{ latitude: -26.2485, longitude: 27.854, accuracy: 4, status: 'locked' }}
      />
    );
    expect(screen.queryByText(/within assigned area/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/outside assigned area/i)).not.toBeInTheDocument();
  });

  it('calls refreshAgentGps (real GPS refresh) instead of a fake teleport when asked to refresh', () => {
    const refreshAgentGps = jest.fn();
    render(
      <InteractiveVisitsMap
        visits={[]}
        onToggleVisit={() => {}}
        area="Soweto"
        currentGps={{ latitude: -34.03, longitude: 18.67, accuracy: 4, status: 'locked' }}
        refreshAgentGps={refreshAgentGps}
      />
    );
    fireEvent.click(screen.getByText(/refresh gps/i));
    expect(refreshAgentGps).toHaveBeenCalledWith('Soweto');
  });

  it('lets a real visit be checked out via the node inspector', () => {
    const onToggleVisit = jest.fn();
    render(<InteractiveVisitsMap visits={visits} onToggleVisit={onToggleVisit} area="Soweto" />);

    fireEvent.click(screen.getByText('Mama Thandi Spaza'));
    fireEvent.click(screen.getByText(/check out visit/i));
    expect(onToggleVisit).toHaveBeenCalledWith(visits[0].id);
  });
});
