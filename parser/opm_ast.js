/**
 * OriginPM AST Recursive-Descent Parser (FormatPM)
 * Syntactically tokenizes and compiles .opm files into a standard, structured JSON AST.
 */

export class OpmParser {
  constructor(content, filePath = "src.opm") {
    this.content = content;
    this.filePath = filePath;
    this.tokens = [];
    this.pos = 0;
  }

  tokenize() {
    const rawTokens = this.content.split(/(\s+|\(|\)|\{|\}|\[|\]|\:|\,|\-\>|\=|\#.*)/).filter(t => t && t.trim() !== "");
    const processed = [];
    let inComment = false;

    // Scan the raw stream, grouping comments or isolated operators
    let i = 0;
    while (i < this.content.length) {
      const remaining = this.content.substring(i);

      // 1. Skip standard whitespace
      if (this.content[i] === '\n') {
        processed.push({ type: "NEWLINE", value: "\n" });
        i++;
        continue;
      }
      if (/\s/.test(this.content[i])) {
        i++;
        continue;
      }

      // 2. Comments
      if (this.content[i] === '#') {
        const endLine = this.content.indexOf('\n', i);
        const commentVal = endLine !== -1 ? this.content.substring(i, endLine) : this.content.substring(i);
        processed.push({ type: "COMMENT", value: commentVal });
        i += commentVal.length;
        continue;
      }

      // 3. Arrow operators
      if (remaining.startsWith("->")) {
        processed.push({ type: "OPERATOR", value: "->" });
        i += 2;
        continue;
      }

      // 4. Comparison and assignment operators
      if (remaining.startsWith("==") || remaining.startsWith("!=") || remaining.startsWith("<=") || remaining.startsWith(">=")) {
        processed.push({ type: "OPERATOR", value: remaining.substring(0, 2) });
        i += 2;
        continue;
      }

      // 5. Punctuation and brackets
      if (["(", ")", "[", "]", "{", "}", ":", ",", "="].includes(this.content[i])) {
        processed.push({ type: "PUNCTUATION", value: this.content[i] });
        i++;
        continue;
      }

      // 6. Keywords or Identifiers or Literals
      const wordMatch = remaining.match(/^([a-zA-Z0-9_\-\.\/]+)/);
      if (wordMatch) {
        const val = wordMatch[1];
        const isKeyword = ["let", "mut", "pub", "function", "type", "module", "import", "if", "else", "while", "break", "continue", "return", "match", "spawn", "async", "await", "and", "or", "not"].includes(val);
        processed.push({ type: isKeyword ? "KEYWORD" : "IDENTIFIER", value: val });
        i += val.length;
        continue;
      }

      // 7. String literals
      if (this.content[i] === '"' || this.content[i] === "'") {
        const char = this.content[i];
        let strVal = char;
        let j = i + 1;
        while (j < this.content.length) {
          strVal += this.content[j];
          if (this.content[j] === char && this.content[j - 1] !== '\\') {
            break;
          }
          j++;
        }
        processed.push({ type: "LITERAL", value: strVal });
        i += strVal.length;
        continue;
      }

      // Fallback for single characters
      processed.push({ type: "CHAR", value: this.content[i] });
      i++;
    }

    this.tokens = processed;
  }

  peek() {
    return this.tokens[this.pos] || { type: "EOF", value: "" };
  }

  consume() {
    const t = this.peek();
    this.pos++;
    return t;
  }

  expect(type, value = null) {
    const t = this.peek();
    if (t.type !== type || (value !== null && t.value !== value)) {
      throw new Error(`[FMT_PARSE_ERR] Expected ${type} '${value || ""}', found ${t.type} '${t.value}' at token pos ${this.pos} in ${this.filePath}`);
    }
    return this.consume();
  }

  parse() {
    this.tokenize();
    const ast = {
      type: "SourceFile",
      filePath: this.filePath,
      module: null,
      imports: [],
      declarations: []
    };

    while (this.pos < this.tokens.length) {
      const t = this.peek();

      if (t.type === "NEWLINE" || t.type === "COMMENT") {
        if (t.type === "COMMENT") {
          ast.declarations.push({ type: "CommentBlock", value: t.value });
        }
        this.consume();
        continue;
      }

      if (t.type === "KEYWORD" && t.value === "module") {
        this.consume();
        const modulePath = this.expect("IDENTIFIER").value;
        ast.module = modulePath;
        continue;
      }

      if (t.type === "KEYWORD" && t.value === "import") {
        this.consume();
        const importPath = this.expect("IDENTIFIER").value;
        ast.imports.push(importPath);
        continue;
      }

      // Top level declarations
      const isPub = t.type === "KEYWORD" && t.value === "pub";
      if (isPub) this.consume();

      const next = this.peek();
      const isAsync = next.type === "KEYWORD" && next.value === "async";
      if (isAsync) this.consume();

      const declToken = this.peek();
      if (declToken.type === "KEYWORD" && declToken.value === "type") {
        this.consume();
        const typeName = this.expect("IDENTIFIER").value;
        this.expect("PUNCTUATION", ":");
        
        const fields = [];
        while (this.pos < this.tokens.length) {
          // Parse indentation type fields recursively
          const peekT = this.peek();
          if (peekT.type === "NEWLINE" || peekT.type === "COMMENT") {
            this.consume();
            continue;
          }
          // Break on next declaration keyword
          if (peekT.type === "KEYWORD" && ["function", "pub", "type"].includes(peekT.value)) {
            break;
          }
          
          const fName = this.consume().value;
          this.expect("PUNCTUATION", ":");
          const fType = this.consume().value;
          fields.push({ name: fName, fieldType: fType });
        }

        ast.declarations.push({
          type: "TypeDecl",
          name: typeName,
          pub: isPub,
          fields
        });
        continue;
      }

      if (declToken.type === "KEYWORD" && declToken.value === "function") {
        this.consume();
        const funcName = this.expect("IDENTIFIER").value;
        this.expect("PUNCTUATION", "(");

        const params = [];
        while (this.peek().value !== ")") {
          if (this.peek().value === ",") this.consume();
          const pName = this.expect("IDENTIFIER").value;
          this.expect("PUNCTUATION", ":");
          const pType = this.expect("IDENTIFIER").value;
          params.push({ name: pName, paramType: pType });
        }
        this.expect("PUNCTUATION", ")");

        let returnType = "none";
        if (this.peek().value === "->") {
          this.consume();
          returnType = this.consume().value;
        }

        this.expect("PUNCTUATION", ":");

        // Parse function body statements
        const body = [];
        while (this.pos < this.tokens.length) {
          const peekT = this.peek();
          if (peekT.type === "NEWLINE" || peekT.type === "COMMENT") {
            if (peekT.type === "COMMENT") body.push({ type: "CommentBlock", value: peekT.value });
            this.consume();
            continue;
          }
          if (peekT.type === "KEYWORD" && ["pub", "function", "type"].includes(peekT.value)) {
            break;
          }

          // Safe, basic statement mapping (e.g. let binding, call statements)
          const statementTokens = [];
          while (this.pos < this.tokens.length && this.peek().type !== "NEWLINE") {
            statementTokens.push(this.consume());
          }
          if (statementTokens.length > 0) {
            body.push({
              type: "Statement",
              tokens: statementTokens.map(st => ({ type: st.type, value: st.value }))
            });
          }
        }

        ast.declarations.push({
          type: "FunctionDecl",
          name: funcName,
          pub: isPub,
          async: isAsync,
          parameters: params,
          returnType,
          body
        });
        continue;
      }

      // If nothing matches, safely consume to avoid infinite loop
      this.consume();
    }

    return ast;
  }
}
