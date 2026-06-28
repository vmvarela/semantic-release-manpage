import { exec } from '@vmvarela/semantic-release-shared';
import { ManPageConfigSchema } from '@vmvarela/semantic-release-shared';
import type { ManPageConfig, PluginContext, PrepareResult } from '@vmvarela/semantic-release-shared';
import { access, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

async function fileExists(p: string): Promise<boolean> {
  try { await access(p); return true; } catch { return false; }
}

export async function verifyConditions(config: unknown, context: PluginContext): Promise<void> {
  const parsed = ManPageConfigSchema.parse(config) as ManPageConfig;
  const sourcePath = path.resolve(context.cwd, parsed.source);
  if (!(await fileExists(sourcePath))) {
    throw new Error(`[manpage] Source not found: ${sourcePath}`);
  }
  context.logger.log(`[manpage] Source found: ${sourcePath}`);
}

export async function prepare(config: unknown, context: PluginContext): Promise<PrepareResult> {
  const { source } = config as ManPageConfig;
  const sourcePath = path.resolve(context.cwd, source);
  const basename = path.basename(source, path.extname(source));
  const outName = `${basename}.1`;
  const outPath = `dist/${outName}`;

  if (source.endsWith('.1')) {
    // Static man page — copy directly
    const content = await readFile(sourcePath, 'utf-8');
    await exec('mkdir', ['-p', 'dist'], { cwd: context.cwd });
    await writeFile(path.resolve(context.cwd, outPath), content, 'utf-8');
    context.logger.log(`[manpage] Copied static man page: ${source} -> ${outPath}`);
  } else {
    // Executable — run --help to generate
    await exec('mkdir', ['-p', 'dist'], { cwd: context.cwd });
    const { stdout } = await exec(sourcePath, ['--help'], { cwd: context.cwd });
    const manContent = `.TH ${basename.toUpperCase()} 1 "${new Date().toISOString().split('T')[0]}" "${context.nextRelease.version}" "User Commands"\n.SH NAME\n${basename} - CLI tool\n.SH SYNOPSIS\n.B ${basename}\n[OPTIONS]\n.SH DESCRIPTION\n.TP\n${stdout}\n`;
    await writeFile(path.resolve(context.cwd, outPath), manContent, 'utf-8');
    context.logger.log(`[manpage] Generated man page from --help: ${outPath}`);
  }

  return { artifacts: [{ path: outPath, name: outName, type: 'man' as const }], version: context.nextRelease.version };
}
