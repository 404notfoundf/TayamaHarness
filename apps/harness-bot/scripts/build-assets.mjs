#!/usr/bin/env node
/**
 * Harness Bot 技能资产构建器（P0）
 *
 * 输入：
 *   ../../skills/**            源技能包（只读）
 *   ./assets/detect.json       项目检测规则
 *   ./assets/params/*.json    语言/框架渲染参数
 *
 * 输出（全部由本脚本重建）：
 *   ./assets/skills-rendered/{lang}/**     渲染后的技能（kebab-case name，<64k 字符）
 *   ./assets/skills-rendered/common/**     跨语言通用技能
 *   ./assets/apply-harness/**              apply-harness 拆分后的 router + references
 *   ./assets/templates/**                  项目初始化模板（运行时渲染）
 *   ./assets/registry.json                 L0 技能索引
 *   ./assets/build-report.json             构建与校验报告
 *
 * 纪律：
 *   - 源仓库不做任何修改；
 *   - 任何 name 非 kebab-case、文件 ≥64,000 字符、残留未知占位符，构建即失败；
 *   - 渲染是幂等的，重复执行产出相同（时间戳除外）。
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeSourceDigest } from './assets-digest.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BOT_ROOT = path.resolve(HERE, '..');
const REPO_ROOT = path.resolve(BOT_ROOT, '..', '..');
const SRC_SKILLS = path.join(REPO_ROOT, 'skills');
const ASSETS = path.join(BOT_ROOT, 'assets');
const OUT_SKILLS = path.join(ASSETS, 'skills-rendered');
const OUT_APPLY = path.join(ASSETS, 'apply-harness');
const OUT_TEMPLATES = path.join(ASSETS, 'templates');

const MAX_SKILL_CHARS = 64_000;
const KEBAB = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const KEEP_PLACEHOLDERS = new Set(['PROJECT_NAME', 'PLACEHOLDER']);

const LANGS = [
  { key: 'java', dir: 'harness-java', langTag: '-java' },
  { key: 'python', dir: 'harness-python', langTag: '-python' },
  { key: 'go', dir: 'harness-golang', langTag: '-golang' },
  { key: 'rust', dir: 'harness-rust', langTag: '-rust' },
  { key: 'frontend', dir: 'harness-front', langTag: '-front' },
];

/** 10 个由 core 模板渲染的流水线技能 */
const PIPELINE_SKILLS = [
  'arch-review',
  'coding-skill',
  'deploy-verify',
  'diagnosing-bugs',
  'expert-reviewer',
  'handoff',
  'harness-me',
  'harnessing',
  'unit-test-ci',
  'unit-test-write',
];

const STAGE_BY_SKILL = {
  harnessing: { key: 'analyzing', label: '① 需求分析' },
  'harness-me': { key: 'analyzing', label: '① 需求打磨' },
  'impact-analysis': { key: 'impact', label: '编码前影响面' },
  'tech-design': { key: 'design', label: '技术方案' },
  'coding-skill': { key: 'coding', label: '② 编码实现' },
  'unit-test-write': { key: 'testing', label: '③ 单元测试编写' },
  'expert-reviewer': { key: 'reviewing', label: '④ 专家评审' },
  'human-review-guide': { key: 'human-review', label: '意图级人工审查' },
  'unit-test-ci': { key: 'ci', label: '⑤ CI 与质量门禁' },
  'deploy-verify': { key: 'verifying', label: '⑥ 部署验证' },
  'harness-loop-run': { key: 'loop', label: '自主收敛循环' },
  'harness-status': { key: 'status', label: '变更状态总览' },
  handoff: { key: 'handoff', label: '上下文交接' },
  'arch-review': { key: 'arch-review', label: '架构体检' },
  'diagnosing-bugs': { key: 'diagnosing', label: 'Bug 诊断' },
  research: { key: 'research', label: '外部事实查证' },
  'domain-modeling': { key: 'domain-modeling', label: '领域语言维护' },
};

