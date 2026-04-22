/**
 * Test CVL Encoder and Decoder
 * Validates encoding and decoding of scene graphs to CVL tokens
 */
import type { SceneGraph } from '../../src/types/SceneGraph';
declare const testSceneGraphs: {
    name: string;
    sceneGraph: SceneGraph;
    expectedLabel: string;
}[];
declare function runTests(): {
    passed: number;
    failed: number;
    total: number;
};
export { runTests, testSceneGraphs };
//# sourceMappingURL=CVLEncoder.manual.d.ts.map