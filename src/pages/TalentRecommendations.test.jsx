import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../context/LanguageContext';
import { ThemeProvider } from '../context/ThemeContext';
import TalentRecommendations from './TalentRecommendations';
import { skillsAPI } from '../api/axios';

vi.mock('../api/axios', () => ({
  skillsAPI: {
    getTalentTree: vi.fn(),
    saveTalentTreeProgress: vi.fn(),
  },
}));

const talentTreeFixture = {
  overview: {
    recommended_professions_count: 2,
    completed_tests: 1,
    completion_percentage: 47,
  },
  profile: {
    summary: 'You are strongest when the route stays practical and structured.',
    dominant_traits: ['Analytical thinking'],
    motivators: ['Visible progress'],
    watchouts: ['Losing focus in oversized workflows'],
  },
  target_professions: [
    {
      profession_id: 1,
      slug: 'software-engineer',
      name: 'Software Engineer',
      name_en: 'Software Engineer',
      source: 'career_guide',
      fit_score: 88,
      market_cluster: 'technology',
      demand_index: 0.91,
      average_salary: 780000,
      shared_skills: ['Communication'],
      unique_skills: ['Backend systems'],
      reasons: ['Strong logic and practical route fit.'],
    },
  ],
  next_actions: ['Prepare one practical artifact for the selected node.'],
  source_notes: ['Career guide results from 2026-04-20 were included.'],
};

const renderRecommendations = () => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <ThemeProvider>
          <MemoryRouter>
            <TalentRecommendations />
          </MemoryRouter>
        </ThemeProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
};

describe('TalentRecommendations', () => {
  beforeEach(() => {
    window.localStorage.setItem('app_language', 'en');
    skillsAPI.getTalentTree.mockResolvedValue({ data: talentTreeFixture });
  });

  afterEach(() => {
    cleanup();
  });

  it('renders personalized professions and profile outside the talent tree page', async () => {
    renderRecommendations();

    const page = await screen.findByTestId('talent-recommendations-page');

    expect(within(page).getByRole('heading', { name: /personalized recommendations/i })).toBeInTheDocument();
    expect(within(page).getByText(/software engineer/i)).toBeInTheDocument();
    expect(within(page).getByText(/analytical thinking/i)).toBeInTheDocument();
    expect(within(page).getByText(/prepare one practical artifact/i)).toBeInTheDocument();
  });
});
