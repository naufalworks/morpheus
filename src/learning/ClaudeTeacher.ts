/**
 * ClaudeTeacher - LLM-powered UI classification
 *
 * Integrates with Claude API for intelligent element classification
 * when Knowledge Base confidence is low (< 0.85).
 *
 * Features:
 * - Scene graph + CVL → Classification
 * - Structured JSON prompts
 * - Confidence scoring
 * - Reasoning extraction
 * - Cost tracking
 *
 * API: http://18.157.76.216:20128/v1/messages
 * Model: kr/claude-haiku-4.5 (fast, cheap)
 */

import type { SceneGraph, Context } from '../types/SceneGraph';

export interface ClassificationResult {
  label: string;
  confidence: number;
  reasoning: string;
  cvl: string;
  timestamp: number;
  cost?: number;
}

export interface ClaudeTeacherConfig {
  apiUrl?: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
  timeout?: number;
}

export class ClaudeTeacher {
  private apiUrl: string;
  private model: string;
  private temperature: number;
  private maxTokens: number;
  private timeout: number;
  private totalCalls: number = 0;
  private totalCost: number = 0;

  constructor(config: ClaudeTeacherConfig = {}) {
    this.apiUrl = config.apiUrl || 'http://18.157.76.216:20128/v1/messages';
    this.model = config.model || 'kr/claude-haiku-4.5';
    this.temperature = config.temperature || 0.3;
    this.maxTokens = config.maxTokens || 500;
    this.timeout = config.timeout || 10000;
  }

  /**
   * Classify UI element using Claude API
   */
  async classify(sceneGraph: SceneGraph, cvl: string, context?: Context): Promise<ClassificationResult> {
    const startTime = Date.now();

    try {
      const prompt = this.buildPrompt(sceneGraph, cvl, context);
      const response = await this.callClaude(prompt);
      const result = this.parseResponse(response, cvl);

      // Track metrics
      this.totalCalls++;
      const cost = this.estimateCost(prompt, response);
      this.totalCost += cost;

      return {
        ...result,
        timestamp: Date.now(),
        cost
      };
    } catch (error) {
      console.error('ClaudeTeacher classification failed:', error);
      throw new Error(`Classification failed: ${error}`);
    }
  }

  /**
   * Build classification prompt
   */
  private buildPrompt(sceneGraph: SceneGraph, cvl: string, context?: Context): string {
    const { geometry, appearance, content, structure, behavior, framework } = sceneGraph;

    return `You are a UI element classification expert. Analyze the following element and classify it.

**Element Information:**

CVL Sequence: ${cvl}

Geometry:
- Size: ${geometry.width}x${geometry.height}px (aspect ratio: ${geometry.aspectRatio.toFixed(2)})
- Border radius: ${geometry.borderRadius}px

Appearance:
- Background: ${appearance.backgroundColor}
- Text color: ${appearance.color}
- Border: ${appearance.border}
- Shadow: ${appearance.boxShadow}

Content:
- Text: "${content.text}"
- Font size: ${content.fontSize}px
- Font weight: ${content.fontWeight}
- Has icon: ${content.hasIcon}
${content.iconType ? `- Icon type: ${content.iconType}` : ''}
${content.placeholder ? `- Placeholder: "${content.placeholder}"` : ''}

Structure:
- Tag: <${structure.tagName}>
- Classes: ${structure.classes.join(', ') || 'none'}
${structure.role ? `- Role: ${structure.role}` : ''}
${structure.ariaLabel ? `- ARIA label: ${structure.ariaLabel}` : ''}
- Parent: <${structure.parent}>
${structure.id ? `- ID: ${structure.id}` : ''}

Behavior:
- Clickable: ${behavior.clickable}
- Hoverable: ${behavior.hoverable}
- Focusable: ${behavior.focusable}
- Event listeners: ${behavior.eventListeners.join(', ') || 'none'}
- Disabled: ${behavior.disabled || false}

${framework ? `Framework: ${framework.name}${framework.component ? ` (${framework.component})` : ''}` : ''}

${context?.domain ? `Domain: ${context.domain}` : ''}
${context?.url ? `URL: ${context.url}` : ''}

**Task:**
Classify this UI element into one of these categories:
- login_button, signup_button, submit_button, cancel_button, close_button
- search_input, email_input, password_input, text_input
- navigation_link, external_link, footer_link
- menu_icon, search_icon, user_icon, cart_icon
- form_container, modal_container, card_container
- heading_text, body_text, label_text
- checkbox, radio_button, toggle_switch
- dropdown_select, date_picker
- image, avatar, logo
- other (if none fit)

**Response Format (JSON only):**
{
  "label": "category_name",
  "confidence": 0.95,
  "reasoning": "Brief explanation of why this classification fits"
}

Respond with JSON only, nothing else.`;
  }

