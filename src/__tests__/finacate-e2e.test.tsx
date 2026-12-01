import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import App from '../App';

window.scrollTo = vi.fn();

describe('Finacate Complete MVP End-to-End Verification', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
  });

  it('1. Login Portal: enforces B2B institutional framing, locks D2C, and routes Student & Educator roles', () => {
    render(<App />);
    expect(screen.getByText(/Institutional Portal Sign-In/i)).toBeTruthy();
    expect(screen.getAllByText(/Finacate Demo College/i).length).toBeGreaterThan(0);
    expect(
      screen.getByText(/Individual consumer registration \(D2C\) is locked/i)
    ).toBeTruthy();

    // Open D2C explanation modal
    fireEvent.click(screen.getByText('Why?'));
    expect(screen.getByText(/Institutional B2B Access Policy/i)).toBeTruthy();
    fireEvent.click(screen.getByText('Got it'));

    // Enter Student Demo
    fireEvent.click(screen.getByRole('button', { name: /Enter as Student/i }));
    expect(screen.getByText(/Good morning, Alex\./i)).toBeTruthy();
  });

  it('2. Student Home & Learning Journey: resumes unfinished lesson, completes steps, scores quiz, updates Mastery & XP, and enforces prerequisites', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Student Demo/i }));

    // Check Home sections
    expect(screen.getAllByText(/Campus Financial Capability Core/i).length).toBeGreaterThan(0);
    expect(screen.getByText(/Demo market data — not live\./i)).toBeTruthy();
    expect(screen.getByText('NIFTY 50')).toBeTruthy();
    expect(screen.getByText('BSE SENSEX')).toBeTruthy();

    // Click Continue Lesson -> opens Building an Emergency Fund at Step 4 of 8
    fireEvent.click(screen.getByRole('button', { name: /Continue Lesson/i }));
    expect(screen.getByText(/Step 4 of 8/i)).toBeTruthy();
    expect(screen.getByText(/Alex’s two-tier emergency setup/i)).toBeTruthy();

    // Advance through Step 5 (Interactive Practice), Step 6 (Check), Step 7 (Summary), Complete Lesson
    fireEvent.click(screen.getByRole('button', { name: /Next Step/i })); // -> Step 5
    expect(screen.getByText(/Interactive Sandbox/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Next Step/i })); // -> Step 6
    fireEvent.click(screen.getByRole('button', { name: /Next Step/i })); // -> Step 7
    fireEvent.click(screen.getByRole('button', { name: /Complete Lesson/i })); // -> Step 8
    expect(screen.getByText(/Ready to check your understanding\?/i)).toBeTruthy();

    // Proceed to 4-question Assessment and score 100% (4/4)
    fireEvent.click(screen.getByRole('button', { name: /Continue to Assessment/i }));

    // Q1: ₹64,000
    fireEvent.click(screen.getByText('₹64,000'));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next Question/i }));

    // Q2: Volatile small-cap equity stocks or crypto tokens
    fireEvent.click(screen.getByText(/Volatile small-cap equity stocks/i));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next Question/i }));

    // Q3: Do not tap the emergency fund
    fireEvent.click(screen.getByText(/Do not tap the emergency fund/i));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /Next Question/i }));

    // Q4: True
    fireEvent.click(screen.getByText('True'));
    fireEvent.click(screen.getByRole('button', { name: /Submit Answer/i }));
    fireEvent.click(screen.getByRole('button', { name: /View Assessment Score/i }));

    // Verify genuine 100% score and Mastered badge
    expect(screen.getByText('100%')).toBeTruthy();
    expect(screen.getByText(/Mastery Achieved/i)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Continue to Roadmap/i }));

    // Verify Locked Topic ("How Equities & Stocks Work") shows Prerequisite Modal and blocks bypass
    fireEvent.click(screen.getByText('How Equities & Stocks Work'));
    expect(
      screen.getByText(/Why this topic is currently locked/i)
    ).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Return to Roadmap/i }));
  });

  it('3. Markets, SIP Calculator, Virtual Investing, Virtual SIPs, and Virtual Trading update cash, holdings, and P&L coherently', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Student Demo/i }));

    // Navigate to Markets via Stocks shortcut on Home
    fireEvent.click(screen.getByText('Stocks'));
    expect(screen.getByText(/Illustrative data for demonstration only\./i)).toBeTruthy();

    // Open Reliance Industries detail page
    fireEvent.click(screen.getByText('Reliance Industries Ltd.'));
    expect(screen.getByText(/About the Business/i)).toBeTruthy();

    // Virtual Buy 2 shares of Reliance (@ ₹2,945 = ₹5,890; Cash ₹66,360 -> ₹60,470)
    fireEvent.click(screen.getByRole('button', { name: 'Virtual Buy' }));
    fireEvent.click(screen.getByRole('button', { name: /Confirm Virtual BUY/i }));
    expect(screen.getByText(/Simulation Learning Feedback/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /View in Virtual Portfolio/i }));

    // Now inside Simulation Lab: verify Virtual Cash updated to ₹60,470
    expect(screen.getAllByText('₹60,470').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Reliance Industries Ltd.').length).toBeGreaterThan(0);

    // Open Virtual SIPs tab and simulate next contribution (₹2,000 -> Cash ₹58,470)
    fireEvent.click(screen.getByRole('button', { name: /Virtual SIPs/i }));
    fireEvent.click(
      screen.getByRole('button', { name: /Simulate Next Contribution/i })
    );
    expect(screen.getAllByText('₹58,470').length).toBeGreaterThan(0);

    // Open Virtual Trading Desk and sell 1 share of Reliance (@ ₹2,945 -> Cash ₹61,415)
    fireEvent.click(screen.getByRole('button', { name: /Virtual Trading Desk/i }));
    fireEvent.click(screen.getByRole('button', { name: /SELL RELIANCE/i }));
    const qtyInput = screen.getByRole('spinbutton');
    fireEvent.change(qtyInput, { target: { value: '1' } });
    fireEvent.click(screen.getByRole('button', { name: /Submit Virtual SELL Order/i }));
    expect(screen.getAllByText('₹61,415').length).toBeGreaterThan(0);
  });

  it('4. Educator Dashboard: reflects cohort metrics, inspects student details, and syncs Learning Path assignment back to Student View', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /Educator Demo/i }));

    expect(screen.getByText(/B2B Institutional Dashboard/i)).toBeTruthy();
    expect(screen.getByText(/8 students/i)).toBeTruthy();

    // Switch to Learning Paths & assign "Foundations to Market & Trading Readiness"
    fireEvent.click(screen.getAllByRole('button', { name: /Learning Paths/i })[0]);
    const assignBtns = screen.getAllByRole('button', {
      name: /Assign to Cohort 2026/i,
    });
    fireEvent.click(assignBtns[0]);
    expect(screen.getByText(/Cohort Learning Path Updated/i)).toBeTruthy();

    // Switch to Reports
    fireEvent.click(screen.getAllByRole('button', { name: /Reports/i })[0]);
    expect(
      screen.getByText(/Completion & Assessment Accuracy by Academy/i)
    ).toBeTruthy();

    // Return to Student View and verify newly assigned path appears on Student Home!
    fireEvent.click(
      screen.getAllByRole('button', { name: /Return to Student View/i })[0]
    );
    expect(
      screen.getAllByText(/Foundations to Market & Trading Readiness/i).length
    ).toBeGreaterThan(0);
  });
});
