#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""把技能包新版本同步进已有项目的 .harness/，再注册到当前 AI 工具目录。

默认更新 .harness/skills/、.harness/scripts/、.harness/hooks/，并按宿主新建或合并 hooks 配置；不覆盖已确认的 rules / wiki / change。

用法（业务项目根目录，Cursor 项目级示例）::

    npx skills update
    python .agents/skills/apply-harness/scripts/upgrade-harness.py --yes
"""
from __future__ import annotations

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

PIPELINE_SKILLS = [
    "arch-review",
    "coding-skill",
    "deploy-verify",
    "diagnosing-bugs",
    "expert-reviewer",
    "handoff",
    "harness-me",
    "harnessing",
    "unit-test-ci",
    "unit-test-write",
]

COMMON_SKILLS = [
    "domain-modeling",
    "research",
    "resolving-merge-conflicts",
    "redis-cache-wrapper",
    "database-migration-toolkit",
    "kafka-toolkit",
    "k8s-release-toolkit",
    "performance-toolkit",
    "security-toolkit",
    "rocketmq-toolkit",
    "rabbitmq-toolkit",
    "grpc-toolkit",
    "http-client-toolkit",
    "logging-toolkit",
    "scheduler-toolkit",
    "oss-toolkit",
    "excel-toolkit",
    "db-encrypt-toolkit",
    "eventbus-toolkit",
    "harness-status",
    "harness-loop-run",
    "harness-quality",
    "harness-relate",
    "harness-e2e",
    "harness-db-design",
    "harness-api-mock",
    "harness-refactor",
    "harness-retro",
    "harness-ship",
    "harness-changelog",
    "harness-standard",
    "legacy-bootstrap",
    "knowledge-health",
    "knowledge-aging",
    "impact-analysis",
    "tech-design",
    "human-review-guide",
    "repo-discovery",
    "onboard-newbie",
]

LANG_DIRS = {
    "java": "harness-java",
    "python": "harness-python",
    "golang": "harness-golang",
    "rust": "harness-rust",
    "front": "harness-front",
}

LANG_ALIASES = {
    "go": "golang",
    "frontend": "front",
}

SKILL_DIR_CANDIDATES = {
    "java": ("java",),
    "python": ("python",),
    "golang": ("golang", "go"),
    "rust": ("rust",),
    "front": ("front", "frontend"),
}

OWNER_TABLE = {
    "语言/运行时": "LANGUAGE_RUNTIME",
    "框架": "FRAMEWORK_VER",
    "构建工具": "BUILD_TOOL",
    "测试框架": "TEST_FRAMEWORK",
    "覆盖率工具": "COV_TOOL",
    "代码规范检查": "LINT_TOOL",
    "架构约束守护": "ARCH_TEST_TOOL",
    "数据库访问": "DB_ACCESS",
}

TOOL_TARGETS = [
    {"env": "REASONIX", "dir": ".reasonix", "dest": (".reasonix", "skills"), "name": "Reasonix"},
    {"env": "CLAUDE_CODE", "dir": ".claude", "dest": (".claude", "skills"), "name": "Claude Code"},
    {"env": "CLINE", "dir": ".cline", "dest": (".cline", "skills"), "name": "Cline"},
    {"dir": ".cursor", "dest": (".cursor", "skills"), "name": "Cursor"},
    {"env": "OPENAI_API_KEY", "dir": ".codex", "dest": (".codex", "skills"), "name": "Codex"},
    {"dir": ".qoder", "dest": (".qoder", "skills"), "name": "Qoder"},
    {"dir": ".vscode", "dest": (".vscode", "agent-skills"), "name": "VS Code Agent Skills"},
    {"dir": ".github", "dest": (".github", "skills"), "name": "GitHub Copilot"},
]

PLACEHOLDER_RE = re.compile(r"\{\{([A-Z][A-Z0-9_]*)\}\}")
TEXT_FILE_RE = re.compile(r"\.(md|json|ya?ml|txt|sh|mjs|ts|tpl)$", re.I)


class Ctx:
    def __init__(self, dry_run: bool):
        self.dry_run = dry_run

    def log(self, msg: str) -> None:
        print(msg)


def parse_args(argv: list[str]) -> argparse.Namespace:
    p = argparse.ArgumentParser(
        description="Harness 技能升级（默认覆盖 skills / scripts / hooks，并合并宿主 hooks，不改 rules）",
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="已确认过的 rules、wiki、CONTEXT、changes/<id>、owner 一律不覆盖。",
    )
    p.add_argument("--project", default=str(Path.cwd()), help="目标项目根目录（默认 cwd）")
    p.add_argument("--source", default="", help="技能包位置：仓库根，或 npx 装好的 .agents/skills")
    p.add_argument("--lang", default="", help="java | python | golang | rust | front（也接受 go / frontend）")
    p.add_argument("--yes", "-y", action="store_true", help="不询问，直接写盘")
    p.add_argument("--dry-run", action="store_true", help="只打印计划")
    p.add_argument("--no-register", action="store_true", help="不复制到 AI 工具技能目录")
    p.add_argument("--all-tools", action="store_true", help="注册到检测到的全部工具目录")
    p.add_argument("--prune", action="store_true", help="删除技能包里已不存在的旧技能目录")
    p.add_argument("--with-rules", action="store_true", help="连 .harness/rules/ 一起覆盖")
    p.add_argument("--with-templates", action="store_true", help="更新 _TEMPLATE 与 *-FORMAT.md")
    p.add_argument("--full", action="store_true", help="等同 --with-rules --with-templates")
    p.add_argument("--refresh-owner", action="store_true", help="按模板重渲染 owner.md")
    args = p.parse_args(argv)
    if args.full:
        args.with_rules = True
        args.with_templates = True
    args.project = str(Path(args.project).resolve())
    if args.source:
        args.source = str(Path(args.source).resolve())
    args.register = not args.no_register
    return args


def as_pack_root(directory: Path | None) -> Path | None:
    if directory is None or not directory.is_dir():
        return None
    if (directory / "harness-core" / "rules").exists():
        return directory.resolve()
    nested = directory / "skills" / "harness-core" / "rules"
    if nested.exists():
        return (directory / "skills").resolve()
    return None


def find_pack_root(source: str, project: Path, script_dir: Path) -> Path:
    tries = []
    if source:
        tries.append(Path(source))
    tries.extend(
        [
            script_dir.parent.parent,
            script_dir.parent,
            project / ".agents" / "skills",
            project / ".cursor" / "skills",
            project / ".claude" / "skills",
            project / ".reasonix" / "skills",
            project / ".codex" / "skills",
        ]
    )
    for t in tries:
        hit = as_pack_root(t)
        if hit:
            return hit
    raise SystemExit(
        "找不到技能包源（需要 harness-core/rules）。\n"
        "请先在项目根执行 npx skills update，或 --source 指向本仓库根 / .agents/skills"
    )


def list_dirs(p: Path) -> list[str]:
    if not p.is_dir():
        return []
    return sorted(e.name for e in p.iterdir() if e.is_dir())


def copy_dir(src: Path, dest: Path, ctx: Ctx) -> None:
    if not src.exists():
        return
    ctx.log(f"COPY  {src} -> {dest}")
    if ctx.dry_run:
        return
    dest.mkdir(parents=True, exist_ok=True)
    for ent in src.iterdir():
        to = dest / ent.name
        if ent.is_dir():
            if to.exists():
                shutil.rmtree(to)
            shutil.copytree(ent, to)
        else:
            shutil.copy2(ent, to)


def write_file(dest: Path, content: str, ctx: Ctx) -> None:
    ctx.log(f"WRITE {dest}")
    if ctx.dry_run:
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(content, encoding="utf-8", newline="\n")


def rm_dir(dest: Path, ctx: Ctx) -> None:
    ctx.log(f"RM    {dest}")
    if ctx.dry_run:
        return
    shutil.rmtree(dest, ignore_errors=True)


def canonical_lang(name: str) -> str:
    key = (name or "").strip().lower()
    return LANG_ALIASES.get(key, key)


def skill_dir_name(harness_dir: Path, lang: str) -> str:
    skills = harness_dir / "skills"
    for candidate in SKILL_DIR_CANDIDATES.get(lang, (lang,)):
        if (skills / candidate).is_dir():
            return candidate
    return SKILL_DIR_CANDIDATES.get(lang, (lang,))[0]


def detect_lang(harness_dir: Path, forced: str) -> str:
    if forced:
        lang = canonical_lang(forced)
        if lang not in LANG_DIRS:
            raise SystemExit(f"--lang 必须是 {' | '.join(LANG_DIRS)}（也接受 go / frontend）")
        return lang
    skills = harness_dir / "skills"
    found = []
    for lang, candidates in SKILL_DIR_CANDIDATES.items():
        if any((skills / name).is_dir() for name in candidates):
            found.append(lang)
    if len(found) == 1:
        return found[0]
    if not found:
        raise SystemExit("无法从 .harness/skills/ 推断语言，请加 --lang")
    raise SystemExit(f"检测到多种语言目录: {', '.join(found)}，请加 --lang")


def placeholder_keys(text: str) -> list[str]:
    return sorted(set(PLACEHOLDER_RE.findall(text)))


def normalize_dep(value: str) -> str:
    text = (value or "").replace("<br/>", "\n").replace("<br>", "\n").strip()
    if text in ("（空）", "(空)", "空"):
        return ""
    return text


def apply_params(text: str, params: dict[str, str]) -> str:
    def repl(m: re.Match[str]) -> str:
        key = m.group(1)
        if key not in params:
            return m.group(0)
        val = str(params[key])
        if key in ("DEP_TOOLS", "DEP_PROJECT", "DEP_RUNNERS"):
            val = normalize_dep(val)
        return val

    return PLACEHOLDER_RE.sub(repl, text)


def harvest_from_owner(owner_text: str, params: dict[str, str]) -> None:
    m_name = re.search(r"你是 \*\*(.+?)\*\* 的 Owner Agent", owner_text)
    if m_name:
        params["PROJECT_NAME"] = m_name.group(1)
    m_desc = re.search(r"精通 (.+?) 的资深应用负责人", owner_text)
    if m_desc:
        params["LANGUAGE_DESC"] = m_desc.group(1)
    for label, key in OWNER_TABLE.items():
        m = re.search(rf"\|\s*{re.escape(label)}\s*\|\s*(.+?)\s*\|", owner_text)
        if m:
            params[key] = m.group(1).strip()


def harvest_standalone_placeholder(template: str, rendered: str, template_line: str) -> str | None:
    t_lines = template.splitlines()
    r_lines = rendered.splitlines()
    try:
        at = t_lines.index(template_line)
    except ValueError:
        return None
    prev = ""
    for line in reversed(t_lines[:at]):
        if line.strip():
            prev = line.strip()
            break
    if not prev or "{{" in prev:
        return None
    for idx, rendered_line in enumerate(r_lines):
        if rendered_line.strip() != prev:
            continue
        for nxt in r_lines[idx + 1 :]:
            value = nxt.strip()
            if not value:
                continue
            if "{{" in value:
                return None
            return value
    return None


def harvest_by_line_align(template: str, rendered: str, params: dict[str, str]) -> None:
    r_lines = rendered.splitlines()
    for line in template.splitlines():
        if "{{" not in line:
            continue
        parts = re.split(r"\{\{([A-Z][A-Z0-9_]*)\}\}", line)
        if len(parts) < 3:
            continue
        literal = PLACEHOLDER_RE.sub("", line).strip()
        if not literal:
            only = PLACEHOLDER_RE.fullmatch(line.strip())
            if only and only.group(1) not in params:
                harvested = harvest_standalone_placeholder(template, rendered, line)
                if harvested is not None:
                    params[only.group(1)] = harvested
            continue
        rx = "^"
        names: list[str] = []
        for i, part in enumerate(parts):
            if i % 2 == 0:
                rx += re.escape(part)
            else:
                names.append(part)
                rx += r"([\s\S]+?)"
        rx += "$"
        try:
            cre = re.compile(rx)
        except re.error:
            continue
        for rl in r_lines:
            m = cre.match(rl)
            if not m:
                continue
            for idx, name in enumerate(names):
                if name not in params:
                    params[name] = m.group(idx + 1)
            break


def harvest_name_field(skill_md: str, params: dict[str, str], mapping: dict[str, str]) -> None:
    m = re.search(r'^name:\s*"?([^"\n]+)"?\s*$', skill_md, re.M)
    if not m:
        return
    name = m.group(1).strip()
    for prefix, key in mapping.items():
        if name == prefix:
            params[key] = prefix
            if key == "HARNESSING_CMD" and "LANG_TAG" not in params:
                params["LANG_TAG"] = ""
        elif name.startswith(prefix) and len(name) > len(prefix):
            params[key] = name
            rest = name[len(prefix) :]
            if key != "HARNESSING_CMD" and rest.startswith("-") and "LANG_TAG" not in params:
                params["LANG_TAG"] = rest


def harvest_from_bootstrap(script_text: str, params: dict[str, str]) -> None:
    m = re.search(r"RUNNERS=\((.*?)\)", script_text)
    if m and "DEP_RUNNERS" not in params and "{{" not in m.group(1):
        params["DEP_RUNNERS"] = m.group(1).strip()
    for key, marker in (
        ("DEP_TOOLS", "HARNESS_DEP_TOOLS"),
        ("DEP_PROJECT", "HARNESS_DEP_PROJECT"),
    ):
        block = re.search(
            rf"{marker}\n(.*?)\n{marker}",
            script_text,
            re.S,
        )
        if block and key not in params and "{{" not in block.group(1):
            params[key] = block.group(1).strip("\n")
    if "DEP_TOOLS" not in params:
        old = re.search(r"TOOLS=\(\n(.*?)\n\)", script_text, re.S)
        if old and "{{" not in old.group(1):
            params["DEP_TOOLS"] = old.group(1).strip("\n")
    if "DEP_PROJECT" not in params:
        old = re.search(r"PROJECT=\(\n(.*?)\n\)", script_text, re.S)
        if old and "{{" not in old.group(1):
            params["DEP_PROJECT"] = old.group(1).strip("\n")


def harvest_quoted_assign(script_text: str, params: dict[str, str], mapping: dict[str, str]) -> None:
    for var, key in mapping.items():
        if key in params:
            continue
        m = re.search(rf'^{re.escape(var)}="(.*)"\s*$', script_text, re.M)
        if m and "{{" not in m.group(1):
            params[key] = m.group(1)


def harvest_from_old_ci(skill_text: str, params: dict[str, str]) -> None:
    cmds: list[str] = []
    in_fence = False
    for line in skill_text.splitlines():
        if line.strip() == "```":
            in_fence = not in_fence
            continue
        if not in_fence:
            continue
        s = line.strip()
        if (
            not s
            or s.startswith("#")
            or s.startswith("stage-")
            or s.startswith("bash ")
            or s.startswith("grep ")
            or s.startswith("扫描")
        ):
            continue
        s = s.split("#")[0].strip()
        if s:
            cmds.append(s)
    if len(cmds) < 8:
        return
    ordered = [
        "DEP_CMD",
        "BUILD_CMD",
        "VET_CMD",
        "LINT_CMD",
        None,
        "ARCH_TEST_CMD",
        None,
        "COV_CMD",
        "SECURITY_CMD",
        "INTEGRATION_CMD",
    ]
    for idx, key in enumerate(ordered):
        if key and key not in params and idx < len(cmds):
            params[key] = cmds[idx]
    if "TEST_CMD" not in params and len(cmds) >= 7:
        params["TEST_CMD"] = cmds[6]
    if "RACE_DETECT_ARG" not in params and len(cmds) >= 5 and params.get("TEST_CMD"):
        race_line = cmds[4]
        test_cmd = params["TEST_CMD"]
        if race_line.startswith(test_cmd):
            params["RACE_DETECT_ARG"] = race_line[len(test_cmd) :].strip()
        elif race_line.endswith(" -race"):
            params["RACE_DETECT_ARG"] = "-race"
            if "TEST_CMD" not in params:
                params["TEST_CMD"] = race_line[: -len(" -race")].strip()
    m = re.search(r"文件≤(\d+)行", skill_text)
    if m and "FILE_LIMIT" not in params:
        params["FILE_LIMIT"] = m.group(1)


def collect_params(harness_dir: Path, lang: str, pack_root: Path) -> dict[str, str]:
    params_path = harness_dir / ".apply-params.json"
    params: dict[str, str] = {}
    if params_path.is_file():
        raw = params_path.read_text(encoding="utf-8-sig")
        loaded = json.loads(raw)
        params = {str(k): "" if v is None else str(v) for k, v in loaded.items()}

    owner_path = harness_dir / "agents" / "owner.md"
    if not owner_path.is_file():
        owner_path = harness_dir / "owner.md"
    if owner_path.is_file():
        harvest_from_owner(owner_path.read_text(encoding="utf-8"), params)

    lang_dir = harness_dir / "skills" / skill_dir_name(harness_dir, lang)
    for skill in PIPELINE_SKILLS:
        rendered = lang_dir / skill / "SKILL.md"
        template = pack_root / "harness-core" / "skills" / skill / "SKILL.md"
        if not rendered.is_file() or not template.is_file():
            continue
        r = rendered.read_text(encoding="utf-8")
        t = template.read_text(encoding="utf-8")
        if skill == "unit-test-ci":
            harvest_from_old_ci(r, params)
        harvest_by_line_align(t, r, params)
        if skill == "coding-skill":
            tag = re.search(r'^name:\s*"?coding-skill([^"\n]*)"?', r, re.M)
            if tag and "LANG_TAG" not in params:
                params["LANG_TAG"] = tag.group(1)
        if skill == "harnessing":
            harvest_name_field(r, params, {"harnessing": "HARNESSING_CMD"})
        if skill == "harness-me":
            harvest_name_field(r, params, {"harness-me": "HARNESS_ME_NAME"})
        if skill == "arch-review":
            harvest_name_field(r, params, {"arch-review": "ARCH_REVIEW_CMD"})

    bootstrap = harness_dir / "scripts" / "bootstrap-tools.sh"
    if bootstrap.is_file():
        harvest_from_bootstrap(bootstrap.read_text(encoding="utf-8"), params)
    check_style = harness_dir / "scripts" / "check-style.sh"
    if check_style.is_file():
        harvest_quoted_assign(
            check_style.read_text(encoding="utf-8"),
            params,
            {"LINT_CMD": "LINT_CMD", "LINT_TOOL": "LINT_TOOL", "FILE_LIMIT": "FILE_LIMIT"},
        )
    static_analysis = harness_dir / "scripts" / "static-analysis.sh"
    if static_analysis.is_file():
        harvest_quoted_assign(
            static_analysis.read_text(encoding="utf-8"),
            params,
            {"VET_CMD": "VET_CMD", "LINT_CMD": "LINT_CMD", "LINT_TOOL": "LINT_TOOL"},
        )
    coverage = harness_dir / "scripts" / "coverage.sh"
    if coverage.is_file():
        harvest_quoted_assign(
            coverage.read_text(encoding="utf-8"),
            params,
            {"COV_CMD": "COV_CMD", "COV_TOOL": "COV_TOOL"},
        )
    arch_check = harness_dir / "scripts" / "arch-check.sh"
    if arch_check.is_file():
        harvest_quoted_assign(
            arch_check.read_text(encoding="utf-8"),
            params,
            {"ARCH_TEST_CMD": "ARCH_TEST_CMD", "ARCH_TEST_TOOL": "ARCH_TEST_TOOL"},
        )
    security = harness_dir / "scripts" / "security-scan.sh"
    if security.is_file():
        harvest_quoted_assign(
            security.read_text(encoding="utf-8"),
            params,
            {"SECURITY_CMD": "SECURITY_CMD"},
        )

    lang_defaults = {
        "java": {
            "LANGUAGE": "Java",
            "LANG_TAG": "-java",
            "SRC_EXT": "java",
            "FORMAT_CHECK_CMD": "mvn spotless:check",
            "DEP_CMD": "mvn dependency:tree",
            "BUILD_CMD": "mvn compile",
            "TEST_CMD": "mvn test",
            "LINT_CMD": "mvn checkstyle:check",
            "COV_CMD": "mvn jacoco:report",
            "INTEGRATION_CMD": "",
            "DEP_RUNNERS": "mvn",
            "DEP_TOOLS": "",
            "DEP_PROJECT": (
                "lint|maven-checkstyle-plugin|pom.xml|maven-checkstyle-plugin|在 pom 添加 maven-checkstyle-plugin\n"
                "vet|spotbugs-maven-plugin|pom.xml|spotbugs-maven-plugin|添加 spotbugs-maven-plugin\n"
                "cov|jacoco-maven-plugin|pom.xml|jacoco-maven-plugin|添加 jacoco-maven-plugin\n"
                "cov|assertj-core|pom.xml|assertj-core|test scope 添加 assertj-core"
            ),
        },
        "python": {
            "LANGUAGE": "Python",
            "LANG_TAG": "-python",
            "SRC_EXT": "py",
            "FORMAT_CHECK_CMD": "black --check .",
            "DEP_CMD": "pip install",
            "BUILD_CMD": "python -m compileall .",
            "TEST_CMD": "python -m pytest",
            "LINT_CMD": "flake8 .",
            "COV_CMD": "pytest --cov",
            "VET_CMD": "mypy .",
            "INTEGRATION_CMD": "",
            "DEP_RUNNERS": "python pip",
            "DEP_TOOLS": (
                "lint|flake8|pip install flake8\n"
                "lint|black|pip install black\n"
                "vet|mypy|pip install mypy\n"
                "cov|pytest-cov|pip install pytest-cov"
            ),
            "DEP_PROJECT": "",
        },
        "golang": {
            "LANGUAGE": "Go",
            "LANG_TAG": "-golang",
            "SRC_EXT": "go",
            "FORMAT_CHECK_CMD": "gofmt -l .",
            "DEP_CMD": "go mod tidy",
            "BUILD_CMD": "go build ./...",
            "TEST_CMD": "go test ./...",
            "LINT_CMD": "golangci-lint run",
            "COV_CMD": "go test -cover ./...",
            "VET_CMD": "go vet ./...",
            "SECURITY_CMD": "gosec ./...",
            "INTEGRATION_CMD": "go test -tags=integration ./...",
            "RACE_DETECT_ARG": "-race",
            "DEP_RUNNERS": "go",
            "DEP_TOOLS": (
                "lint|golangci-lint|go install github.com/golangci/golangci-lint/cmd/golangci-lint@latest\n"
                "vet|staticcheck|go install honnef.co/go/tools/cmd/staticcheck@latest"
            ),
            "DEP_PROJECT": "",
        },
        "rust": {
            "LANGUAGE": "Rust",
            "LANG_TAG": "-rust",
            "SRC_EXT": "rs",
            "FORMAT_CHECK_CMD": "cargo fmt -- --check",
            "DEP_CMD": "cargo fetch",
            "BUILD_CMD": "cargo build",
            "TEST_CMD": "cargo test",
            "LINT_CMD": "cargo clippy -- -D warnings",
            "COV_CMD": "cargo llvm-cov --summary-only",
            "VET_CMD": "cargo check",
            "SECURITY_CMD": "cargo audit",
            "INTEGRATION_CMD": "cargo test --test integration",
            "DEP_RUNNERS": "cargo",
            "DEP_TOOLS": (
                "lint|clippy|rustup component add clippy\n"
                "cov|cargo-llvm-cov|cargo install cargo-llvm-cov"
            ),
            "DEP_PROJECT": "",
        },
        "front": {
            "LANGUAGE": "Frontend",
            "LANG_TAG": "-front",
            "SRC_EXT": "ts",
            "DEP_CMD": "npm ci",
            "BUILD_CMD": "npm run build",
            "TEST_CMD": "npm test",
            "LINT_CMD": "npm run lint",
            "COV_CMD": "npm run test:coverage",
            "VET_CMD": "npm run typecheck",
            "ARCH_TEST_CMD": "npx depcruise src",
            "SECURITY_CMD": "npm audit --omit=dev",
            "INTEGRATION_CMD": "npm run test:e2e",
            "FORMAT_CHECK_CMD": "npx prettier --check .",
            "DEP_RUNNERS": "npm",
            "DEP_TOOLS": (
                "lint|eslint|npm install -D eslint\n"
                "lint|prettier|npm install -D prettier\n"
                "cov|c8|npm install -D c8\n"
                "all|vitest|npm install -D vitest"
            ),
            "DEP_PROJECT": "all|eslint|package.json|eslint|在 package.json 声明 eslint",
        },
    }
    for k, v in lang_defaults.get(lang, {}).items():
        params.setdefault(k, v)
    params.setdefault("HARNESSING_CMD", "harnessing")
    params.setdefault("HARNESS_ME_NAME", "harness-me")
    params.setdefault("ARCH_REVIEW_CMD", f"arch-review{params.get('LANG_TAG', '')}")
    params.setdefault("FORMAT_CHECK_CMD", "")
    params.setdefault("SRC_EXT", "")
    params.setdefault("FILE_LIMIT", "500")
    params.setdefault("DEP_RUNNERS", "")
    params.setdefault("DEP_TOOLS", "")
    params.setdefault("DEP_PROJECT", "")
    build_tool = params.get("BUILD_TOOL", "")
    if lang == "java" and "gradle" in build_tool.lower() and params.get("DEP_RUNNERS") in ("", "mvn"):
        params["DEP_RUNNERS"] = "./gradlew"
        params["DEP_TOOLS"] = ""
        params["DEP_PROJECT"] = (
            "lint|checkstyle|build.gradle|checkstyle|应用 checkstyle 插件\n"
            "cov|jacoco|build.gradle|jacoco|应用 jacoco 插件\n"
            "cov|assertj-core|build.gradle|assertj|testImplementation assertj"
        )
    for key in ("DEP_RUNNERS", "DEP_TOOLS", "DEP_PROJECT"):
        params[key] = normalize_dep(params.get(key, ""))
    return params


def render_tree(src_dir: Path, dest_dir: Path, params: dict[str, str], ctx: Ctx) -> None:
    if not src_dir.exists():
        return
    ctx.log(f"RENDER {src_dir} -> {dest_dir}")

    def walk(from_dir: Path, to_dir: Path) -> None:
        for ent in from_dir.iterdir():
            s = from_dir / ent.name
            d = to_dir / ent.name
            if ent.is_dir():
                if not ctx.dry_run:
                    d.mkdir(parents=True, exist_ok=True)
                walk(s, d)
                continue
            if TEXT_FILE_RE.search(s.name):
                out = apply_params(s.read_text(encoding="utf-8"), params)
                left = placeholder_keys(out)
                if left:
                    raise SystemExit(f"{s.relative_to(src_dir)} 仍有未替换占位符: {', '.join(left)}")
                write_file(d, out, ctx)
            else:
                ctx.log(f"COPY  {s} -> {d}")
                if not ctx.dry_run:
                    d.parent.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(s, d)

    if not ctx.dry_run:
        dest_dir.mkdir(parents=True, exist_ok=True)
    walk(src_dir, dest_dir)


HOST_JSON_HOOKS = (
    {
        "name": "Claude Code",
        "config": (".claude", "settings.json"),
        "tpl": ("hooks", "settings.json.tpl"),
        "detect": "claude",
    },
    {
        "name": "Gemini CLI",
        "config": (".gemini", "settings.json"),
        "tpl": ("hooks", "gemini", "settings.json.tpl"),
        "detect": "gemini",
    },
    {
        "name": "Codex",
        "config": (".codex", "hooks.json"),
        "tpl": ("hooks", "codex", "hooks.json.tpl"),
        "detect": "codex",
    },
)

HOST_PLUGIN_HOOKS = (
    {
        "name": "Cline",
        "dir": ".cline",
        "dest": (".cline", "plugins", "harness-plugin.ts"),
        "src": ("hooks", "cline", "harness-plugin.ts"),
    },
    {
        "name": "OpenCode",
        "dir": ".opencode",
        "dest": (".opencode", "plugins", "harness-plugin.ts"),
        "src": ("hooks", "opencode", "harness-plugin.ts"),
    },
)


def detect_hook_hosts(project: Path) -> tuple[list[dict], list[dict]]:
    json_hosts = []
    for host in HOST_JSON_HOOKS:
        kind = host["detect"]
        if kind == "claude" and ((project / ".claude").exists() or os.environ.get("CLAUDE_CODE")):
            json_hosts.append(host)
        elif kind == "gemini" and ((project / ".gemini").exists() or os.environ.get("GEMINI_CLI")):
            json_hosts.append(host)
        elif kind == "codex" and (project / ".codex").exists():
            json_hosts.append(host)
    plugin_hosts = [host for host in HOST_PLUGIN_HOOKS if (project / host["dir"]).exists()]
    return json_hosts, plugin_hosts


def host_hook_paths(project: Path) -> list[Path]:
    paths = [project.joinpath(*host["config"]) for host in HOST_JSON_HOOKS]
    paths.extend(project.joinpath(*host["dest"]) for host in HOST_PLUGIN_HOOKS)
    return paths


def backup_host_hooks(project: Path, backup: Path, ctx: Ctx) -> None:
    host_backup = backup / "host"
    for path in host_hook_paths(project):
        rel = path.relative_to(project)
        marker = host_backup / f"{rel.as_posix()}.absent"
        dest = host_backup / rel
        if path.is_file():
            ctx.log(f"BACKUP {path} -> {dest}")
            if not ctx.dry_run:
                dest.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(path, dest)
        else:
            ctx.log(f"BACKUP absent {path}")
            if not ctx.dry_run:
                marker.parent.mkdir(parents=True, exist_ok=True)
                marker.write_text("", encoding="utf-8")


def restore_host_hooks(project: Path, backup: Path) -> None:
    host_backup = backup / "host"
    if not host_backup.exists():
        return
    for path in host_hook_paths(project):
        rel = path.relative_to(project)
        saved = host_backup / rel
        marker = host_backup / f"{rel.as_posix()}.absent"
        if saved.is_file():
            path.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(saved, path)
        elif marker.is_file() and path.exists():
            path.unlink()


def load_json_object(path: Path) -> dict:
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        raise SystemExit(f"{path} 不是合法 JSON: {exc}") from exc
    if not isinstance(data, dict):
        raise SystemExit(f"{path} 顶层必须是对象")
    return data


def event_commands(groups: object) -> set[str]:
    cmds: set[str] = set()
    if not isinstance(groups, list):
        return cmds
    for group in groups:
        if not isinstance(group, dict):
            continue
        handlers = group.get("hooks")
        if not isinstance(handlers, list):
            continue
        for handler in handlers:
            if isinstance(handler, dict) and isinstance(handler.get("command"), str):
                cmds.add(handler["command"])
    return cmds


def merge_hook_config(existing: dict | None, template: dict, path: Path) -> dict:
    if existing is None:
        return template
    hooks = existing.get("hooks")
    if hooks is None:
        merged = dict(existing)
        merged["hooks"] = template["hooks"]
        return merged
    if isinstance(hooks, list) or not isinstance(hooks, dict):
        raise SystemExit(
            f"{path} 的 hooks 必须是对象，不能是数组。"
            "请先运行 node scripts/fix-hook-settings.mjs <项目根> 再升级。"
        )
    merged = json.loads(json.dumps(existing))
    tpl_hooks = template.get("hooks")
    if not isinstance(tpl_hooks, dict):
        raise SystemExit("hooks 模板缺少对象形态的 hooks")
    for event, tpl_groups in tpl_hooks.items():
        current = merged["hooks"].get(event)
        if current is None:
            merged["hooks"][event] = tpl_groups
            continue
        if not isinstance(current, list):
            raise SystemExit(f"{path} 的 hooks.{event} 必须是数组")
        present = event_commands(current)
        if not isinstance(tpl_groups, list):
            raise SystemExit(f"hooks 模板的 {event} 必须是数组")
        for group in tpl_groups:
            cmds = event_commands([group])
            if cmds and cmds.issubset(present):
                continue
            current.append(group)
            present |= cmds
    return merged


def wire_host_hooks(project: Path, harness: Path, core: Path, backup: Path, ctx: Ctx) -> None:
    json_hosts, plugin_hosts = detect_hook_hosts(project)
    if not json_hosts and not plugin_hosts:
        ctx.log("HOST-HOOKS 未检测到 Claude/Gemini/Codex/Cline/OpenCode，跳过宿主配置")
        return

    bash_ok = bool(shutil.which("bash"))
    node_ok = bool(shutil.which("node"))
    if json_hosts and (not bash_ok or not node_ok):
        missing = []
        if not bash_ok:
            missing.append("bash")
        if not node_ok:
            missing.append("node")
        ctx.log(
            "HOST-HOOKS 缺少 "
            + "/".join(missing)
            + "，跳过 JSON 宿主 hooks；.harness/scripts 与 .harness/hooks 仍会更新"
        )
        json_hosts = []

    try:
        written_json: list[Path] = []
        for host in json_hosts:
            dest = project.joinpath(*host["config"])
            tpl_path = core / "templates" / Path(*host["tpl"])
            if not tpl_path.is_file():
                raise SystemExit(f"缺少 hooks 模板: {tpl_path}")
            template = load_json_object(tpl_path)
            existing = load_json_object(dest) if dest.is_file() else None
            merged = merge_hook_config(existing, template, dest)
            action = "MERGE" if existing is not None else "CREATE"
            ctx.log(f"HOST-HOOKS {action} {host['name']} -> {dest}")
            write_file(dest, json.dumps(merged, ensure_ascii=False, indent=2) + "\n", ctx)
            written_json.append(dest)

        for host in plugin_hosts:
            src = harness / Path(*host["src"])
            dest = project.joinpath(*host["dest"])
            ctx.log(f"HOST-HOOKS COPY {host['name']} -> {dest}")
            if not ctx.dry_run:
                if not src.is_file():
                    raise SystemExit(f"缺少已渲染插件: {src}")
                dest.parent.mkdir(parents=True, exist_ok=True)
                shutil.copy2(src, dest)

        if not written_json or ctx.dry_run:
            return
        validator = harness / "hooks" / "validate-settings.mjs"
        node = shutil.which("node")
        if not validator.is_file() or not node:
            raise SystemExit("无法校验宿主 hooks：缺少 node 或 validate-settings.mjs")
        result = subprocess.run(
            [node, str(validator), *[str(path) for path in written_json]],
            cwd=str(project),
            capture_output=True,
            text=True,
            encoding="utf-8",
        )
        if result.stdout:
            print(result.stdout, end="")
        if result.stderr:
            print(result.stderr, end="", file=sys.stderr)
        if result.returncode != 0:
            raise SystemExit("宿主 hooks 校验失败")
    except SystemExit as exc:
        if ctx.dry_run:
            raise
        restore_host_hooks(project, backup)
        msg = str(exc) if str(exc) else "宿主 hooks 处理失败"
        if "已恢复宿主配置" not in msg:
            msg = f"{msg}。已恢复宿主配置。.harness/ 内升级结果仍保留，请修好配置后重跑升级。"
        raise SystemExit(msg) from exc


def detect_tools(project: Path, all_tools: bool) -> list[dict]:
    hits = []
    for t in TOOL_TARGETS:
        env_hit = bool(t.get("env") and os.environ.get(t["env"]))
        dir_hit = (project / t["dir"]).exists()
        if env_hit or dir_hit:
            hits.append(t)
    if not hits:
        return []
    return hits if all_tools else [hits[0]]


def register_skills(project: Path, harness_dir: Path, tools: list[dict], ctx: Ctx) -> None:
    skills_root = harness_dir / "skills"
    skill_dirs: list[tuple[str, Path]] = []
    for top in list_dirs(skills_root):
        nested = skills_root / top
        for name in list_dirs(nested):
            if (nested / name / "SKILL.md").is_file():
                skill_dirs.append((name, nested / name))
        if (nested / "SKILL.md").is_file():
            skill_dirs.append((top, nested))
    for tool in tools:
        dest_root = project.joinpath(*tool["dest"])
        ctx.log(f"REGISTER -> {tool['name']} ({dest_root})")
        if not ctx.dry_run:
            dest_root.mkdir(parents=True, exist_ok=True)
        for name, src in skill_dirs:
            copy_dir(src, dest_root / name, ctx)


def confirm(args: argparse.Namespace, summary: str) -> bool:
    print(summary)
    if args.dry_run or args.yes:
        return True
    try:
        ans = input("确认升级技能与门禁脚本？（默认不改 rules / wiki / change）[y/N] ").strip().lower()
    except EOFError:
        return False
    return ans in ("y", "yes")


def main(argv: list[str] | None = None) -> None:
    args = parse_args(argv if argv is not None else sys.argv[1:])
    script_dir = Path(__file__).resolve().parent
    project = Path(args.project)
    pack_root = find_pack_root(args.source, project, script_dir)
    harness = project / ".harness"
    core = pack_root / "harness-core"
    if not harness.is_dir():
        raise SystemExit(f"{harness} 不存在。请先在项目里跑 /apply-harness，不要用本脚本做首次安装。")

    lang = detect_lang(harness, args.lang)
    pack = LANG_DIRS[lang]
    params = collect_params(harness, lang, pack_root)
    tools = detect_tools(project, args.all_tools) if args.register else []
    ctx = Ctx(args.dry_run)

    summary = "\n".join(
        [
            f"源技能包: {pack_root}",
            f"目标项目: {project}",
            f"语言目录: {lang} ({pack})",
            f"占位符: {len(params)} 个（将写入 .harness/.apply-params.json）",
            f"工具注册: {', '.join(t['name'] for t in tools) if tools else '跳过'}",
            "更新 scripts/hooks: True",
            "合并宿主 hooks: True",
            f"覆盖规则: {args.with_rules}  覆盖模板: {args.with_templates}  prune: {args.prune}",
            f"refresh-owner: {args.refresh_owner}  dry-run: {args.dry_run}",
        ]
    )
    if not confirm(args, summary):
        print("已取消。")
        return

    stamp = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H-%M-%S-%f")[:-3] + "Z"
    backup = harness / ".upgrade-backups" / stamp
    ctx.log(f"BACKUP {harness / 'rules'} / skills -> {backup}")
    if not args.dry_run:
        backup.mkdir(parents=True, exist_ok=True)
        for name in ("rules", "skills", "agents", "scripts", "hooks"):
            src = harness / name
            if src.exists():
                dest = backup / name
                if dest.exists():
                    shutil.rmtree(dest)
                shutil.copytree(src, dest)
    backup_host_hooks(project, backup, ctx)

    if args.with_rules:
        copy_dir(core / "rules", harness / "rules", ctx)
        copy_dir(pack_root / pack / "rules", harness / "rules", ctx)

    lang_dest = harness / "skills" / skill_dir_name(harness, lang)
    for skill in PIPELINE_SKILLS:
        src = core / "skills" / skill
        if src.exists():
            render_tree(src, lang_dest / skill, params, ctx)

    exclusive_root = pack_root / pack / "skills"
    exclusive = [n for n in list_dirs(exclusive_root) if n not in PIPELINE_SKILLS]
    for name in exclusive:
        render_tree(exclusive_root / name, lang_dest / name, params, ctx)

    common_dest = harness / "skills" / "common"
    for name in COMMON_SKILLS:
        src = core / "skills" / name
        if src.exists():
            copy_dir(src, common_dest / name, ctx)

    if args.with_templates:
        copy_dir(core / "templates" / "changes", harness / "changes", ctx)
        iter_src = core / "templates" / "iterations"
        if iter_src.exists():
            copy_dir(iter_src, harness / "iterations", ctx)
        wiki_tpl = core / "templates" / "wiki" / "_TEMPLATE"
        if wiki_tpl.exists():
            copy_dir(wiki_tpl, harness / "wiki" / "_TEMPLATE", ctx)
        adr_fmt = core / "templates" / "wiki" / "ADR-FORMAT.md"
        if adr_fmt.is_file():
            write_file(harness / "wiki" / "ADR-FORMAT.md", adr_fmt.read_text(encoding="utf-8"), ctx)
        tech_tpl = core / "templates" / "tech" / "_TEMPLATE"
        if tech_tpl.exists():
            copy_dir(tech_tpl, harness / "tech" / "_TEMPLATE", ctx)
        ctx_fmt = core / "templates" / "CONTEXT-FORMAT.md"
        if ctx_fmt.is_file():
            write_file(harness / "CONTEXT-FORMAT.md", ctx_fmt.read_text(encoding="utf-8"), ctx)

    scripts_src = core / "templates" / "scripts"
    if scripts_src.exists():
        render_tree(scripts_src, harness / "scripts", params, ctx)
    hooks_src = core / "templates" / "hooks"
    if hooks_src.exists():
        render_tree(hooks_src, harness / "hooks", params, ctx)
    wire_host_hooks(project, harness, core, backup, ctx)
    gate_cfg = harness / "gate-config.json"
    if not gate_cfg.is_file():
        write_file(gate_cfg, json.dumps({"coverage_threshold": 80}, ensure_ascii=False, indent=2) + "\n", ctx)

    if args.refresh_owner:
        owner_tpl = core / "templates" / "agents" / "owner.md"
        rendered = apply_params(owner_tpl.read_text(encoding="utf-8"), params)
        left = placeholder_keys(rendered)
        if left:
            raise SystemExit(f"owner.md 未替换: {', '.join(left)}")
        write_file(harness / "agents" / "owner.md", rendered, ctx)

    if args.prune:
        allowed_lang = set(PIPELINE_SKILLS) | set(exclusive)
        for name in list_dirs(lang_dest):
            if name not in allowed_lang:
                rm_dir(lang_dest / name, ctx)
        allowed_common = set(COMMON_SKILLS)
        for name in list_dirs(common_dest):
            if name not in allowed_common:
                rm_dir(common_dest / name, ctx)

    write_file(harness / ".apply-params.json", json.dumps(params, ensure_ascii=False, indent=2) + "\n", ctx)

    if args.register:
        if not tools:
            print("未检测到 AI 工具目录，跳过注册。可稍后 /install-skill。")
        else:
            register_skills(project, harness, tools, ctx)

    print(
        f"\n升级完成。\n  备份: {backup}\n"
        "  下一步: 新开 AI 会话，确认 /harnessing 能弹出命令。\n"
        "  若斜杠命令仍旧: 再跑 /install-skill，或本脚本去掉 --no-register 重跑。\n"
        "  宿主 hooks 已按检测到的 Claude/Gemini/Codex/Cline/OpenCode 新建或合并。"
    )


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        sys.exit(130)