const TAG_RULES = [
  [/需求|拷问|打磨|澄清/, ['requirements', 'harnessing']],
  [/编码|实现|落地/, ['coding', 'implementation']],
  [/测试|单测|覆盖率|unit test/i, ['testing', 'coverage']],
  [/评审|审查|review/i, ['review', 'quality']],
  [/门禁|CI|质量|静态分析/i, ['ci', 'gate', 'quality']],
  [/部署|冒烟|回滚|发布/, ['deploy', 'verify', 'release']],
  [/架构|分层|依赖/, ['architecture']],
  [/数据库|SQL|迁移|表结构/i, ['database', 'migration']],
  [/缓存|Redis/i, ['cache', 'redis']],
  [/消息|Kafka|RocketMQ/i, ['messaging']],
  [/日志|观测|指标|trace/i, ['observability', 'logging']],
  [/安全|脱敏|加密|鉴权/, ['security']],
  [/性能|GC|火焰图|慢 ?SQL/i, ['performance']],
  [/K8s|Kubernetes|容器/i, ['kubernetes', 'deploy']],
  [/HTTP|Feign|客户端/i, ['http']],
  [/调度|定时|幂等/, ['scheduler']],
  [/Excel|导入|导出/i, ['excel']],
  [/对象存储|OSS|上传/i, ['oss', 'storage']],
  [/事件|EventBus/i, ['eventbus']],
  [/Mock|契约/i, ['mock', 'contract']],
  [/重构/, ['refactor']],
  [/复盘|度量|趋势/, ['retro', 'metrics']],
  [/变更日志|changelog/i, ['changelog']],
  [/规范|标准/, ['standard']],
  [/知识|wiki|文档/, ['knowledge']],
  [/冲突|merge|rebase/i, ['git', 'merge-conflict']],
  [/交接|handoff/i, ['handoff', 'context']],
  [/诊断|bug/i, ['debugging', 'diagnosis']],
  [/端到端|e2e/i, ['e2e', 'testing']],
];

/** 技能默认优先级：流水线阶段越高越优先，辅助技能最低 */
const PRIORITY_BY_SKILL = {
  harnessing: 100,
  'harness-me': 99,
  'impact-analysis': 98,
  'tech-design': 97,
  'coding-skill': 95,
  'unit-test-write': 90,
  'expert-reviewer': 85,
  'human-review-guide': 84,
  'unit-test-ci': 80,
  'deploy-verify': 75,
  'harness-loop-run': 70,
  'harness-status': 60,
  handoff: 50,
  'arch-review': 55,
  'diagnosing-bugs': 55,
};

function log(msg) {
  process.stdout.write(`[build-assets] ${msg}\n`);
}

async function exists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function readJson(p) {
  return JSON.parse(await fs.readFile(p, 'utf8'));
}

async function writeJson(p, value) {
  await fs.mkdir(path.dirname(p), { recursive: true });
  await fs.writeFile(p, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

async function walk(dir) {
  const out = [];
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const e of entries.sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(full)));
    else if (e.isFile()) out.push(full);
  }
  return out;
}

