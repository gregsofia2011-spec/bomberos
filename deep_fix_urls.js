import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.join(__dirname, 'src');

function walk(dir) {
  const files = fs.readdirSync(dir);
  files.forEach(file => {
    const filePath = path.join(dir, file);
    const stat = fs.statSync(filePath);
    if (stat.isDirectory()) {
      walk(filePath);
    } else if (file.endsWith('.jsx')) {
      let content = fs.readFileSync(filePath, 'utf8');
      
      // Aggressive fix for the broken pattern: ${window.location.protocol}//${window.location.hostname}:5000...
      // It handles cases where the opening backtick is missing and there's a trailing quote.
      const fixedContent = content.replace(/(\$\{window\.location\.protocol\}|http:)\/\/\$\{window\.location\.hostname\}:5000([^'"`]*)(['"`]?)/g, (match, protocol, path, trailingQuote) => {
        // We want to return: `http://${window.location.hostname}:5000${path}`
        return `\`http://\${window.location.hostname}:5000${path}\``;
      });

      if (fixedContent !== content) {
        fs.writeFileSync(filePath, fixedContent);
        console.log(`Deep fixed ${filePath}`);
      }
    }
  });
}

walk(srcDir);
