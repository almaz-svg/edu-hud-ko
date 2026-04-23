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

  it('renders the route board with medallion selectors and state markers', async () => {
    renderTalentTree();

    expect(await screen.findByRole('heading', { name: /growth from student to strong specialist/i })).toBeInTheDocument();

    const board = screen.getByTestId('talent-tree-board');
    const medallions = within(board).getAllByTestId('talent-tree-node-medallion');

    expect(medallions).toHaveLength(2);
    expect(medallions[0]).toHaveAttribute('aria-pressed', 'true');
    expect(medallions[0]).toHaveAttribute('data-node-status', 'available');
  });

  it('uses board-oriented copy for the canvas heading and view controls', async () => {
    renderTalentTree();

    expect(await screen.findByRole('heading', { name: /growth from student to strong specialist/i })).toBeInTheDocument();

    const sidebar = screen.getByTestId('talent-tree-sidebar');
    const canvasPanel = screen.getByTestId('talent-tree-canvas-panel');

    expect(within(canvasPanel).getByRole('heading', { name: /route board/i })).toBeInTheDocument();
    expect(within(sidebar).getByRole('button', { name: /^overview$/i })).toBeInTheDocument();
    expect(within(sidebar).getByRole('button', { name: /^route$/i })).toBeInTheDocument();
    expect(within(sidebar).getByRole('button', { name: /^detail$/i })).toBeInTheDocument();
  });

  it('renders medallion internals for ring and glyph and keeps selection in sync', async () => {
    renderTalentTree();

    expect(await screen.findByTestId('talent-tree-board')).toBeInTheDocument();

    const board = screen.getByTestId('talent-tree-board');
    const foundationNode = within(board).getByRole('button', { name: /logic and structured thinking/i });

    expect(within(foundationNode).getByTestId('talent-tree-node-ring')).toBeInTheDocument();
    expect(within(foundationNode).getByTestId('talent-tree-node-glyph')).toBeInTheDocument();

    fireEvent.click(within(board).getByRole('button', { name: /software engineer/i }));

    expect(foundationNode).toHaveAttribute('aria-pressed', 'false');
    expect(within(board).getByRole('button', { name: /software engineer/i })).toHaveAttribute('aria-pressed', 'true');
  });

  it('keeps a compact hero above the tactical workspace', async () => {
    renderTalentTree();

    const hero = await screen.findByTestId('talent-tree-hero');

    expect(within(hero).getByRole('heading', { name: /growth from student to strong specialist/i })).toBeInTheDocument();
    expect(screen.getByTestId('talent-tree-sidebar')).toBeInTheDocument();
    expect(screen.getByTestId('talent-tree-canvas-panel')).toBeInTheDocument();
    expect(screen.getByTestId('talent-tree-focus-panel')).toBeInTheDocument();
  });

  it('keeps the focus summary in sync with the selected node state', async () => {
    renderTalentTree();

    expect(await screen.findByRole('heading', { name: /growth from student to strong specialist/i })).toBeInTheDocument();

    const board = screen.getByTestId('talent-tree-board');
    const focusPanel = screen.getByTestId('talent-tree-focus-panel');
    const focusSummary = within(focusPanel).getByTestId('talent-tree-focus-summary');

    expect(focusSummary).toHaveAttribute('data-node-status', 'available');
    expect(within(focusSummary).getByText(/project link/i)).toBeInTheDocument();

    fireEvent.click(within(board).getByRole('button', { name: /software engineer/i }));

    expect(focusSummary).toHaveAttribute('data-node-status', 'goal');
    expect(within(focusSummary).getByText(/test result/i)).toBeInTheDocument();
  });

  it('switches the focus node when the user selects another stage in the sidebar', async () => {
    renderTalentTree();

    expect(await screen.findByRole('heading', { name: /growth from student to strong specialist/i })).toBeInTheDocument();

    const sidebar = screen.getByTestId('talent-tree-sidebar');
    const focusPanel = screen.getByTestId('talent-tree-focus-panel');
    const focusSummary = within(focusPanel).getByTestId('talent-tree-focus-summary');

    fireEvent.click(within(sidebar).getByRole('button', { name: /specialization/i }));

    expect(within(focusPanel).getByText('Software Engineer')).toBeInTheDocument();
    expect(focusSummary).toHaveAttribute('data-node-status', 'goal');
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
