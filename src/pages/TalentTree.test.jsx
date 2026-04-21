import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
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
  edges: [
    { source: 'foundation-logic', target: 'software-goal', emphasis: 'strong' },
  ],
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
    skillsAPI.getTalentTree.mockResolvedValue({ data: talentTreeFixture });
    skillsAPI.saveTalentTreeProgress.mockResolvedValue({ data: { id: 1 } });
  });

  afterEach(() => {
    cleanup();
  });

  it('renders desktop workspace zones with sidebar, canvas, and focus panel', async () => {
    renderTalentTree();

    expect(await screen.findByRole('heading', { name: /growth from student to strong specialist/i })).toBeInTheDocument();

    const sidebar = screen.getByTestId('talent-tree-sidebar');
    const canvasPanel = screen.getByTestId('talent-tree-canvas-panel');
    const focusPanel = screen.getByTestId('talent-tree-focus-panel');

    expect(within(sidebar).getByText(/next steps/i)).toBeInTheDocument();
    expect(within(canvasPanel).getByRole('heading', { name: /branch map/i })).toBeInTheDocument();
    expect(within(focusPanel).getByText(/focus node/i)).toBeInTheDocument();
    expect(within(focusPanel).getByDisplayValue('Project link')).toBeInTheDocument();
  });

  it('switches the focus node when the user selects another stage in the sidebar', async () => {
    renderTalentTree();

    expect(await screen.findByRole('heading', { name: /growth from student to strong specialist/i })).toBeInTheDocument();

    const sidebar = screen.getByTestId('talent-tree-sidebar');
    const focusPanel = screen.getByTestId('talent-tree-focus-panel');

    fireEvent.click(within(sidebar).getByRole('button', { name: /specialization/i }));

    expect(within(focusPanel).getByText('Software Engineer')).toBeInTheDocument();
    expect(within(focusPanel).getByText(/^Goal$/i)).toBeInTheDocument();
  });

  it('shows only proof methods supported by the selected node', async () => {
    renderTalentTree();

    expect(await screen.findByRole('heading', { name: /growth from student to strong specialist/i })).toBeInTheDocument();

    const sidebar = screen.getByTestId('talent-tree-sidebar');
    const focusPanel = screen.getByTestId('talent-tree-focus-panel');

    fireEvent.click(within(sidebar).getByRole('button', { name: /specialization/i }));

    const proofMethodSelect = within(focusPanel).getByLabelText(/proof method/i);
    const proofOptions = within(proofMethodSelect).getAllByRole('option');

    expect(proofOptions).toHaveLength(1);
    expect(proofOptions[0]).toHaveTextContent('Test result');
  });
});