/** 极简 YAML frontmatter：只接受 key: value 单行（含引号） */
function parseFrontmatter(text) {
  const normalized = text.replace(/^\uFEFF/, '');
  if (!normalized.startsWith('---')) return { data: {}, body: normalized };
  const end = normalized.indexOf('\n---', 3);
  if (end === -1) return { data: {}, body: normalized };
  const raw = normalized.slice(3, end).replace(/^\r?\n/, '');
  const data = {};
  for (const line of raw.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim();
    let value = line.slice(idx + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    data[key] = value;
  }
  return { data, body: normalized.slice(end + 4) };
}

function stringifyFrontmatter(data, body) {
  const lines = Object.entries(data).map(([k, v]) => `${k}: ${v}`);
  return `---\n${lines.join('\n')}\n---\n${body.replace(/^\r?\n/, '')}`;
}

function slugify(input, fallback = 'section') {
  const slug = String(input)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || fallback;
}

const D2_BLOCK_RE = /\{\{([A-Z0-9_]+)\}\}/g;

function renderTemplate(text, params) {
  let out = text;
  for (let i = 0; i < 6; i += 1) {
    const next = out.replace(D2_BLOCK_RE, (match, key) => {
      if (KEEP_PLACEHOLDERS.has(key)) return match;
      if (Object.prototype.hasOwnProperty.call(params, key)) return String(params[key]);
      return match;
    });
    if (next === out) break;
    out = next;
  }
  return out;
}

function unresolvedPlaceholders(text) {
  const found = new Set();
  for (const m of text.matchAll(D2_BLOCK_RE)) {
    if (!KEEP_PLACEHOLDERS.has(m[1])) found.add(m[1]);
  }
  return [...found].sort();
}

function deriveTags(name, description, frontmatter) {
  const tags = new Set();
  for (const token of String(name).split('-')) {
    if (token.length >= 2) tags.add(token);
  }
  if (frontmatter.language) tags.add(frontmatter.language);
  if (frontmatter.frameworks) {
    for (const f of String(frontmatter.frameworks).split(',')) {
      if (f.trim()) tags.add(f.trim());
    }
  }
  const hay = `${name} ${description}`;
  for (const [re, list] of TAG_RULES) {
    if (re.test(hay)) list.forEach((t) => tags.add(t));
  }
  return [...tags].sort();
}

function deriveStage(name, frontmatter) {
  const preset = STAGE_BY_SKILL[name];
  if (preset) return preset;
  if (frontmatter.stage) return { key: 'custom', label: frontmatter.stage };
  return { key: 'general', label: '通用' };
}

function mergeParams(langConfig, framework, buildTool) {
  const params = {};
  Object.assign(params, langConfig.common ?? {});
  const fw = langConfig.frameworks?.[framework];
  if (fw?.params) Object.assign(params, fw.params);
  const bt = langConfig.buildTools?.[buildTool];
  if (bt?.params) Object.assign(params, bt.params);
  params.LANGUAGE ??= langConfig.displayName;
  params.LANG_TAG ??= langConfig.langTag;
  return params;
}

async function copyDirRaw(srcDir, destDir) {
  const files = await walk(srcDir);
  for (const file of files) {
    const rel = path.relative(srcDir, file);
    const dest = path.join(destDir, rel);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.copyFile(file, dest);
  }
}

async function copyDirRendered(srcDir, destDir, params) {
  const files = await walk(srcDir);
  for (const file of files) {
    const rel = path.relative(srcDir, file);
    const dest = path.join(destDir, rel);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    if (file.endsWith('.md')) {
      const raw = await fs.readFile(file, 'utf8');
      await fs.writeFile(dest, renderTemplate(raw, params), 'utf8');
    } else {
      await fs.copyFile(file, dest);
    }
  }
}

const LANG_SUFFIX = /-(java|python|golang|rust|front)$/;

function collectSkillMeta({
  id,
  file,
  relPath,
  language,
  frameworks,
  frameworkParams,
  template = null,
}) {
  const raw = requireReadFileSync(file);
  const { data } = parseFrontmatter(raw);
  const name = data.name || id;
  const baseName = name.replace(LANG_SUFFIX, '');
  const stage = deriveStage(baseName, data);
  const tags = deriveTags(name, data.description || '', {
    ...data,
    language: language === 'common' ? undefined : language,
    frameworks: frameworks.join(','),
  });
  return {
    kind: 'skill',
    id,
    name,
    description: data.description || '',
    language: language === 'common' ? 'common' : language,
    frameworks,
    stage: stage.key,
    stageLabel: stage.label,
    tags,
    requires: [],
    priority: PRIORITY_BY_SKILL[baseName] ?? PRIORITY_BY_SKILL[name] ?? 40,
    chars: raw.length,
    path: relPath,
    template,
    installable: data['disable-model-invocation'] !== 'true',
    frameworkParams,
  };
}

// 同步读仅用于 registry 元数据（文件已在内存/磁盘，量级可控）
import { readFileSync } from 'node:fs';
function requireReadFileSync(file) {
  return readFileSync(file, 'utf8');
}

async function buildSkills(paramsByLang) {
  await fs.rm(OUT_SKILLS, { recursive: true, force: true });
  await fs.mkdir(OUT_SKILLS, { recursive: true });

  const coreSkillsDir = path.join(SRC_SKILLS, 'harness-core', 'skills');
  const commonSkills = (await fs.readdir(coreSkillsDir, { withFileTypes: true }))
    .filter((e) => e.isDirectory() && !PIPELINE_SKILLS.includes(e.name))
    .map((e) => e.name)
    .sort();

  const registry = [];

  // 语言技能的未渲染模板：运行时按项目框架参数重新渲染（避免为每个框架组合落一份快照）
  const OUT_SKILL_TEMPLATES = path.join(ASSETS, 'skill-templates');
  await fs.rm(OUT_SKILL_TEMPLATES, { recursive: true, force: true });
  await fs.mkdir(OUT_SKILL_TEMPLATES, { recursive: true });
  const OUT_RULE_TEMPLATES = path.join(ASSETS, 'rule-templates');
  await fs.rm(OUT_RULE_TEMPLATES, { recursive: true, force: true });
  await fs.mkdir(OUT_RULE_TEMPLATES, { recursive: true });

  for (const lang of LANGS) {
    const langConfig = await readJson(path.join(ASSETS, 'params', `${lang.key}.json`));
    const langOut = path.join(OUT_SKILLS, lang.key);
    await fs.mkdir(langOut, { recursive: true });

    // 1) 流水线技能：每语言一份默认框架快照 + 未渲染模板；运行时按项目框架重渲染
    const frameworks = Object.keys(langConfig.frameworks ?? {}).filter((f) => f !== 'unknown');
    const detectRules = (await readJson(path.join(ASSETS, 'detect.json'))).rules.filter(
      (r) => r.language === lang.key,
    );
    const defaultRule =
      detectRules.find((r) => r.framework !== 'unknown') ??
      detectRules[0] ?? { framework: 'unknown', buildTool: 'default' };
    const defaultCombo = { framework: defaultRule.framework, buildTool: defaultRule.buildTool };
    const defaultParams = mergeParams(langConfig, defaultCombo.framework, defaultCombo.buildTool);

    for (const skill of PIPELINE_SKILLS) {
      const srcSkillDir = path.join(coreSkillsDir, skill);
      if (!(await exists(srcSkillDir))) {
        throw new Error(`流水线技能模板缺失：${srcSkillDir}`);
      }
      const templateDir = path.join(OUT_SKILL_TEMPLATES, lang.key, skill);
      await copyDirRaw(srcSkillDir, templateDir);

      const destDir = path.join(OUT_SKILLS, lang.key, skill);
      await copyDirRendered(srcSkillDir, destDir, defaultParams);

      const skillFile = path.join(destDir, 'SKILL.md');
      const raw = await fs.readFile(skillFile, 'utf8');
      const { data, body } = parseFrontmatter(raw);
      const id = `${skill}${lang.langTag}`;
      const rendered = stringifyFrontmatter(
        {
          ...data,
          name: id,
          language: lang.key,
          frameworks: frameworks.join(','),
          stage: data.stage || STAGE_BY_SKILL[skill]?.label || '',
          tags: deriveTags(id, data.description || '', {
            language: lang.key,
            frameworks: defaultCombo.framework,
          }).join(','),
          requires: '',
          priority: String(PRIORITY_BY_SKILL[skill] ?? 40),
        },
        renderTemplate(body, defaultParams),
      );
      await fs.writeFile(skillFile, rendered, 'utf8');
      registry.push(
        collectSkillMeta({
          id,
          file: skillFile,
          relPath: path.relative(ASSETS, skillFile).split(path.sep).join('/'),
          language: lang.key,
          frameworks,
          frameworkParams: defaultCombo,
          template: path
            .relative(ASSETS, path.join(templateDir, 'SKILL.md'))
            .split(path.sep)
            .join('/'),
        }),
      );
    }

    // 2) 语言专属技能
    const langPackSkills = path.join(SRC_SKILLS, lang.dir, 'skills');
    if (await exists(langPackSkills)) {
      const entries = (await fs.readdir(langPackSkills, { withFileTypes: true }))
        .filter((e) => e.isDirectory())
        .map((e) => e.name)
        .sort();
      for (const name of entries) {
        const destDir = path.join(langOut, name);
        await copyDirRendered(path.join(langPackSkills, name), destDir, defaultParams);
        const templateDir = path.join(OUT_SKILL_TEMPLATES, lang.key, name);
        await copyDirRaw(path.join(langPackSkills, name), templateDir);

        const skillFile = path.join(destDir, 'SKILL.md');
        if (!(await exists(skillFile))) continue;
        const raw = await fs.readFile(skillFile, 'utf8');
        const { data, body } = parseFrontmatter(raw);
        const rendered = stringifyFrontmatter(
          {
            ...data,
            name: name.replace(/[^a-z0-9-]/g, '-'),
            language: lang.key,
            frameworks: frameworks.join(','),
            tags: deriveTags(name, data.description || '', {
              language: lang.key,
              frameworks: defaultCombo.framework,
            }).join(','),
            requires: '',
            priority: '60',
          },
          renderTemplate(body, defaultParams),
        );
        await fs.writeFile(skillFile, rendered, 'utf8');
        registry.push(
          collectSkillMeta({
            id: path.basename(path.dirname(skillFile)),
            file: skillFile,
            relPath: path.relative(ASSETS, skillFile).split(path.sep).join('/'),
            language: lang.key,
            frameworks,
            frameworkParams: defaultCombo,
            template: path
              .relative(ASSETS, path.join(templateDir, 'SKILL.md'))
              .split(path.sep)
              .join('/'),
          }),
        );
      }
    }

    // 3) 规则：core 通用 + 语言特有（同名覆盖）
    const rulesOut = path.join(langOut, '_rules');
    const coreRules = path.join(SRC_SKILLS, 'harness-core', 'rules');
    for (const [srcDir, prefix] of [
      [coreRules, 'core'],
      [path.join(SRC_SKILLS, lang.dir, 'rules'), lang.key],
    ]) {
      if (!(await exists(srcDir))) continue;
      let ruleIndex = 0;
      const templateLang = prefix === 'core' ? 'common' : lang.key;
      for (const name of (await fs.readdir(srcDir)).filter((n) => n.endsWith('.md')).sort()) {
        ruleIndex += 1;
        const raw = await fs.readFile(path.join(srcDir, name), 'utf8');
        const dest = path.join(rulesOut, name);
        await fs.mkdir(path.dirname(dest), { recursive: true });
        await fs.writeFile(dest, renderTemplate(raw, defaultParams), 'utf8');
        const templateDest = path.join(OUT_RULE_TEMPLATES, templateLang, name);
        await fs.mkdir(path.dirname(templateDest), { recursive: true });
        await fs.writeFile(templateDest, raw, 'utf8');
        registry.push({
          kind: 'rule',
          id: `${prefix}-rule-${ruleIndex}`,
          name: name.replace(/\.md$/, ''),
          description: raw.split(/\r?\n/).find((l) => l.startsWith('# '))?.slice(2) ?? name,
          language: prefix === 'core' ? 'common' : lang.key,
          frameworks: [],
          stage: 'general',
          stageLabel: '规则',
          tags: ['rule', prefix],
          requires: [],
          priority: 30,
          chars: raw.length,
          path: path.relative(ASSETS, dest).split(path.sep).join('/'),
        });
      }
    }
  }

  // 4) 跨语言通用技能
  const commonOut = path.join(OUT_SKILLS, 'common');
  for (const name of commonSkills) {
    const destDir = path.join(commonOut, name);
    const params = mergeParams(
      { language: 'common', displayName: 'Common', langTag: '', common: {} },
      'unknown',
      'default',
    );
    await copyDirRendered(path.join(coreSkillsDir, name), destDir, params);
    const skillFile = path.join(destDir, 'SKILL.md');
    if (!(await exists(skillFile))) continue;
    const raw = await fs.readFile(skillFile, 'utf8');
    const { data, body } = parseFrontmatter(raw);
    const id = data.name || name;
    if (unresolvedPlaceholders(raw).length) {
      // 通用技能不应依赖语言参数；保留原样是可接受的，但记录到报告
    }
    const rendered = stringifyFrontmatter(
      {
        ...data,
        name: id,
        language: 'common',
        frameworks: '',
        tags: deriveTags(id, data.description || '', {}).join(','),
        requires: '',
        priority: '40',
      },
      body,
    );
    await fs.writeFile(skillFile, rendered, 'utf8');
    registry.push(
      collectSkillMeta({
        id,
        file: skillFile,
        relPath: path.relative(ASSETS, skillFile).split(path.sep).join('/'),
        language: 'common',
        frameworks: [],
        frameworkParams: null,
      }),
    );
  }

  return { registry, commonSkills };
}

async function buildApplyHarness() {
  const src = path.join(SRC_SKILLS, 'apply-harness', 'SKILL.md');
  const raw = await fs.readFile(src, 'utf8');
  const { data, body } = parseFrontmatter(raw);
  const lines = body.split(/\r?\n/);

  await fs.rm(OUT_APPLY, { recursive: true, force: true });
  const stepsDir = path.join(OUT_APPLY, 'references', 'steps');
  const fwDir = path.join(OUT_APPLY, 'references', 'frameworks');
  await fs.mkdir(stepsDir, { recursive: true });
  await fs.mkdir(fwDir, { recursive: true });

  const paramIndex = lines.findIndex((l) => /^##\s+参数表/.test(l.trim()));
  const mainLines = paramIndex === -1 ? lines : lines.slice(0, paramIndex);
  const paramLines = paramIndex === -1 ? [] : lines.slice(paramIndex + 1);

  // 按 "### Step" 切分步骤
  const steps = [];
  let current = null;
  for (const line of mainLines) {
    if (/^###\s+Step\b/.test(line.trim())) {
      if (current) steps.push(current);
      const title = line.replace(/^###\s+/, '').trim();
      current = { title, lines: [line] };
    } else if (current) {
      current.lines.push(line);
    }
  }
  if (current) steps.push(current);

  const stepIndex = [];
  steps.forEach((step, i) => {
    const title = step.title;
    const numberMatch = title.match(/^Step\s+([0-9.]+)/i);
    const number = numberMatch ? numberMatch[1].replace(/\./g, '-') : String(i + 1);
    const file = `step-${number}.md`;
    const content = [
      `# ${title}`,
      '',
      `> 来源：apply-harness/SKILL.md；拆分序号 ${number}。仅按需读取本步骤，不要整体加载。`,
      '',
      ...step.lines.slice(1),
    ].join('\n');
    stepIndex.push({ title, file: `references/steps/${file}`, chars: content.length });
    // 同步写由 buildApplyHarness 的调用方完成（保持函数纯净）
    step.content = content;
    step.file = path.join(stepsDir, file);
  });

  for (const step of steps) {
    await fs.writeFile(step.file, renderTemplate(step.content, {}), 'utf8');
  }

  // 参数表按 "### 语言 — 框架" 切分
  const fwSections = [];
  let fwCurrent = null;
  let fwPreamble = [];
  for (const line of paramLines) {
    if (/^###\s+/.test(line.trim())) {
      if (fwCurrent) fwSections.push(fwCurrent);
      fwCurrent = { title: line.replace(/^###\s+/, '').trim(), lines: [line] };
    } else if (fwCurrent) {
      fwCurrent.lines.push(line);
    } else {
      fwPreamble.push(line);
    }
  }
  if (fwCurrent) fwSections.push(fwCurrent);

  const fwIndex = [];
  fwSections.forEach((section, i) => {
    const langMatch = section.title.match(/^(Java|Python|Go|Rust|Frontend)/i);
    const lang = langMatch ? langMatch[1].toLowerCase() : 'common';
    const file = `${String(i + 1).padStart(2, '0')}-${lang}.md`;
    const content = [
      `# ${section.title}`,
      '',
      `> 来源：apply-harness/SKILL.md「参数表」；框架参数块 ${i + 1}。`,
      '',
      ...section.lines.slice(1),
    ].join('\n');
    fwIndex.push({
      title: section.title,
      file: `references/frameworks/${file}`,
      chars: content.length,
    });
    section.file = path.join(fwDir, file);
    section.content = content;
  });

  for (const section of fwSections) {
    await fs.writeFile(section.file, section.content, 'utf8');
  }

  const fwIndexText = [
    `# 框架参数索引`,
    '',
    `> 由构建脚本从 \`apply-harness/SKILL.md\`「参数表」自动拆分，共 ${fwIndex.length} 个参数块。`,
    `> 按检测到的 (language, framework, buildTool) 选择对应块；未列出的框架询问用户确认，不要猜。`,
    '',
    '| # | 框架参数块 | 文件 | 字符 |',
    '|---|---|---|---|',
    ...fwIndex.map(
      (s, i) => `| ${i + 1} | ${s.title.replace(/\|/g, '\\|')} | \`${s.file.replace('references/frameworks/', '')}\` | ${s.chars} |`,
    ),
    '',
  ].join('\n');
  await fs.writeFile(path.join(fwDir, 'INDEX.md'), fwIndexText, 'utf8');

  const router = [
    `# apply-harness 路由索引`,
    '',
    `> 由构建脚本从源 \`apply-harness/SKILL.md\`（${raw.length} 字符）自动拆分。`,
    `> Bot 初始化项目时先读本索引，再按步骤读取 \`references/steps/*.md\` 与对应框架参数块，**不要整体加载源技能**。`,
    '',
    `## 步骤索引`,
    '',
    '| # | 步骤 | 文件 | 字符 |',
    '|---|---|---|---|',
    ...stepIndex.map((s, i) => `| ${i + 1} | ${s.title.replace(/\|/g, '\\|')} | \`${s.file}\` | ${s.chars} |`),
    '',
    `## 框架参数`,
    '',
    `共 ${fwIndex.length} 个参数块（Java / Python / Go / Rust / Frontend 各主流框架与构建工具组合），完整索引见 [\`references/frameworks/INDEX.md\`](references/frameworks/INDEX.md)。`,
    '',
    `## 使用方式`,
    '',
    '1. 读步骤 1（检测）→ 用 `assets/detect.json` 的机器规则得到 language/framework/buildTool；',
    '2. 读步骤 2–7 生成 `.harness/`，参数取自 `assets/params/{lang}.json`，不要猜命令；',
    '3. 未验证命令留空并在摘要卡片标注 `unverified`；',
    '4. 生成后提交 `chore(harness): apply harness for <project>`，由审批卡确认。',
    '',
  ].join('\n');

  await fs.writeFile(path.join(OUT_APPLY, 'router.md'), router, 'utf8');
  return { routerChars: router.length, stepIndex, fwIndex, sourceChars: raw.length, data };
}

async function buildTemplates() {
  const src = path.join(SRC_SKILLS, 'harness-core', 'templates');
  await fs.rm(OUT_TEMPLATES, { recursive: true, force: true });
  const files = await walk(src);
  for (const file of files) {
    const rel = path.relative(src, file);
    const dest = path.join(OUT_TEMPLATES, rel);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.copyFile(file, dest);
  }
  return files.length;
}

function validate(registry, applyInfo) {
  const errors = [];
  const warnings = [];

  for (const entry of registry) {
    if (entry.kind !== 'skill') continue;
    if (!KEBAB.test(entry.name)) {
      errors.push(`name 非 kebab-case: ${entry.name} (${entry.path})`);
    }
    if (entry.chars >= MAX_SKILL_CHARS) {
      errors.push(`技能超过 ${MAX_SKILL_CHARS} 字符: ${entry.name} = ${entry.chars}`);
    }
    if (entry.kind === 'skill' && entry.chars > 20_000) {
      warnings.push(`技能偏大（>20k）：${entry.name} = ${entry.chars}`);
    }
  }

  for (const lang of LANGS) {
    const names = new Set(
      registry.filter((e) => e.kind === 'skill' && e.language === lang.key).map((e) => e.name),
    );
    for (const skill of PIPELINE_SKILLS) {
      if (!names.has(`${skill}${lang.langTag}`)) {
        errors.push(`缺少流水线技能：${skill}${lang.langTag}`);
      }
    }
  }

  if (applyInfo.routerChars > 12_000) {
    errors.push(`router.md 超过 12KB: ${applyInfo.routerChars}`);
  }

  return { errors, warnings };
}

async function main() {
  log(`repo root: ${REPO_ROOT}`);
  log(`source skills: ${SRC_SKILLS}`);

  const paramsByLang = {};
  for (const lang of LANGS) {
    paramsByLang[lang.key] = await readJson(path.join(ASSETS, 'params', `${lang.key}.json`));
  }

  const built = await buildSkills(paramsByLang);
  log(`渲染技能/规则条目：${built.registry.length}`);

  const applyInfo = await buildApplyHarness();
  log(
    `apply-harness 拆分：${applyInfo.stepIndex.length} 步 / ${applyInfo.fwIndex.length} 框架块，router ${applyInfo.routerChars} 字符`,
  );

  const templateCount = await buildTemplates();
  log(`模板文件：${templateCount}`);

  // 扫描所有渲染产物，校验残留占位符与大小
  const renderedFiles = await walk(OUT_SKILLS);
  const placeholderIssues = [];
  for (const file of renderedFiles.filter((f) => f.endsWith('.md'))) {
    const text = await fs.readFile(file, 'utf8');
    const left = unresolvedPlaceholders(text);
    if (left.length) {
      placeholderIssues.push({
        file: path.relative(ASSETS, file).split(path.sep).join('/'),
        placeholders: left,
      });
    }
  }

  const validation = validate(built.registry, applyInfo);
  if (placeholderIssues.length) {
    for (const issue of placeholderIssues.slice(0, 50)) {
      validation.errors.push(`残留占位符 ${issue.placeholders.join(',')}: ${issue.file}`);
    }
    if (placeholderIssues.length > 50) {
      validation.warnings.push(`另有 ${placeholderIssues.length - 50} 个文件含残留占位符`);
    }
  }

  // 去重：同一 id 可能因多框架组合重复，registry 保留全部（路由按 framework 选），
  // 但 L0 常驻视图由运行时按项目框架过滤。
  const registry = {
    version: 1,
    generatedAt: new Date().toISOString(),
    source: { repo: 'tayama-harness-skills', skillsMaxChars: MAX_SKILL_CHARS },
    languages: LANGS.map((l) => ({
      key: l.key,
      langTag: l.langTag,
      skillPack: l.dir,
      displayName: paramsByLang[l.key].displayName,
      frameworks: Object.keys(paramsByLang[l.key].frameworks ?? {}),
      buildTools: Object.keys(paramsByLang[l.key].buildTools ?? {}),
    })),
    installer: {
      router: 'apply-harness/router.md',
      sourceChars: applyInfo.sourceChars,
      steps: applyInfo.stepIndex,
      frameworks: applyInfo.fwIndex,
    },
    skills: built.registry,
    stats: {
      total: built.registry.length,
      skills: built.registry.filter((e) => e.kind === 'skill').length,
      rules: built.registry.filter((e) => e.kind === 'rule').length,
      commonSkills: built.commonSkills.length,
    },
  };

  await writeJson(path.join(ASSETS, 'registry.json'), registry);

  const report = {
    ok: validation.errors.length === 0,
    generatedAt: registry.generatedAt,
    sourceDigest: await computeSourceDigest(),
    stats: registry.stats,
    applyHarness: {
      sourceChars: applyInfo.sourceChars,
      routerChars: applyInfo.routerChars,
      steps: applyInfo.stepIndex.length,
      frameworks: applyInfo.fwIndex.length,
    },
    errors: validation.errors,
    warnings: validation.warnings,
  };
  await writeJson(path.join(ASSETS, 'build-report.json'), report);

  if (validation.errors.length) {
    log(`构建失败：${validation.errors.length} 个错误`);
    for (const e of validation.errors.slice(0, 30)) log(`  ✗ ${e}`);
    process.exitCode = 1;
    return;
  }
  log(`构建成功：${registry.stats.skills} 个技能 / ${registry.stats.rules} 条规则`);
  if (validation.warnings.length) {
    log(`警告 ${validation.warnings.length} 条（见 assets/build-report.json）`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
