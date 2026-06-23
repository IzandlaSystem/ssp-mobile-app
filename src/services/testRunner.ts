// src/services/testRunner.ts

import { useCallback, useEffect, useRef, useState } from 'react';
import { CATEGORY_ORDER, TestCase, TestCategory, TestResult } from '../types';

export class TestRunner {
    private tests = new Map<string, TestCase>();
    private results = new Map<string, TestResult>();
    private abortController: AbortController | null = null;
    private bleManager: any;

    onTestStart?: (testId: string) => void;
    onTestComplete?: (result: TestResult) => void;
    onSuiteComplete?: (results: TestResult[]) => void;

    constructor(bleManager: any) {
        this.bleManager = bleManager;
    }

    registerTests(tests: TestCase[]) {
        for (const t of tests) this.tests.set(t.id, t);
    }

    async runTest(testId: string): Promise<TestResult> {
        const test = this.tests.get(testId);
        if (!test) return this.skip(testId, `Test "${testId}" not registered`);
        if (test.requiresConnection && !this.bleManager.isConnected()) return this.skip(testId, 'Device not connected');
        if (test.dependsOn) {
            for (const dep of test.dependsOn) {
                const r = this.results.get(dep);
                if (r?.status === 'failed') return this.skip(testId, `Dependency "${dep}" failed`);
            }
        }

        const start = performance.now();
        this.onTestStart?.(testId);
        try {
            const result = await this.executeWithTimeout(test);
            const durationMs = Math.round(performance.now() - start);
            const full: TestResult = { testId: test.id, name: test.name, category: test.category, ...result, durationMs };
            this.results.set(testId, full);
            this.onTestComplete?.(full);
            return full;
        } catch (e: any) {
            const durationMs = Math.round(performance.now() - start);
            if (e?.name === 'AbortError') return this.skip(testId, 'Aborted');
            const failed: TestResult = { testId: test.id, name: test.name, category: test.category, status: 'failed', durationMs, message: e?.message ?? 'Unknown error', errorDetails: e?.stack };
            this.results.set(testId, failed);
            this.onTestComplete?.(failed);
            return failed;
        }
    }

    async runCategory(category: TestCategory): Promise<TestResult[]> {
        const categoryTests = [...this.tests.values()].filter(t => t.category === category);
        const sorted = this.sortByDeps(categoryTests);
        const results: TestResult[] = [];
        for (const test of sorted) {
            if (this.abortController?.signal.aborted) break;
            results.push(await this.runTest(test.id));
        }
        return results;
    }

    async runAll(): Promise<TestResult[]> {
        this.abortController = new AbortController();
        const all: TestResult[] = [];
        for (const category of CATEGORY_ORDER) {
            if (this.abortController.signal.aborted) break;
            all.push(...await this.runCategory(category));
        }
        this.onSuiteComplete?.(all);
        return all;
    }

    stop() { this.abortController?.abort(); }
    clearResults() { this.results.clear(); }

    private async executeWithTimeout(test: TestCase) {
        const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error(`Timeout after ${test.timeoutMs}ms`)), test.timeoutMs));
        return Promise.race([test.run(this.bleManager), timeout]);
    }

    private skip(testId: string, reason: string): TestResult {
        const test = this.tests.get(testId);
        const r: TestResult = { testId, name: test?.name ?? testId, category: test?.category ?? 'connection', status: 'skipped', durationMs: 0, message: reason };
        this.results.set(testId, r);
        this.onTestComplete?.(r);
        return r;
    }

    private sortByDeps(tests: TestCase[]): TestCase[] {
        const map = new Map(tests.map(t => [t.id, t]));
        const visited = new Set<string>();
        const sorted: TestCase[] = [];
        const visit = (id: string) => {
            if (visited.has(id)) return;
            visited.add(id);
            map.get(id)?.dependsOn?.forEach(dep => { if (map.has(dep)) visit(dep); });
            const t = map.get(id);
            if (t) sorted.push(t);
        };
        tests.forEach(t => visit(t.id));
        return sorted;
    }
}

// ── useTestRunner Hook ─────────────────────────────────────

interface TestRunnerState {
    results: Record<string, TestResult>;
    isRunning: boolean;
    currentTestId: string | null;
    suiteProgress: { passed: number; failed: number; skipped: number; total: number };
    registerTests: (tests: TestCase[]) => void;
    runAll: () => Promise<void>;
    runCategory: (category: TestCategory) => Promise<void>;
    stop: () => void;
    clearResults: () => void;
}

export function useTestRunner(bleManager: any): TestRunnerState {
    const [results, setResults] = useState<Record<string, TestResult>>({});
    const [isRunning, setIsRunning] = useState(false);
    const [currentTestId, setCurrentTestId] = useState<string | null>(null);
    const runnerRef = useRef<TestRunner | null>(null);

    useEffect(() => {
        const runner = new TestRunner(bleManager);
        runner.onTestStart = (id) => { setCurrentTestId(id); setResults(prev => ({ ...prev, [id]: { testId: id, name: '', category: 'connection', status: 'running', durationMs: 0, message: 'Running...' } })); };
        runner.onTestComplete = (r) => setResults(prev => ({ ...prev, [r.testId]: r }));
        runner.onSuiteComplete = () => { setIsRunning(false); setCurrentTestId(null); };
        runnerRef.current = runner;
    }, [bleManager]);

    const progress = {
        passed: Object.values(results).filter(r => r.status === 'passed').length,
        failed: Object.values(results).filter(r => r.status === 'failed').length,
        skipped: Object.values(results).filter(r => r.status === 'skipped').length,
        total: Object.keys(results).length,
    };

    const registerTests = useCallback((tests: TestCase[]) => {
        runnerRef.current?.registerTests(tests);
    }, []);

    const runAll = useCallback(async () => {
        if (!runnerRef.current || isRunning) return;
        setIsRunning(true);
        setResults({});
        await runnerRef.current.runAll();
    }, [isRunning]);

    const runCategory = useCallback(async (category: TestCategory) => {
        if (!runnerRef.current || isRunning) return;
        setIsRunning(true);
        await runnerRef.current.runCategory(category);
        setIsRunning(false);
        setCurrentTestId(null);
    }, [isRunning]);

    const stop = useCallback(() => { runnerRef.current?.stop(); setIsRunning(false); setCurrentTestId(null); }, []);
    const clearResults = useCallback(() => { runnerRef.current?.clearResults(); setResults({}); }, []);

    return { results, isRunning, currentTestId, suiteProgress: progress, registerTests, runAll, runCategory, stop, clearResults };
}