  /**
   * Call Claude API
   */
  private async callClaude(prompt: string): Promise<string> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.timeout);

    try {
      const response = await fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: this.model,
          messages: [
            {
              role: 'user',
              content: prompt
            }
          ],
          temperature: this.temperature,
          max_tokens: this.maxTokens,
          stream: false // Disable streaming
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`API error ${response.status}: ${errorText}`);
      }

      // Check if response is streaming (SSE format)
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('text/event-stream')) {
        // Handle streaming response
        return await this.parseStreamingResponse(response);
      }

      // Handle JSON response
      const text = await response.text();

      let data;
      try {
        data = JSON.parse(text);
      } catch (e) {
        throw new Error(`Failed to parse JSON response: ${text.substring(0, 200)}`);
      }

      // Handle OpenAI-compatible format (choices[0].message.content)
      if (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) {
        return data.choices[0].message.content;
      }

      // Handle Claude native format (content[0].text)
      if (data.content && data.content[0] && data.content[0].text) {
        return data.content[0].text;
      }

      throw new Error(`Invalid API response format. Response: ${JSON.stringify(data).substring(0, 200)}`);
    } catch (error) {
      clearTimeout(timeoutId);
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error(`API timeout after ${this.timeout}ms`);
      }
      throw error;
    }
  }

  /**
   * Parse streaming response (SSE format)
   */
  private async parseStreamingResponse(response: Response): Promise<string> {
    const text = await response.text();
    const lines = text.split('\n');

    let fullText = '';

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        const data = line.substring(6);

        if (data === '[DONE]') {
          break;
        }

        try {
          const parsed = JSON.parse(data);

          if (parsed.type === 'content_block_delta' && parsed.delta?.text) {
            fullText += parsed.delta.text;
          } else if (parsed.type === 'message_delta' && parsed.delta?.text) {
            fullText += parsed.delta.text;
          } else if (parsed.content && parsed.content[0]?.text) {
            fullText = parsed.content[0].text;
          }
        } catch (e) {
          // Skip invalid JSON lines
          continue;
        }
      }
    }

    if (!fullText) {
      throw new Error('No content in streaming response');
    }

    return fullText;
  }

  /**
   * Parse Claude response
   */
  private parseResponse(response: string, cvl: string): Omit<ClassificationResult, 'timestamp' | 'cost'> {
    try {
      // Extract JSON from response (handle markdown code blocks)
      let jsonStr = response.trim();

      // Remove markdown code blocks if present
      if (jsonStr.startsWith('```')) {
        jsonStr = jsonStr.replace(/```json?\n?/g, '').replace(/```\n?$/g, '').trim();
      }

      const parsed = JSON.parse(jsonStr);

      if (!parsed.label || typeof parsed.confidence !== 'number') {
        throw new Error('Invalid response format: missing label or confidence');
      }

      return {
        label: parsed.label,
        confidence: Math.max(0, Math.min(1, parsed.confidence)),
        reasoning: parsed.reasoning || 'No reasoning provided',
        cvl
      };
    } catch (error) {
      console.error('Failed to parse Claude response:', response);
      throw new Error(`Response parsing failed: ${error}`);
    }
  }

  /**
   * Estimate API call cost
   * Haiku 4.5: $0.80 per million input tokens, $4.00 per million output tokens
   */
  private estimateCost(prompt: string, response: string): number {
    // Rough estimation: 1 token ≈ 4 characters
    const inputTokens = prompt.length / 4;
    const outputTokens = response.length / 4;

    const inputCost = (inputTokens / 1_000_000) * 0.80;
    const outputCost = (outputTokens / 1_000_000) * 4.00;

    return inputCost + outputCost;
  }

  /**
   * Get usage statistics
   */
  getStats() {
    return {
      totalCalls: this.totalCalls,
      totalCost: this.totalCost,
      avgCostPerCall: this.totalCalls > 0 ? this.totalCost / this.totalCalls : 0
    };
  }

  /**
   * Reset statistics
   */
  resetStats() {
    this.totalCalls = 0;
    this.totalCost = 0;
  }
}
