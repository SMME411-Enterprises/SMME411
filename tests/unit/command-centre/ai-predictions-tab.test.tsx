// tests/unit/command-centre/ai-predictions-tab.test.tsx
//
// AIPredictionsTab.tsx used to badge its slider-driven scenario math as
// "Gemini 3.1 Neural Sim" / "2026 AI Model" with a hardcoded 94.2%/96.4%
// confidence, and its "Dispatch Directives as Operational Tasks" button
// only flipped local state and fired a toast with nothing written
// anywhere. Also, /api/chat/fast requires a signed-in session but the
// component called it with a bare, unauthenticated fetch(), so the real
// Gemini branch never actually ran -- the "Model: Gemini 3.1 Flash..."
// footer was shown unconditionally even though every real call 401'd.
// These tests lock in the honest replacement.
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';

jest.mock('recharts', () => {
  const Stub = ({ children }: any) => <div>{children}</div>;
  return {
    ResponsiveContainer: Stub,
    BarChart: Stub,
    Bar: () => null,
    XAxis: () => null,
    YAxis: () => null,
    Tooltip: () => null,
    CartesianGrid: () => null
  };
});

const mockPost = jest.fn();
jest.mock('../../../src/lib/api/APIClient', () => ({
  api: { post: (...args: any[]) => mockPost(...args) }
}));

import { AIPredictionsTab } from '../../../src/components/command-centre/tabs/AIPredictionsTab';

describe('AIPredictionsTab (src/components/command-centre/tabs/AIPredictionsTab.tsx)', () => {
  beforeEach(() => {
    mockPost.mockReset();
  });

  test('labels the scenario model honestly, never as a live AI/Gemini forecast', () => {
    render(<AIPredictionsTab project="smme411" />);
    expect(screen.queryByText(/Gemini 3\.1 Neural Sim/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/2026 AI Model/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Confidence: 94\.2%/i)).not.toBeInTheDocument();
    expect(screen.getByText(/Formula-based, not AI/i)).toBeInTheDocument();
  });

  test('labels a real Gemini response with the real model, not a fabricated confidence score', async () => {
    mockPost.mockResolvedValue({ reply: '1. **Do the thing**: details here.' });
    render(<AIPredictionsTab project="smme411" />);

    fireEvent.click(screen.getByText('Generate AI Action Plan'));

    await waitFor(() => expect(mockPost).toHaveBeenCalledWith('/chat/fast', expect.any(Object)));
    await waitFor(() => expect(screen.getByText(/Live Gemini response/i)).toBeInTheDocument());
    expect(screen.queryByText(/Confidence: 96\.4%/i)).not.toBeInTheDocument();
  });

  test('honestly labels the offline heuristic when the authenticated Gemini call fails', async () => {
    mockPost.mockRejectedValue(new Error('401 unauthenticated'));
    render(<AIPredictionsTab project="smme411" />);

    fireEvent.click(screen.getByText('Generate AI Action Plan'));

    await waitFor(() => expect(screen.getByText(/Offline heuristic -- Gemini was unavailable/i)).toBeInTheDocument());
    expect(screen.queryByText(/Model: Gemini 3\.1 Flash Strategic Planner/i)).not.toBeInTheDocument();
  });

  test('dispatching directives writes real tasks into the shared task board instead of a no-op', async () => {
    mockPost.mockResolvedValue({
      reply: '1. **First directive**: do a thing.\n2. **Second directive**: do another thing.'
    });
    const setTasks = jest.fn();
    render(<AIPredictionsTab project="smme411" setTasks={setTasks} />);

    fireEvent.click(screen.getByText('Generate AI Action Plan'));
    await waitFor(() => expect(screen.getByText(/Dispatch Directives as Operational Tasks/i)).toBeInTheDocument());

    fireEvent.click(screen.getByText(/Dispatch Directives as Operational Tasks/i));

    expect(setTasks).toHaveBeenCalledTimes(1);
    const updater = setTasks.mock.calls[0][0];
    const result = updater([]);
    expect(result).toHaveLength(2);
    expect(result[0].title).toContain('First directive');
    expect(result[0].status).toBe('pending');
  });
});
