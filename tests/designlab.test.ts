import { describe, expect, it } from 'vitest';
import type { DesignElement, DesignProject } from '../src/types/design';
import {
  computeSnapAndGuides,
  repositionElementsForFormat,
} from '../src/utils/canvasMath';
import { generateProjectSvgString } from '../src/utils/exporter';
import {
  isSafeImageSrc,
  validateAndParseProjectJson,
} from '../src/utils/security';

describe('DesignLab Canvas Math & Format Resizing', () => {
  it('proportionally repositions and scales elements when switching artboard format', () => {
    const elements: DesignElement[] = [
      {
        id: 't1',
        type: 'text',
        name: 'Sarlavha',
        x: 100,
        y: 100,
        width: 800,
        height: 100,
        rotation: 0,
        opacity: 1,
        visible: true,
        locked: false,
        text: 'Salom DesignLab',
        fontSize: 60,
      },
    ];

    const resized = repositionElementsForFormat(elements, 1000, 1000, 1000, 500);
    expect(resized[0].fontSize).toBe(30);
    expect(resized[0].width).toBe(400);
    // Original center Y was 150/1000 = 0.15 => new center Y = 75, new height = 50 => y = 50
    expect(resized[0].y).toBe(50);
  });

  it('snaps moving elements to canvas center and emits alignment guides', () => {
    const moving = { id: 'm1', x: 444, y: 100, width: 200, height: 100 };
    // Center of 1080 canvas is 540. Moving center is 544 -> within 8px threshold
    const res = computeSnapAndGuides(moving, [], 1080, 1080, {
      gridSize: 20,
      snapToGrid: false,
      showGuides: true,
      snapThreshold: 8,
    });
    expect(res.x).toBe(440); // 440 + 100 = 540
    expect(res.guides).toContainEqual({ axis: 'x', position: 540 });
  });
});

describe('DesignLab Security & JSON Import Sanitization', () => {
  it('blocks unsafe image URLs and SVG XSS data URIs', () => {
    expect(isSafeImageSrc('/src/assets/images/hero.jpg')).toBe(true);
    expect(isSafeImageSrc('https://example.com/photo.png')).toBe(true);
    expect(isSafeImageSrc('data:image/png;base64,iVBORw0KGgo=')).toBe(true);
    expect(isSafeImageSrc('javascript:alert(1)')).toBe(false);
    expect(isSafeImageSrc('data:image/svg+xml;base64,PHN2Zz4=')).toBe(false);
  });

  it('sanitizes imported JSON projects and strips malicious image elements', () => {
    const raw = JSON.stringify({
      name: 'Test Loyiha',
      formatId: 'instagram-post',
      width: 1080,
      height: 1080,
      background: { type: 'solid', color: '#070911' },
      elements: [
        {
          id: 'bad-img',
          type: 'image',
          name: 'XSS',
          x: 0,
          y: 0,
          width: 100,
          height: 100,
          src: 'javascript:alert(1)',
        },
        {
          id: 'ok-txt',
          type: 'text',
          name: 'Sarlavha',
          x: 99999,
          y: 120,
          width: 400,
          height: 80,
          opacity: 5,
          text: 'Xavfsiz matn',
        },
      ],
    });

    const parsed = validateAndParseProjectJson(raw);
    expect(parsed.elements).toHaveLength(1);
    expect(parsed.elements[0].id).toBe('ok-txt');
    expect(parsed.elements[0].x).toBe(8000); // clamped
    expect(parsed.elements[0].opacity).toBe(1); // clamped
  });
});

describe('DesignLab SVG Exporter', () => {
  it('generates clean escaped SVG without UI chrome', () => {
    const project: DesignProject = {
      id: 'p1',
      name: 'Reklama',
      formatId: 'youtube-thumbnail',
      width: 1280,
      height: 720,
      background: {
        type: 'linear-gradient',
        color: '#070911',
        gradientFrom: '#070911',
        gradientTo: '#3B0764',
        gradientAngle: 135,
      },
      elements: [
        {
          id: 's1',
          type: 'shape',
          name: 'Kapsula',
          x: 100,
          y: 100,
          width: 300,
          height: 80,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          shape: 'pill',
          fill: { type: 'solid', color: '#EC4899' },
        },
        {
          id: 't1',
          type: 'text',
          name: 'Matn',
          x: 120,
          y: 120,
          width: 260,
          height: 40,
          rotation: 0,
          opacity: 1,
          visible: true,
          locked: false,
          text: 'Aksiya <50%> & Bonus',
          fontFamily: 'Outfit',
          fontSize: 28,
          fontWeight: 700,
          fill: { type: 'solid', color: '#FFFFFF' },
        },
      ],
      createdAt: 1,
      updatedAt: 1,
    };

    const svg = generateProjectSvgString(project);
    expect(svg).toContain('viewBox="0 0 1280 720"');
    expect(svg).toContain('linearGradient id="artboard-bg"');
    expect(svg).toContain('Aksiya &lt;50%&gt; &amp; Bonus');
    expect(svg).not.toContain('<script');
  });
});
