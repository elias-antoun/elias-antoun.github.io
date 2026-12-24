import { describe, it, expect } from 'vitest';
import { readdirSync } from 'node:fs';
import { AREAS, projectAreas } from '../src/lib/project-areas';

describe('project filter areas', () => {
  it('covers every project folder, and only those', () => {
    // A project missing here would show under "All" and vanish from every filter.
    expect(Object.keys(projectAreas).sort()).toEqual(readdirSync('src/content/projects').sort());
  });

  it('leaves no project without an area and no area without a project', () => {
    const used = Object.values(projectAreas);
    for (const areas of used) expect(areas.length).toBeGreaterThan(0);
    for (const area of AREAS) expect(used.flat()).toContain(area);
  });
});
