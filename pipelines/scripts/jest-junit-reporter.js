'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Zero-dependency Jest reporter that emits JUnit-compatible XML so Azure
 * Pipelines (PublishTestResults@2) can publish test results without adding
 * extra packages to package.json / package-lock.json.
 */
function sanitizeText(value) {
  return String(value ?? '')
    // Strip ANSI CSI & OSC escape sequences
    .replace(/\x1B\[[0-9;?]*[ -/]*[@-~]/g, '')
    .replace(/\x1B\][^\x07\x1B]*(?:\x07|\x1B\\)/g, '')
    // Strip characters disallowed in XML 1.0
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');
}

function escapeXml(value) {
  return sanitizeText(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

class ShopkartJunitReporter {
  onRunComplete(_contexts, results) {
    const suiteNamePrefix = process.env.JUNIT_SUITE_NAME || 'jest';
    const outputFile =
      process.env.JUNIT_OUTPUT_FILE ||
      path.join(
        process.env.JUNIT_OUTPUT_DIR || path.join(process.cwd(), 'test-results'),
        `${suiteNamePrefix}-junit.xml`,
      );

    fs.mkdirSync(path.dirname(outputFile), { recursive: true });

    let totalTests = 0;
    let totalFailures = 0;
    let totalSkipped = 0;
    const suiteBlocks = [];

    for (const suite of results.testResults || []) {
      const relPath = path.relative(process.cwd(), suite.testFilePath || 'unknown');
      const suiteName = `${suiteNamePrefix}: ${relPath}`;
      const durationMs =
        suite.perfStats && typeof suite.perfStats.runtime === 'number'
          ? suite.perfStats.runtime
          : suite.perfStats && suite.perfStats.end && suite.perfStats.start
            ? suite.perfStats.end - suite.perfStats.start
            : 0;
      const suiteTime = (Math.max(0, durationMs) / 1000).toFixed(3);

      const assertions = suite.testResults || [];
      const suiteErrorText =
        suite.failureMessage ||
        (suite.testExecError &&
          (suite.testExecError.stack || suite.testExecError.message)) ||
        '';

      // Suite-level syntax/import/runtime error before any test cases ran
      if (assertions.length === 0 && suiteErrorText) {
        const msg = sanitizeText(suiteErrorText);
        totalTests += 1;
        totalFailures += 1;
        suiteBlocks.push(
          `  <testsuite name="${escapeXml(suiteName)}" tests="1" failures="1" skipped="0" time="${suiteTime}">`,
          `    <testcase classname="${escapeXml(suiteName)}" name="Suite execution" time="${suiteTime}">`,
          `      <failure message="Test suite failed to run">${escapeXml(msg)}</failure>`,
          `    </testcase>`,
          `  </testsuite>`,
        );
        continue;
      }

      let suiteFailures = 0;
      let suiteSkipped = 0;
      const caseLines = [];

      for (const testCase of assertions) {
        const classname =
          testCase.ancestorTitles && testCase.ancestorTitles.length > 0
            ? `${suiteNamePrefix} / ${testCase.ancestorTitles.join(' > ')}`
            : suiteName;
        const name = testCase.title || testCase.fullName || 'unnamed test';
        const caseTime = (
          Math.max(0, testCase.duration || 0) / 1000
        ).toFixed(3);

        if (testCase.status === 'failed') {
          suiteFailures += 1;
          const failureBody = sanitizeText(
            (testCase.failureMessages || []).join('\n\n') || 'Test failed',
          );
          const firstLine = failureBody.split(/\r?\n/)[0] || 'Test failed';
          caseLines.push(
            `    <testcase classname="${escapeXml(classname)}" name="${escapeXml(name)}" time="${caseTime}">`,
            `      <failure message="${escapeXml(firstLine)}">${escapeXml(failureBody)}</failure>`,
            `    </testcase>`,
          );
        } else if (
          testCase.status === 'pending' ||
          testCase.status === 'skipped' ||
          testCase.status === 'todo'
        ) {
          suiteSkipped += 1;
          caseLines.push(
            `    <testcase classname="${escapeXml(classname)}" name="${escapeXml(name)}" time="${caseTime}">`,
            `      <skipped />`,
            `    </testcase>`,
          );
        } else {
          caseLines.push(
            `    <testcase classname="${escapeXml(classname)}" name="${escapeXml(name)}" time="${caseTime}" />`,
          );
        }
      }

      let suiteTestCount = assertions.length;

      // Capture suite lifecycle errors (e.g. afterAll failure) not attributed to a test case
      if (suiteErrorText && suiteFailures === 0) {
        const msg = sanitizeText(suiteErrorText);
        suiteTestCount += 1;
        suiteFailures += 1;
        caseLines.push(
          `    <testcase classname="${escapeXml(suiteName)}" name="Suite lifecycle" time="${suiteTime}">`,
          `      <failure message="Test suite lifecycle error">${escapeXml(msg)}</failure>`,
          `    </testcase>`,
        );
      }

      totalTests += suiteTestCount;
      totalFailures += suiteFailures;
      totalSkipped += suiteSkipped;

      suiteBlocks.push(
        `  <testsuite name="${escapeXml(suiteName)}" tests="${suiteTestCount}" failures="${suiteFailures}" skipped="${suiteSkipped}" time="${suiteTime}">`,
        ...caseLines,
        '  </testsuite>',
      );
    }

    const totalTimeSec = (
      Math.max(0, Date.now() - (results.startTime || Date.now())) / 1000
    ).toFixed(3);

    const xml = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      `<testsuites name="${escapeXml(suiteNamePrefix)}" tests="${totalTests}" failures="${totalFailures}" skipped="${totalSkipped}" time="${totalTimeSec}">`,
      ...suiteBlocks,
      '</testsuites>',
    ].join('\n');

    fs.writeFileSync(outputFile, `${xml}\n`, 'utf8');
  }
}

module.exports = ShopkartJunitReporter;
