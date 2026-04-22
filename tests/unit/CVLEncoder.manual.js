"use strict";
/**
 * Test CVL Encoder and Decoder
 * Validates encoding and decoding of scene graphs to CVL tokens
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.testSceneGraphs = void 0;
exports.runTests = runTests;
const CVLEncoder_1 = require("../../src/core/CVLEncoder");
const CVLDecoder_1 = require("../../src/core/CVLDecoder");
// Test scene graphs based on training data analysis
const testSceneGraphs = [
    {
        name: 'Login Button',
        expectedLabel: 'login',
        sceneGraph: {
            geometry: {
                width: 100,
                height: 40,
                aspectRatio: 2.5,
                borderRadius: 8
            },
            appearance: {
                backgroundColor: '#1E90FF',
                color: '#FFFFFF',
                border: 'none',
                boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
                opacity: 1
            },
            content: {
                text: 'Log In',
                textLength: 6,
                fontSize: 14,
                fontWeight: '600',
                hasIcon: false
            },
            structure: {
                tagName: 'button',
                classes: ['btn', 'btn-primary', 'login-btn'],
                role: 'button',
                parent: 'form',
                siblings: 3,
                depth: 5
            },
            behavior: {
                clickable: true,
                hoverable: true,
                focusable: true,
                eventListeners: ['click']
            }
        }
    },
    {
        name: 'Signup Link',
        expectedLabel: 'signup',
        sceneGraph: {
            geometry: {
                width: 120,
                height: 36,
                aspectRatio: 3.33,
                borderRadius: 20
            },
            appearance: {
                backgroundColor: '#32CD32',
                color: '#FFFFFF',
                border: '1px solid #228B22',
                boxShadow: 'none',
                opacity: 1
            },
            content: {
                text: 'Get Started Free',
                textLength: 17,
                fontSize: 16,
                fontWeight: 'bold',
                hasIcon: false
            },
            structure: {
                tagName: 'a',
                classes: ['cta', 'signup-link', 'btn-primary'],
                role: 'link',
                parent: 'header',
                siblings: 5,
                depth: 3
            },
            behavior: {
                clickable: true,
                hoverable: true,
                focusable: true,
                eventListeners: ['click']
            }
        }
    },
    {
        name: 'Search Input',
        expectedLabel: 'search',
        sceneGraph: {
            geometry: {
                width: 300,
                height: 40,
                aspectRatio: 7.5,
                borderRadius: 4
            },
            appearance: {
                backgroundColor: '#FFFFFF',
                color: '#000000',
                border: '1px solid #D3D3D3',
                boxShadow: 'none',
                opacity: 1
            },
            content: {
                text: '',
                textLength: 0,
                fontSize: 14,
                fontWeight: 'normal',
                hasIcon: false,
                placeholder: 'Search...'
            },
            structure: {
                tagName: 'input',
                classes: ['search-input', 'form-control'],
                role: 'searchbox',
                ariaLabel: 'Search',
                parent: 'form',
                siblings: 2,
                depth: 4
            },
            behavior: {
                clickable: true,
                hoverable: false,
                focusable: true,
                eventListeners: ['input', 'focus']
            }
        }
    },
    {
        name: 'Menu Link',
        expectedLabel: 'menu',
        sceneGraph: {
            geometry: {
                width: 80,
                height: 50,
                aspectRatio: 1.6,
                borderRadius: 0
            },
            appearance: {
                backgroundColor: 'transparent',
                color: '#333333',
                border: 'none',
                boxShadow: 'none',
                opacity: 1
            },
            content: {
                text: 'Products',
                textLength: 8,
                fontSize: 14,
                fontWeight: '500',
                hasIcon: false
            },
            structure: {
                tagName: 'a',
                classes: ['nav-link', 'menu-item'],
                role: 'link',
                parent: 'nav',
                siblings: 6,
                depth: 3
            },
            behavior: {
                clickable: true,
                hoverable: true,
                focusable: true,
                eventListeners: ['click', 'mouseenter']
            }
        }
    },
    {
        name: 'Claim Button',
        expectedLabel: 'claim',
        sceneGraph: {
            geometry: {
                width: 150,
                height: 48,
                aspectRatio: 3.125,
                borderRadius: 8
            },
            appearance: {
                backgroundColor: '#32CD32',
                color: '#FFFFFF',
                border: 'none',
                boxShadow: '0 4px 8px rgba(0,0,0,0.2)',
                opacity: 1
            },
            content: {
                text: 'Claim Free Bonus',
                textLength: 16,
                fontSize: 16,
                fontWeight: 'bold',
                hasIcon: false
            },
            structure: {
                tagName: 'a',
                classes: ['btn', 'btn-success', 'claim-btn'],
                role: 'button',
                parent: 'div',
                siblings: 2,
                depth: 4
            },
            behavior: {
                clickable: true,
                hoverable: true,
                focusable: true,
                eventListeners: ['click']
            }
        }
    },
    {
        name: 'Close Button',
        expectedLabel: 'close',
        sceneGraph: {
            geometry: {
                width: 32,
                height: 32,
                aspectRatio: 1,
                borderRadius: 16
            },
            appearance: {
                backgroundColor: '#DC143C',
                color: '#FFFFFF',
                border: 'none',
                boxShadow: 'none',
                opacity: 1
            },
            content: {
                text: '×',
                textLength: 1,
                fontSize: 20,
                fontWeight: 'bold',
                hasIcon: false
            },
            structure: {
                tagName: 'button',
                classes: ['close-btn', 'modal-close'],
                role: 'button',
                ariaLabel: 'Close',
                parent: 'div',
                siblings: 1,
                depth: 5
            },
            behavior: {
                clickable: true,
                hoverable: true,
                focusable: true,
                eventListeners: ['click']
            }
        }
    }
];
exports.testSceneGraphs = testSceneGraphs;
function runTests() {
    console.log('='.repeat(80));
    console.log('CVL ENCODER/DECODER TEST SUITE');
    console.log('='.repeat(80));
    console.log('');
    const encoder = new CVLEncoder_1.CVLEncoder();
    const decoder = new CVLDecoder_1.CVLDecoder();
    let passed = 0;
    let failed = 0;
    for (const test of testSceneGraphs) {
        console.log(`Test: ${test.name} (Expected: ${test.expectedLabel})`);
        console.log('-'.repeat(80));
        try {
            // Encode
            const cvlSequence = encoder.encode(test.sceneGraph);
            console.log(`CVL Tokens: ${cvlSequence.raw}`);
            console.log(`Token Count: ${cvlSequence.tokens.length}`);
            // Decode
            const description = decoder.decode(cvlSequence);
            console.log(`Description: ${description}`);
            const structured = decoder.decodeStructured(cvlSequence);
            console.log(`Structured:`, JSON.stringify(structured, null, 2));
            const sentence = decoder.decodeToSentence(cvlSequence);
            console.log(`Sentence: ${sentence}`);
            // Validate
            const hasRequiredTokens = cvlSequence.tokens.length > 0 &&
                cvlSequence.tokens.some((t) => t.startsWith('E.'));
            if (hasRequiredTokens) {
                console.log('✅ PASSED');
                passed++;
            }
            else {
                console.log('❌ FAILED: Missing required tokens');
                failed++;
            }
        }
        catch (error) {
            console.log(`❌ FAILED: ${error}`);
            failed++;
        }
        console.log('');
    }
    // Summary
    console.log('='.repeat(80));
    console.log('TEST SUMMARY');
    console.log('='.repeat(80));
    console.log(`Total: ${testSceneGraphs.length}`);
    console.log(`Passed: ${passed}`);
    console.log(`Failed: ${failed}`);
    console.log(`Success Rate: ${((passed / testSceneGraphs.length) * 100).toFixed(1)}%`);
    console.log('');
    // Vocabulary stats
    const vocab = encoder.getVocabulary();
    console.log('VOCABULARY STATISTICS');
    console.log('-'.repeat(80));
    console.log(`Version: ${vocab.version}`);
    console.log(`Training Samples: ${vocab.statistics.training_samples}`);
    console.log(`Categories: ${Object.keys(vocab.categories).length}`);
    let totalTokens = 0;
    for (const [category, def] of Object.entries(vocab.categories)) {
        const categoryDef = def;
        const tokenCount = Object.keys(categoryDef.tokens).length;
        totalTokens += tokenCount;
        console.log(`  ${category} (${categoryDef.name}): ${tokenCount} tokens`);
    }
    console.log(`Total Tokens: ${totalTokens}`);
    console.log('');
    return { passed, failed, total: testSceneGraphs.length };
}
// Run tests
if (require.main === module) {
    runTests();
}
//# sourceMappingURL=CVLEncoder.manual.js.map