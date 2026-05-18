import path from 'path';
import { getDiagnostic } from './codes.js';

export class DiagnosticReporter {
  constructor(format = 'text') {
    this.format = format; // 'text', 'json', 'ndjson'
    this.issues = [];
  }

  report(code, filePath, line = 0, column = 0, context = "", customMessage = null) {
    const meta = getDiagnostic(code);
    const issue = {
      status: meta.severity === "Fatal" ? "fatal" : "warning",
      diagnostic: {
        code: meta.code,
        severity: meta.severity,
        category: meta.category,
        filePath: filePath ? path.resolve(filePath).replace(/\\/g, '/') : null,
        line,
        column,
        message: customMessage || meta.message,
        context,
        remediation: meta.remediation
      }
    };

    this.issues.push(issue);

    if (this.format === 'ndjson') {
      console.log(JSON.stringify(issue));
    }

    if (meta.severity === "Fatal" || meta.severity === "Error") {
      if (this.format === 'json') {
        console.error(JSON.stringify([issue], null, 2));
      } else if (this.format === 'ndjson') {
        // Already logged to console.log above
      } else {
        this.printTextIssue(issue);
      }
      process.exit(1);
    }
  }

  printTextIssue(issue) {
    const d = issue.diagnostic;
    const color = d.severity === 'Fatal' ? '\x1b[35m' : (d.severity === 'Error' ? '\x1b[31m' : '\x1b[33m');
    const reset = '\x1b[0m';
    
    console.error(`${color}[${d.severity} ${d.code}] ${d.category}${reset}`);
    if (d.filePath) {
      console.error(`File: ${d.filePath}${d.line ? `:${d.line}:${d.column}` : ''}`);
    }
    console.error(`Message: ${d.message}`);
    if (d.context) {
      console.error(`Context: \x1b[90m${d.context}\x1b[0m`);
    }
    if (d.remediation) {
      console.error(`Remediation: \x1b[32m${d.remediation}\x1b[0m`);
    }
    console.error();
  }

  flush() {
    if (this.format === 'json') {
      console.log(JSON.stringify(this.issues, null, 2));
    } else if (this.format === 'text') {
      const warnings = this.issues.filter(i => i.diagnostic.severity === 'Warning');
      for (const warn of warnings) {
        this.printTextIssue(warn);
      }
    }
  }

  hasErrors() {
    return this.issues.some(i => i.diagnostic.severity === 'Error' || i.diagnostic.severity === 'Fatal');
  }
}
