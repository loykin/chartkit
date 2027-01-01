export function reviewGuides(paths, read, added = []) {
  const fields = new Set()
  const documents = new Map()
  function guide(file) {
    const path = 'docs/' + file + '.md'
    if (!documents.has(path)) documents.set(path, read(path))
    return documents.get(path)
  }
  function requireSection(file, heading, prompt) {
    const label = `docs/${file}.md#${heading}`
    if (!guide(file).split(/\r?\n/).includes('## ' + heading)) throw Error(`Missing required section: ${label}`)
    fields.add(`${label} — ${prompt}`)
  }

  requireSection('playbooks/review', 'Completion criteria', 'Staged scope, untested cases and risks')
  requireSection('playbooks/testing', 'Final checks', 'Checks selected and expected results')
  if (paths.some(p => p.endsWith('.md'))) {
    requireSection('README', 'Maintaining the documentation', 'Rule location and consistency')
  }
  if (paths.some(p => /^(playground\/|package\.json$|tsup\.config\.)/.test(p))) {
    requireSection('architecture/overview', 'Package boundaries', 'Imports and distribution impact')
  }
  const source = paths.filter(p => p.startsWith('src/'))
  const production = source.filter(p => !p.includes('/__tests__/') && !/\.test\.tsx?$/.test(p))
  if (!source.length) return [...fields]
  requireSection('playbooks/testing', 'Coverage by change', 'Regression cases and observations')
  if (production.length) {
    requireSection('architecture/overview', 'Where changes belong', 'Owner and existing extension points')
    requireSection('playbooks/development', 'Getting started', 'Trace the cause and existing implementation')
    requireSection('playbooks/development', 'Fixing bugs', 'Failing test before the fix or reason inapplicable')
    requireSection('failures/README', 'Recording and retesting failures', 'Prior cases and recurrence conditions')
    requireSection('reference/contracts', 'Shared inputs and state', 'Compatibility and state ownership')
    if (production.some(p => p.startsWith('src/core/'))) {
      requireSection('architecture/components', 'Shared modules', 'Affected consumers and their checks')
    }
    const charts = production.filter(p => !/^src\/(core|styles)\//.test(p) && p !== 'src/index.ts')
    if (charts.length || production.some(p => /\/(types|index)\.ts$/.test(p))) {
      const newChart = added.some(p => charts.includes(p) && /^src\/[^/]+\/index\.ts$/.test(p))
      requireSection('playbooks/chart', newChart ? 'Adding a chart' : 'Changing an existing chart', 'API, defaults and documentation')
    }
    const renderers = guide('architecture/components').split('## Independent renderers')[1] ?? ''
    const independent = path => renderers.includes('../../src/' + path.split('/')[1] + '/')
    for (const chart of charts) {
      requireSection('architecture/components', independent(chart) ? 'Independent renderers' : 'uPlot charts', 'Chart responsibilities and shared code')
    }
    for (const file of production) {
      if (/useChart|useThemeVersion|themeObserver|Canvas|Plugin|Chart\.tsx/.test(file)) {
        requireSection('architecture/rendering', independent(file) ? 'Canvas and DOM' : 'uPlot instances', 'Lifecycle and update behavior')
      }
      if (/axis|layout|bounds|selection|event|plugin|bin|segment/i.test(file)) {
        requireSection('architecture/rendering', 'Coordinates and axes', 'Drawing and hit testing')
      }
      if (/visibility|stack|legend/i.test(file)) {
        requireSection('architecture/rendering', 'Input and display order', 'Index and visibility mapping')
      }
      if (/event|pointer|selection|visibility|pie\/|datum/i.test(file)) {
        requireSection('reference/contracts', 'Events and identity', 'Original identity and event behavior')
      }
      if (/time-series|candlestick|tooltip|timeCursor/i.test(file)) {
        requireSection('reference/contracts', 'Time axes and tooltips', 'Time and tooltip behavior')
      }
      if (file.startsWith('src/styles/')) requireSection('architecture/rendering', 'Canvas and DOM', 'Theme and layout impact')
    }
  }

  // Match the source links maintained in the records, including line anchors.
  const references = text => source.some(p => text.includes('](../../' + p + ')') || text.includes('](../../' + p + '#'))
  for (const file of ['failures/rendering', 'failures/interaction']) {
    for (const section of guide(file).split(/^## /m).slice(1)) {
      if (references(section)) {
        requireSection(file, section.split(/\r?\n/)[0], 'Regression protection')
      }
    }
  }
  for (const [, name] of guide('decisions/README').matchAll(/\]\((\d+[-\w]*)\.md\)/g)) {
    const file = 'decisions/' + name
    if (references(guide(file))) {
      requireSection(file, 'Alternatives and decision', 'How the decision applies')
    }
  }
  return [...fields]
}
