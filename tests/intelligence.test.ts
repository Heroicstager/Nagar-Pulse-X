import test from 'node:test';
import assert from 'node:assert/strict';
import { SEED_ISSUES } from '../server/seedData.ts';
import {
  buildDominoGraphForIssue,
  optimizeInterventionPortfolio,
  runSimulation,
} from '../server/intelligence.ts';

test('City Domino graph has a trigger node and traceable causal edges', () => {
  const issue = SEED_ISSUES.find((item) => item.category === 'drainage_blockage');
  assert.ok(issue);
  const graph = buildDominoGraphForIssue(issue);
  assert.ok(graph.nodes.length >= 2);
  assert.ok(graph.nodes.some((node) => node.stage === 'trigger'));
  assert.ok(graph.edges.length >= 1);
  for (const edge of graph.edges) {
    assert.ok(graph.nodes.some((node) => node.id === edge.source));
    assert.ok(graph.nodes.some((node) => node.id === edge.target));
  }
});

test('optimizer never allocates more than the supplied budget', () => {
  const budget = 800_000;
  const result = optimizeInterventionPortfolio(SEED_ISSUES, budget);
  assert.ok(result.totalAllocatedInr <= budget);
  assert.ok(result.budgetUtilizationPct <= 100);
  assert.ok(result.expectedAggregateRiskReductionPct >= 0);
  assert.ok(result.expectedAggregateRiskReductionPct <= 100);
});

test('optimizer selects at most one intervention strategy per issue', () => {
  const result = optimizeInterventionPortfolio(SEED_ISSUES, 5_000_000);
  const issueIds = result.selectedInterventions.map((item) => item.issueId);
  assert.equal(new Set(issueIds).size, issueIds.length);
});

test('zero-budget optimizer returns no funded interventions', () => {
  const result = optimizeInterventionPortfolio(SEED_ISSUES, 0);
  assert.equal(result.totalAllocatedInr, 0);
  assert.equal(result.selectedInterventions.length, 0);
});

test('simulator reports a bounded risk index and respects intervention direction', () => {
  const baseline = runSimulation({
    severity: 5,
    connectedProblems: 5,
    rainfallMmHr: 70,
    costMultiplier: 1,
    budgetInr: 2_000_000,
    strategy: 'none',
  });
  const mitigated = runSimulation({
    severity: 5,
    connectedProblems: 5,
    rainfallMmHr: 70,
    costMultiplier: 1,
    budgetInr: 2_000_000,
    strategy: 'hybrid_preventive',
  });
  assert.ok(baseline.baselineRiskIndex >= 0 && baseline.baselineRiskIndex <= 100);
  assert.ok(mitigated.postInterventionRiskIndex <= mitigated.baselineRiskIndex);
});
