import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dataRoot = path.resolve(__dirname, '..', 'src', 'data');

const PLACEHOLDER_REGEX = /\{\{\s*([A-Za-z0-9_]+)\s*\}\}/g;
const REQUIRED_STAGE_FIELDS = [
  'stageId',
  'world',
  'order',
  'title',
  'topics',
  'boss',
  'encounters',
];
const ALLOWED_WORLDS = new Set(['shogyo', 'kogyo']);
const ALLOWED_TYPES = new Set(['journal', 'table', 'choice']);

function walkJsonFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...walkJsonFiles(fullPath));
    } else if (entry.isFile() && entry.name.endsWith('.json')) {
      files.push(fullPath);
    }
  }
  return files.sort();
}

function main() {
  const files = walkJsonFiles(dataRoot);
  if (files.length === 0) {
    console.error(`[ERROR] No JSON files found in ${dataRoot}`);
    process.exit(1);
  }

  let errorCount = 0;
  let encounterCount = 0;
  const seenStageIds = new Set();
  const seenEncounterIds = new Set();

  const reportError = (relPath, message) => {
    errorCount += 1;
    console.error(`[ERROR] ${relPath}: ${message}`);
  };

  for (const filePath of files) {
    const relPath = path.relative(process.cwd(), filePath);
    let data;
    try {
      const raw = fs.readFileSync(filePath, 'utf8');
      data = JSON.parse(raw);
    } catch (err) {
      reportError(relPath, `Invalid JSON syntax: ${err.message}`);
      continue;
    }

    // Required stage fields
    for (const field of REQUIRED_STAGE_FIELDS) {
      if (data[field] === undefined || data[field] === null) {
        reportError(relPath, `Missing required field "${field}"`);
      }
    }

    if (data.stageId) {
      if (seenStageIds.has(data.stageId)) {
        reportError(relPath, `Duplicate stageId "${data.stageId}"`);
      }
      seenStageIds.add(data.stageId);
    }

    if (data.world && !ALLOWED_WORLDS.has(data.world)) {
      reportError(relPath, `Invalid world "${data.world}" (expected shogyo or kogyo)`);
    }

    if (typeof data.order !== 'number') {
      reportError(relPath, `"order" must be a number`);
    }

    if (!Array.isArray(data.topics)) {
      reportError(relPath, `"topics" must be an array`);
    }

    if (!data.boss || typeof data.boss.name !== 'string') {
      reportError(relPath, `"boss.name" must be a string`);
    }

    if (!Array.isArray(data.encounters) || data.encounters.length === 0) {
      reportError(relPath, `"encounters" must be a non-empty array`);
      continue;
    }

    for (const enc of data.encounters) {
      encounterCount += 1;
      const prefix = `${relPath} (${enc?.id || 'unknown'})`;

      if (!enc || typeof enc !== 'object') {
        reportError(relPath, `Encounter must be an object`);
        continue;
      }

      if (!enc.id || typeof enc.id !== 'string') {
        reportError(prefix, `Missing encounter "id"`);
      } else if (seenEncounterIds.has(enc.id)) {
        reportError(prefix, `Duplicate encounter id "${enc.id}"`);
      } else {
        seenEncounterIds.add(enc.id);
      }

      if (!ALLOWED_TYPES.has(enc.type)) {
        reportError(prefix, `Invalid type "${enc.type}" (expected journal, table, or choice)`);
        continue;
      }

      if (typeof enc.question !== 'string' || !enc.question.trim()) {
        reportError(prefix, `Missing or empty "question"`);
      }

      if (typeof enc.enemyName !== 'string' || !enc.enemyName.trim()) {
        reportError(prefix, `Missing or empty "enemyName"`);
      }

      if (enc.type === 'journal') {
        const debit = enc.answer?.debit;
        const credit = enc.answer?.credit;
        const options = enc.accountOptions;

        if (!Array.isArray(debit) || debit.length === 0) {
          reportError(prefix, `journal answer.debit must be a non-empty array`);
        }
        if (!Array.isArray(credit) || credit.length === 0) {
          reportError(prefix, `journal answer.credit must be a non-empty array`);
        }
        if (!Array.isArray(options) || options.length === 0) {
          reportError(prefix, `journal accountOptions must be a non-empty array`);
        }

        if (Array.isArray(debit) && Array.isArray(credit)) {
          const debitSum = debit.reduce((acc, row) => acc + Number(row.amount || 0), 0);
          const creditSum = credit.reduce((acc, row) => acc + Number(row.amount || 0), 0);
          if (debitSum !== creditSum) {
            reportError(
              prefix,
              `Journal balance mismatch: debit=${debitSum}, credit=${creditSum}`
            );
          }

          if (Array.isArray(options)) {
            const optionSet = new Set(options);
            for (const row of [...debit, ...credit]) {
              if (!optionSet.has(row.account)) {
                reportError(
                  prefix,
                  `Answer account "${row.account}" is missing from accountOptions`
                );
              }
              if (typeof row.amount !== 'number' || !Number.isFinite(row.amount)) {
                reportError(prefix, `Invalid amount for account "${row.account}": ${row.amount}`);
              }
            }
          }
        }
      } else if (enc.type === 'table') {
        const headers = enc.tableData?.headers;
        const rows = enc.tableData?.rows;
        const answers = enc.answers;

        if (!Array.isArray(headers) || headers.length === 0) {
          reportError(prefix, `table tableData.headers must be a non-empty array`);
        }
        if (!Array.isArray(rows) || rows.length === 0) {
          reportError(prefix, `table tableData.rows must be a non-empty array`);
        }
        if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
          reportError(prefix, `table answers must be an object`);
        }

        if (Array.isArray(rows) && answers && typeof answers === 'object') {
          const placeholders = new Set();
          for (const row of rows) {
            if (!Array.isArray(row)) continue;
            for (const cell of row) {
              if (typeof cell !== 'string') continue;
              let match;
              PLACEHOLDER_REGEX.lastIndex = 0;
              while ((match = PLACEHOLDER_REGEX.exec(cell)) !== null) {
                placeholders.add(match[1]);
              }
            }
          }

          if (placeholders.size === 0) {
            reportError(prefix, `table has no {{PLACEHOLDER}} tokens in tableData.rows`);
          }

          for (const key of placeholders) {
            if (!(key in answers)) {
              reportError(prefix, `Placeholder "{{${key}}}" missing from answers`);
            } else if (typeof answers[key] !== 'number' || !Number.isFinite(answers[key])) {
              reportError(prefix, `Answer for "{{${key}}}" must be a finite number`);
            }
          }
        }
      } else if (enc.type === 'choice') {
        const choices = enc.choices;
        if (!Array.isArray(choices) || choices.length < 2) {
          reportError(prefix, `choice problem must have at least 2 choices`);
        }
        const correct = enc.answer;
        if (correct === undefined || correct === null || correct === '') {
          reportError(prefix, `choice problem missing "answer"`);
        } else if (Array.isArray(choices) && !choices.includes(correct)) {
          reportError(prefix, `choice answer "${correct}" is not present in choices`);
        }
      }

      if (enc.draft !== undefined) {
        if (!enc.draft || typeof enc.draft !== 'object' || !Array.isArray(enc.draft.rows) || enc.draft.rows.length === 0) {
          reportError(prefix, `draft.rows must be a non-empty array when draft is provided`);
        } else {
          for (const dRow of enc.draft.rows) {
            if (!dRow.key || !dRow.label) {
              reportError(prefix, `draft row must include "key" and "label"`);
            }
            if (typeof dRow.answer !== 'number' || !Number.isFinite(dRow.answer)) {
              reportError(prefix, `draft row "${dRow.key || 'unknown'}" answer must be a finite number`);
            }
          }
        }
      }
    }
  }

  console.log(
    `Verified ${files.length} stage file(s) and ${encounterCount} encounter(s) with ${errorCount} error(s).`
  );

  if (errorCount > 0) {
    process.exit(1);
  }
}

main();
