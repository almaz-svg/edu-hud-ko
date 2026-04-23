import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LanguageProvider } from '../context/LanguageContext';
import { ThemeProvider } from '../context/ThemeContext';
import TalentTree from './TalentTree';
import { skillsAPI } from '../api/axios';

vi.mock('../api/axios', () => ({
  skillsAPI: {
    getTalentTree: vi.fn(),
    saveTalentTreeProgress: vi.fn(),
  },
}));

const talentTreeFixture = {
  overview: {
    catalog_professions_count: 128,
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
  stages: [
    {
      id: 'foundation',
      title: 'Foundation',
      subtitle: 'The base layer every route depends on',
      progress_percentage: 60,
      node_ids: ['foundation-logic'],
    },
    {
      id: 'specialization',
      title: 'Specialization',
      subtitle: 'Branches for your target professions',
      progress_percentage: 24,
      node_ids: ['software-goal'],
    },
  ],
  proof_methods: [
    {
      code: 'test_result',
      label: 'Test result',
      description: 'Progress comes from platform assessments.',
      enabled: true,
      default_for_now: true,
      requires_review: false,
    },
    {
      code: 'project_link',
      label: 'Project link',
      description: 'Attach a project or portfolio artifact.',
      enabled: true,
      default_for_now: false,
      requires_review: true,
    },
  ],
  nodes: [
    {
      id: 'foundation-logic',
      title: 'Logic and structured thinking',
      description: 'Break down problems, structure the route, and keep momentum.',
      stage_id: 'foundation',
      lane: 'core',
      category: 'foundation',
      status: 'available',
      progress_percentage: 60,
      proof_type: 'project_link',
      supported_proof_types: ['project_link', 'test_result'],
      tags: ['core'],
    },
    {
      id: 'software-goal',
      title: 'Software Engineer',
      description: 'One of the end roles in the route.',
      stage_id: 'specialization',
      lane: 'software-engineer',
      category: 'goal',
      status: 'goal',
      progress_percentage: 20,
      proof_type: 'test_result',
      supported_proof_types: ['test_result'],
      profession_slugs: ['software-engineer'],
      tags: ['goal'],
    },
  ],
  edges: [{ source: 'foundation-logic', target: 'software-goal', emphasis: 'strong' }],
  next_actions: [
    'Focus on the shared branch that unlocks several career paths.',
    'Prepare one practical artifact for the selected node.',
  ],
  source_notes: ['Career guide results from 2026-04-20 were included.'],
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
};

const renderTalentTree = () => {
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
            <TalentTree />
          </MemoryRouter>
        </ThemeProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
};

describe('TalentTree', () => {
  beforeEach(() => {
    window.localStorage.setItem('app_language', 'en');
    window.localStorage.setItem('eduhub_theme', 'light');
    skillsAPI.getTalentTree.mockResolvedValue({ data: talentTreeFixture });
    skillsAPI.saveTalentTreeProgress.mockResolvedValue({ data: { id: 1 } });
  });

  afterEach(() => {
    cleanup();
  });

  it('renders an immersive tree canvas without the old split workspace panels', async () => {
    renderTalentTree();

    expect(await screen.findByTestId('talent-tree-page')).toHaveAttribute('data-tree-theme', 'light');
    expect(screen.getByTestId('talent-tree-board')).toBeInTheDocument();
    expect(screen.getAllByTestId('talent-tree-sector-plane').length).toBeGreaterThan(0);
    expect(within(screen.getByTestId('talent-tree-board')).getAllByTestId('talent-tree-node-medallion')).toHaveLength(2);
    expect(screen.queryByTestId('talent-tree-sidebar')).not.toBeInTheDocument();
    expect(screen.queryByTestId('talent-tree-focus-panel')).not.toBeInTheDocument();
    expect(screen.queryByTestId('talent-tree-secondary-content')).not.toBeInTheDocument();
  });

  it('reflects the active dark theme on the canvas and detail overlay', async () => {
    window.localStorage.setItem('eduhub_theme', 'dark');
    renderTalentTree();

    const page = await screen.findByTestId('talent-tree-page');
    const board = screen.getByTestId('talent-tree-board');

    expect(page).toHaveAttribute('data-tree-theme', 'dark');

    fireEvent.click(within(board).getByRole('button', { name: /logic and structured thinking/i }));

    expect(screen.getByTestId('talent-tree-detail-panel')).toHaveAttribute('data-tree-theme', 'dark');
  });

  it('opens the central detail panel after clicking a skill point', async () => {
    renderTalentTree();

    const board = await screen.findByTestId('talent-tree-board');

    fireEvent.click(within(board).getByRole('button', { name: /logic and structured thinking/i }));

    const detailPanel = screen.getByTestId('talent-tree-detail-panel');

    expect(detailPanel).toHaveAttribute('data-node-status', 'available');
    expect(within(detailPanel).getByText(/logic and structured thinking/i)).toBeInTheDocument();
    expect(within(detailPanel).getByLabelText(/proof method/i)).toHaveDisplayValue('Project link');
    expect(within(detailPanel).getAllByText(/project link/i).length).toBeGreaterThan(0);
  });

  it('filters proof methods for the selected node inside the center detail panel', async () => {
    renderTalentTree();

    const board = await screen.findByTestId('talent-tree-board');

    fireEvent.click(within(board).getByRole('button', { name: /software engineer/i }));

    const detailPanel = screen.getByTestId('talent-tree-detail-panel');
    const proofMethodSelect = within(detailPanel).getByLabelText(/proof method/i);
    const proofOptions = within(proofMethodSelect).getAllByRole('option');

    expect(detailPanel).toHaveAttribute('data-node-status', 'goal');
    expect(proofOptions).toHaveLength(1);
    expect(proofOptions[0]).toHaveTextContent('Test result');
  });

  it('closes the central detail panel when the close button is pressed', async () => {
    renderTalentTree();

    const board = await screen.findByTestId('talent-tree-board');

    fireEvent.click(within(board).getByRole('button', { name: /logic and structured thinking/i }));
    fireEvent.click(screen.getByTestId('talent-tree-detail-close'));

    await waitFor(() => {
      expect(screen.queryByTestId('talent-tree-detail-panel')).not.toBeInTheDocument();
    });
  });
});
