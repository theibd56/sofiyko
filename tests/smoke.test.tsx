import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import App from '../src/App';

describe('smoke', () => {
  it('renders the entry title', () => {
    render(<App />);
    expect(screen.getByText(/Тебе посылка из Дананга/)).toBeInTheDocument();
  });
});
