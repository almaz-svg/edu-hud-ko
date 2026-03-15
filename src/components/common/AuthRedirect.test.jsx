import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import AuthRedirect from './AuthRedirect';
import { useAuth } from '../../context/AuthContext';

vi.mock('../../context/AuthContext', () => ({
  useAuth: vi.fn(),
}));

const renderRedirect = () => (
  render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<AuthRedirect />} />
        <Route path="/home" element={<div>home-screen</div>} />
        <Route path="/login" element={<div>login-screen</div>} />
      </Routes>
    </MemoryRouter>
  )
);

describe('AuthRedirect', () => {
  it('shows a loader while auth state is resolving', () => {
    useAuth.mockReturnValue({ isAuthenticated: false, loading: true });

    renderRedirect();

    expect(screen.getByText('Loading...')).toBeInTheDocument();
  });

  it('redirects authenticated users to home', async () => {
    useAuth.mockReturnValue({ isAuthenticated: true, loading: false });

    renderRedirect();

    expect(await screen.findByText('home-screen')).toBeInTheDocument();
  });

  it('redirects guests to login', async () => {
    useAuth.mockReturnValue({ isAuthenticated: false, loading: false });

    renderRedirect();

    expect(await screen.findByText('login-screen')).toBeInTheDocument();
  });
});
